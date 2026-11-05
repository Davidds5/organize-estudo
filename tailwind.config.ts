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
        canvas: "#F7F3EE",
        card: "#FFFFFF",
        terracotta: {
          DEFAULT: "#C85A17",
          dark: "#8E3608",
          light: "#FAF6F0",
          soft: "#F2DFD3",
        },
        mauve: {
          DEFAULT: "#A25265",
          dark: "#7D3D4E",
          light: "#F5E9EC",
        },
        coffee: {
          DEFAULT: "#1F140E",
          muted: "#5C453B",
          faint: "#8D7B70",
        },
        surface: {
          muted: "#FAF6F0",
          hover: "#EDE4D8",
          border: "#E2D7CB",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      boxShadow: {
        tactile: "0 4px 0 #8E3608",
        "tactile-hover": "0 6px 0 #8E3608",
        "tactile-active": "0 1px 0 #8E3608",
        "tactile-sec": "0 3px 0 #D5C5B5",
        "tactile-sec-hover": "0 5px 0 #D5C5B5",
        "tactile-sec-active": "0 1px 0 #D5C5B5",
      },
    },
  },
  plugins: [],
};

export default config;

