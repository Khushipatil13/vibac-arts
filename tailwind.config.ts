import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      keyframes: {
        "home-rise": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "home-rise": "home-rise 0.85s cubic-bezier(0.22, 1, 0.36, 1) both"
      },
      colors: {
        page: "#FBF6F6",
        adm: {
          canvas: "#eef2f9",
          fog: "#f4f6fb",
          card: "#ffffff",
          ink: "#0f172a",
          muted: "#64748b",
          line: "rgba(15, 23, 42, 0.08)",
          blue: "#5b8def",
          "blue-soft": "#e8eefb",
          peach: "#ffede5",
          coral: "#e8956f",
          mint: "#e3f6f4",
          teal: "#0d9488",
          lilac: "#e8e4ff"
        }
      },
      boxShadow: {
        "adm-card": "0 4px 24px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)",
        "adm-float": "0 12px 40px rgba(91, 141, 239, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
