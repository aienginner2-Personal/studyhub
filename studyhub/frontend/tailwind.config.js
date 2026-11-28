/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // StudyHub Exact Color Palette
        alabaster: '#F8F9F7',   // Background
        palesage: '#EBF0EC',    // Surface/Cards
        forest: '#1C2621',      // Primary Text
        sage: {
          DEFAULT: '#4A7C59',   // Primary Accent
          dark: '#3B6347',
          light: '#629873',
          tint: '#EBF0EC'
        },
        terracotta: {
          DEFAULT: '#D96B52',   // Highlight Accent
          dark: '#C0553D',
          light: '#E28671'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
