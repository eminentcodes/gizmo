import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#05080f",
          900: "#070b14",
          850: "#0a1120",
          800: "#0c1424",
          750: "#101b30",
          700: "#172642",
          600: "#243858",
        },
        lime: {
          DEFAULT: "#c9f53b",
          bright: "#d9ff55",
          dim: "#86a827",
          deep: "#3c4d12",
        },
        coral: "#ff5b45",
        sky: "#5bc8ff",
        gold: "#ffc857",
        paper: "#f3f0e6",
        muted: "#94a1b8",
      },
      fontFamily: {
        display: ['"Bungee"', "Impact", "sans-serif"],
        sans: ['"Space Grotesk"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        cabinet: "0 5px 0 #02050c, 0 28px 60px -32px rgba(0,0,0,0.95)",
        button: "0 4px 0 #6f8c16",
      },
    },
  },
  plugins: [],
};

export default config;
