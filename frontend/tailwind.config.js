/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        primary: { 600: "#2563eb", 700: "#1d4ed8", 800: "#1e40af" },
        slate: { 850: "#172033", 950: "#0a0f1a" },
      },
    },
  },
  plugins: [],
};
