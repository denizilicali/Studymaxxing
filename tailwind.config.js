/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF8F2',
        paper: '#FFFDF9',
        line: '#E9E2D6',
        ink: '#2E2438',
        accent: { DEFAULT: '#7B68A6', soft: '#EFEAF6', dark: '#3B2A4D' },
      },
      fontFamily: { sans: ['"Manrope"', 'ui-rounded', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 1px 2px rgba(46,36,56,0.06)' },
    },
  },
  plugins: [],
}
