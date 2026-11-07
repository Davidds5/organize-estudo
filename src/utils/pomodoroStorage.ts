/**
 * Gerenciamento de Armazenamento Local para o Pomodoro
 * - Preferências no localStorage
 * - Imagem de fundo motivacional exclusiva no IndexedDB (sem envio ao servidor)
 * - Validação estrita de magic bytes e redimensionamento client-side
 */

import { PomodoroSoundType } from './pomodoroAudio';

export interface PomodoroPreferences {
  soundType: PomodoroSoundType;
  soundVolume: number; // 0 a 100
  soundEnabled: boolean;
  playInBreak: boolean;
  wallpaperId: 'none' | 'preset-terracotta' | 'preset-linen' | 'preset-charcoal' | 'preset-amber' | 'preset-wood' | 'preset-moss' | 'custom';
  wallpaperOpacity: number; // 10 a 60
  wallpaperBlur: number; // 0 a 16
  wallpaperOverlay: 'linen' | 'dark';
  motivationalQuote: string; // máx 80 caracteres
  applyToCard: boolean;
  darkModeOled: boolean;
  hideDistractionTip: boolean;
  flipTheme?: 'default' | 'terracotta';
}

export interface WallpaperPreset {
  id: string;
  name: string;
  category: 'gradient' | 'minimal' | 'dark';
  cssBackground: string;
  previewColor: string;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'preset-terracotta',
    name: 'Argila & Terracota',
    category: 'gradient',
    cssBackground: 'radial-gradient(circle at 50% 30%, #C85A17 0%, #8E3608 45%, #24140D 100%)',
    previewColor: '#C85A17',
  },
  {
    id: 'preset-linen',
    name: 'Linho Clovin Tátil',
    category: 'minimal',
    cssBackground: 'radial-gradient(circle at 50% 35%, #FAF7F2 0%, #EFE8DE 50%, #D8CFC2 100%)',
    previewColor: '#EFE8DE',
  },
  {
    id: 'preset-charcoal',
    name: 'Carvão & Noite OLED',
    category: 'dark',
    cssBackground: 'radial-gradient(circle at 50% 40%, #1F1B18 0%, #141210 60%, #0A0908 100%)',
    previewColor: '#141210',
  },
  {
    id: 'preset-amber',
    name: 'Pôr do Sol Âmbar',
    category: 'gradient',
    cssBackground: 'linear-gradient(135deg, #78350F 0%, #B45309 35%, #D97706 70%, #92400E 100%)',
    previewColor: '#D97706',
  },
  {
    id: 'preset-wood',
    name: 'Madeira Nobre',
    category: 'dark',
    cssBackground: 'radial-gradient(circle at 50% 25%, #452213 0%, #2E150B 55%, #180B05 100%)',
    previewColor: '#2E150B',
  },
  {
    id: 'preset-moss',
    name: 'Biblioteca Musgo',
    category: 'dark',
    cssBackground: 'radial-gradient(circle at 50% 30%, #1E3A2B 0%, #14271D 50%, #0A140F 100%)',
    previewColor: '#14271D',
  },
];

const PREFS_STORAGE_KEY = 'organize_estudo_pomodoro_prefs_v1';
const DB_NAME = 'organize_estudo_db';
const DB_VERSION = 1;
const STORE_NAME = 'pomodoro_media';
const CUSTOM_WALLPAPER_KEY = 'custom_wallpaper';

export const DEFAULT_POMODORO_PREFERENCES: PomodoroPreferences = {
  soundType: 'clock',
  soundVolume: 50,
  soundEnabled: true,
  playInBreak: false,
  wallpaperId: 'preset-terracotta',
  wallpaperOpacity: 35,
  wallpaperBlur: 4,
  wallpaperOverlay: 'dark',
  motivationalQuote: 'Persistência supera qualquer obstáculo.',
  applyToCard: false,
  darkModeOled: false,
  hideDistractionTip: false,
  flipTheme: 'default',
};

/**
 * Lê preferências salvas no localStorage
 */
export function loadPomodoroPreferences(): PomodoroPreferences {
  if (typeof window === 'undefined') return DEFAULT_POMODORO_PREFERENCES;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_POMODORO_PREFERENCES;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_POMODORO_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_POMODORO_PREFERENCES;
  }
}

/**
 * Salva preferências no localStorage
 */
export function savePomodoroPreferences(prefs: PomodoroPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignora erro de cota
  }
}

/**
 * Inicializa ou obtém conexão com o IndexedDB do navegador
 */
function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB não suportado neste navegador.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Salva imagem de fundo customizada no IndexedDB (apenas no cliente).
 */
export async function saveCustomWallpaper(dataUrl: string): Promise<void> {
  const db = await openIndexedDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(dataUrl, CUSTOM_WALLPAPER_KEY);

    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Recupera a imagem de fundo customizada do IndexedDB.
 */
export async function getCustomWallpaper(): Promise<string | null> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CUSTOM_WALLPAPER_KEY);

      req.onsuccess = () => resolve((req.result as string) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

/**
 * Remove a imagem de fundo customizada do IndexedDB.
 */
export async function deleteCustomWallpaper(): Promise<void> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(CUSTOM_WALLPAPER_KEY);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Silêncio
  }
}

/**
 * Valida os bytes mágicos do arquivo para garantir que é uma imagem real (JPEG, PNG ou WebP).
 */
async function validateImageMagicBytes(file: File): Promise<boolean> {
  const slice = file.slice(0, 16);
  const buffer = await slice.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return true;
  }

  // WebP: RIFF ... WEBP (bytes 0-3 = "RIFF", bytes 8-11 = "WEBP")
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }

  return false;
}

/**
 * Processa a imagem no cliente:
 * - Valida limite de 5 MB
 * - Inspeciona magic bytes reais
 * - Redimensiona para max 1600px mantendo aspect ratio
 * - Converte para WebP/JPEG com qualidade 0.85
 * - Descarta metadados EXIF
 */
export async function processAndOptimizeImage(file: File): Promise<string> {
  // Limite de 5 MB
  const MAX_BYTES = 5 * 1024 * 1024;
  if (file.size > MAX_BYTES) {
    throw new Error('O arquivo excede o limite de 5 MB. Escolha uma imagem menor.');
  }

  const isValidType = await validateImageMagicBytes(file);
  if (!isValidType) {
    throw new Error('Formato inválido. O arquivo precisa ser uma imagem JPEG, PNG ou WebP autêntica.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1600;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('Não foi possível inicializar o processador gráfico da imagem.'));
            return;
          }

          // Desenho no canvas limpa metadados e comprime
          ctx.drawImage(img, 0, 0, width, height);

          // Tenta webp primeiro, fallback para jpeg
          let dataUrl = canvas.toDataURL('image/webp', 0.85);
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          }

          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error('Falha ao decodificar a imagem fornecida.'));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error('Falha na leitura do arquivo local.'));
    reader.readAsDataURL(file);
  });
}

