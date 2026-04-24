/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'sans-serif'],
      },
      colors: {
        primary: {
          50:  '#fff5e6',
          100: '#fde8c8',
          200: '#fbc88a',
          400: '#f59640',
          500: '#e87820',
          600: '#d46414',
          700: '#b85510',
        },
        warm: {
          50:  '#fdf6e8',
          100: '#f8edda',
          200: '#f0ddbf',
          800: '#3d2510',
          900: '#2c1a0a',
        },
        dark: '#2c1a0a',
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'pulse-soft': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}