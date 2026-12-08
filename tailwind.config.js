/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8EC',
        ink: '#4A3F55',
        accent: { DEFAULT: '#7C5CBF', soft: '#EFE8FB', dark: '#5E428F' },
      },
      fontFamily: { sans: ['"Nunito"', 'ui-rounded', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 6px 24px -8px rgba(94,66,143,0.25)' },
    },
  },
  plugins: [],
}
