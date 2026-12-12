/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: "#263D32",
        "deep-sage": "#526B57",
        "soft-sage": "#A8B69B",
        "warm-beige": "#E9E5D9",
        ivory: "#F7F5EF",
        terracotta: "#C99D7B",
      },
      fontFamily: {
        serif: ['"DM Serif Display"', 'serif'],
        sans: ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
