import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep near-black backgrounds — not navy, not charcoal grey.
        canvas: {
          DEFAULT: "#0D0D0D",
          raised: "#141414",
          sunken: "#0A0A0A",
        },
        // Muted teal accent
        accent: {
          DEFAULT: "#2DD4BF",
          dim: "#0F766E",
          soft: "#134E4A",
        },
        // Hairlines and quiet borders
        line: {
          DEFAULT: "#1F1F1F",
          strong: "#2A2A2A",
        },
        // Foreground tiers
        ink: {
          DEFAULT: "#E6E6E6",
          dim: "#A6A6A6",
          faint: "#6B6B6B",
        },
        // Status tints
        ok: { DEFAULT: "#1E3A2A", text: "#86EFAC" },
        warn: { DEFAULT: "#3B2E12", text: "#FBBF24" },
        bad: { DEFAULT: "#3A1A1A", text: "#FCA5A5" },
      },
      fontFamily: {
        sans: ["var(--font-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      spacing: {
        // Generous, never cramped
        "18": "4.5rem",
        "22": "5.5rem",
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "8px",
        lg: "12px",
        xl: "16px",
      },
    },
  },
  plugins: [],
};

export default config;
