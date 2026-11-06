import type { Config } from "tailwindcss";

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta corporativa (se conserva)
        mahiWhite: "#FFFFFF",
        mahiLight: "#F6F6F8",
        mahiDark: "#15161A",
        mahiBlue: "#2F5AFE",
        mahiRed: "#E11D48",
        // Tokens semánticos: cambian solos entre modo claro y oscuro
        canvas: token("canvas"),
        surface: token("surface"),
        sunken: token("sunken"),
        ink: token("ink"),
        line: token("line"),
        accent: token("accent"),
        accentink: token("accent-ink"),
        danger: token("danger"),
        warn: token("warn"),
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgb(21 22 26 / 0.04), 0 12px 32px -16px rgb(21 22 26 / 0.14)",
      },
      keyframes: {
        pop: {
          from: { opacity: "0", transform: "translateY(6px) scale(0.98)" },
          to: { opacity: "1", transform: "none" },
        },
        fade: { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        pop: "pop 160ms ease-out",
        fade: "fade 140ms ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
