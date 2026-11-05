const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createCrcTable() {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const crcTable = createCrcTable();
function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ -1) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(4 + 4 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const typeAndData = buf.subarray(4, 4 + 4 + len);
  const crc = crc32(typeAndData);
  buf.writeUInt32BE(crc, 8 + len);
  return buf;
}

function generatePng(size, outputPath) {
  const width = size;
  const height = size;

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const rawData = Buffer.alloc((stride + 1) * height);

  // Cores: Terracota #C85A17 (200, 90, 23) a Mauve #A25265 (162, 82, 101)
  // Background linho #F7F3EE (247, 243, 238)
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (stride + 1);
    rawData[rowOffset] = 0; // Filter type 0 (None)

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      
      // Cantos arredondados (squircle)
      const radius = size * 0.22;
      const dx = Math.max(0, Math.abs(x - width / 2) - (width / 2 - radius));
      const dy = Math.max(0, Math.abs(y - height / 2) - (height / 2 - radius));
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > radius) {
        // Transparente fora do squircle
        rawData[pixelOffset] = 0;
        rawData[pixelOffset + 1] = 0;
        rawData[pixelOffset + 2] = 0;
        rawData[pixelOffset + 3] = 0;
      } else {
        // Gradiente Terracota para Mauve
        const t = (x + y) / (width + height);
        const r = Math.round(200 * (1 - t) + 162 * t);
        const g = Math.round(90 * (1 - t) + 82 * t);
        const b = Math.round(23 * (1 - t) + 101 * t);

        // Desenhar um círculo central com o número 180 em branco se estiver perto do centro
        const cdx = x - width / 2;
        const cdy = y - height / 2;
        const cdist = Math.sqrt(cdx * cdx + cdy * cdy);

        if (cdist < size * 0.28 && cdist > size * 0.24) {
          // Anel decorativo branco
          rawData[pixelOffset] = 250;
          rawData[pixelOffset + 1] = 246;
          rawData[pixelOffset + 2] = 240;
          rawData[pixelOffset + 3] = 255;
        } else {
          rawData[pixelOffset] = r;
          rawData[pixelOffset + 1] = g;
          rawData[pixelOffset + 2] = b;
          rawData[pixelOffset + 3] = 255;
        }
      }
    }
  }

  const compressed = zlib.deflateSync(rawData);

  const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  const finalPng = Buffer.concat([pngHeader, ihdrChunk, idatChunk, iendChunk]);
  fs.writeFileSync(outputPath, finalPng);
  console.log(`Gerado: ${outputPath} (${size}x${size})`);
}

const publicDir = path.join(__dirname, 'public');
generatePng(192, path.join(publicDir, 'icon-192.png'));
generatePng(512, path.join(publicDir, 'icon-512.png'));
generatePng(180, path.join(publicDir, 'apple-touch-icon.png'));

