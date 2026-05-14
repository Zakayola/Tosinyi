/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        vault: {
          50:  "#f0f4ff",
          100: "#dde6ff",
          200: "#c3d1fe",
          300: "#9cb2fc",
          400: "#7389f8",
          500: "#5361f0",
          600: "#3f43e4",
          700: "#3534ca",
          800: "#2d2da3",
          900: "#2a2b81",
          950: "#1a1a4e",
        },
        surface: {
          DEFAULT: "#0f0f1a",
          card:    "#16162a",
          border:  "#2a2a45",
          hover:   "#1e1e35",
        },
      },
      backgroundImage: {
        "gradient-radial":   "radial-gradient(var(--tw-gradient-stops))",
        "vault-glow":        "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(83,97,240,0.3), transparent)",
      },
      animation: {
        "fade-in":     "fadeIn 0.4s ease-out",
        "slide-up":    "slideUp 0.4s ease-out",
        "pulse-slow":  "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow":        "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%":   { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        glow: {
          "0%":   { boxShadow: "0 0 20px rgba(83,97,240,0.3)" },
          "100%": { boxShadow: "0 0 40px rgba(83,97,240,0.6)" },
        },
      },
    },
  },
  plugins: [],
};
