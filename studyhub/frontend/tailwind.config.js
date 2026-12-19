/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // StudyHub Exact Color Palette (Enhanced with light/dark stops)
        alabaster: '#F8F9F7',
        palesage: '#EBF0EC',
        forest: '#1C2621',
        sage: {
          DEFAULT: '#4A7C59',
          dark: '#3B6347',
          deeper: '#2E4E38',
          light: '#629873',
          tint: '#EBF0EC'
        },
        terracotta: {
          DEFAULT: '#D96B52',
          dark: '#C0553D',
          deeper: '#9E432F',
          light: '#E28671'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      boxShadow: {
        'glass': '0 10px 30px -12px rgba(28, 38, 33, 0.14), 0 4px 12px -4px rgba(28, 38, 33, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
        'glass-hover': '0 22px 44px -16px rgba(28, 38, 33, 0.22), 0 8px 18px -6px rgba(74, 124, 89, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
        '3d-card': '0 16px 36px -14px rgba(28, 38, 33, 0.16), 0 3px 0 rgba(203, 213, 206, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
        '3d-float': '0 30px 60px -20px rgba(28, 38, 33, 0.26), 0 10px 24px -10px rgba(74, 124, 89, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        'sage-glow': '0 12px 28px -8px rgba(74, 124, 89, 0.38)',
        'terra-glow': '0 12px 28px -8px rgba(217, 107, 82, 0.36)',
      }
    },
  },
  plugins: [],
}
