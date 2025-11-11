/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'SF Pro Display',
          'SF Pro Text',
          'Inter',
          'Segoe UI',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        chat: '0px 20px 50px rgba(15, 23, 42, 0.1)',
      },
      backgroundImage: {
        'gradient-purple': 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
        'gradient-button': 'linear-gradient(120deg, #8b5cf6 0%, #4c1d95 100%)',
      },
      keyframes: {
        'typing-dot': {
          '0%, 80%, 100%': { opacity: '0.2', transform: 'translateY(0)' },
          '40%': { opacity: '1', transform: 'translateY(-2px)' },
        },
      },
      animation: {
        'typing-dot': 'typing-dot 1s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
