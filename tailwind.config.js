/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Lobster Two"', 'Georgia', 'serif'],
      },
      colors: {
        skyfest: {
          50: '#eff6ff',
          100: '#dbeafe',
          400: '#38bdf8',
          600: '#0b5fd6',
          800: '#07368c',
          900: '#05235a',
        },
        marigold: {
          300: '#fde047',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#ea580c',
          700: '#c2410c',
        },
        cream: {
          50: '#fffdf7',
          100: '#fff7e6',
          200: '#ffedd5',
        },
      },
      boxShadow: {
        glass: '0 8px 32px rgba(12, 35, 64, 0.14)',
        'glass-dark': '0 16px 48px rgba(10, 18, 36, 0.32)',
        sun: '0 0 80px rgba(251, 191, 36, 0.55)',
      },
      animation: {
        'float-slow': 'floatSlow 7s ease-in-out infinite',
        'drift-left': 'driftLeft 55s linear infinite',
        'drift-left-slow': 'driftLeft 90s linear infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-1deg)' },
          '50%': { transform: 'translateY(-14px) rotate(1.5deg)' },
        },
        driftLeft: {
          '0%': { transform: 'translateX(110vw)' },
          '100%': { transform: 'translateX(-120%)' },
        },
      },
    },
  },
  plugins: [],
};
