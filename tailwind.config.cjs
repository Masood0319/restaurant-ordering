/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}",
    "./hooks/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          50: "#FBF2F3",
          100: "#F5E1E3",
          200: "#E9C2C7",
          300: "#D99AA2",
          400: "#C46B77",
          500: "#A94454",
          600: "#8B2635",
          700: "#74202C",
          800: "#5C1A23",
          900: "#43131A",
        },
        cream: {
          50: "#FFFDFA",
          100: "#FFF8EF",
          200: "#FBEEDD",
          300: "#F4DFC4",
          400: "#EACBA4",
        },
        gold: {
          50: "#FDF6E7",
          100: "#FAEAC8",
          200: "#F3D797",
          300: "#EBC063",
          400: "#E8A23A",
          500: "#D68C26",
          600: "#B06F1B",
          700: "#8A5617",
        },
        charcoal: {
          50: "#F5F5F4",
          100: "#E7E6E4",
          200: "#CFCDC9",
          300: "#A8A5A0",
          400: "#7B7873",
          500: "#5A5752",
          600: "#42403C",
          700: "#333130",
          800: "#242424",
          900: "#181817",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-playfair)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(36,36,36,0.04), 0 8px 24px -12px rgba(36,36,36,0.16)",
        lift: "0 18px 40px -18px rgba(36,36,36,0.28)",
        card: "0 1px 3px rgba(36,36,36,0.06), 0 12px 32px -20px rgba(36,36,36,0.22)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out both",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};
