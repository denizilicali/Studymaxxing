/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FBF6EE',
        ink: '#29243D',
        accent: { DEFAULT: '#4B3D96', soft: '#ECE8F8', dark: '#3A2E7A' },
      },
      fontFamily: { sans: ['"Manrope"', 'ui-rounded', 'system-ui', 'sans-serif'] },
      boxShadow: {
        soft: '0 1px 2px rgba(41,36,61,0.05), 0 8px 24px -10px rgba(75,61,150,0.22)',
        lift: '0 2px 4px rgba(41,36,61,0.06), 0 16px 36px -14px rgba(75,61,150,0.35)',
        cta: '0 1px 0 rgba(255,255,255,0.25) inset, 0 12px 24px -10px rgba(58,46,122,0.65)',
      },
    },
  },
  plugins: [],
}
