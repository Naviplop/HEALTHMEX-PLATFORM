/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        hm: {
          navy: "#071426",
          "navy-deep": "#050e1c",
          "blue-deep": "#102A46",
          "tech-blue": "#147DAB",
          cyan: "#42C6D9",
          white: "#F4F8FC",
          slate: {
            50: "#F8FAFC",
            100: "#F1F5F9",
            200: "#E2E8F0",
            300: "#CBD5E1",
            400: "#94A3B8",
            500: "#64748B",
            600: "#475569",
            900: "#0F172A",
          },
        },
      },
    },
  },
  plugins: [],
}
