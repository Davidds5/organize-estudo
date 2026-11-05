import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F6F4F0", // Fundo papel/linho calmo
        card: "#FFFFFF",
        terracotta: {
          DEFAULT: "#A25E35", // Terracota aveludado fosco (baixo estímulo)
          dark: "#7A4220",
          light: "#FAF8F5",
          soft: "#F0E9E2",
        },
        mauve: {
          DEFAULT: "#8C5866",
          dark: "#6B3E4B",
          light: "#F7F0F2",
        },
        coffee: {
          DEFAULT: "#24211E", // Grafite escuro suave
          muted: "#6B655F",   // Textos secundários tranquilos
          faint: "#96908A",   // Bordas e labels discretos
        },
        surface: {
          muted: "#FAF8F5",
          hover: "#EFEBE4",
          border: "#E6E2DC",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
