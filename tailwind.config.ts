import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bri: {
          gold: "#C8A24A",
          goldSoft: "#F5EBD0",
          blue: "#1c3360",
          blueSoft: "#E3ECF6",
          orange: "#ff8300",
          cyan: "#00a5cf",
          teal: "#3bbfab",
          ink: "#0F172A",
          muted: "#64748B",
          line: "#E2E8F0",
          surface: "#FFFFFF",
          bg: "#F8FAFC",
          vice: "#B91C1C",
          approved: "#15803D",
          safety: "#B45309",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-libre-franklin)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 1px rgba(15, 23, 42, 0.03)",
        cardHover:
          "0 8px 24px rgba(15, 23, 42, 0.08), 0 2px 4px rgba(15, 23, 42, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
