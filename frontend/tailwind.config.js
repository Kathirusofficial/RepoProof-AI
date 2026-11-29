/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#06080D',
          900: '#080B11',
          850: '#0D111A',
        },
        surface: {
          base: '#0D111A',
          card: '#131824',
          elevated: '#182030',
          hover: '#1F293D',
          border: '#20293D',
          'border-light': '#2A364F',
        },
        proof: {
          emerald: '#10B981',
          cyan: '#06B6D4',
          indigo: '#6366F1',
          amber: '#F59E0B',
          rose: '#F43F5E',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'Fira Code',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 1px 2px -1px rgba(0, 0, 0, 0.4)',
        card: '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 2px 6px -1px rgba(0, 0, 0, 0.3)',
        glow: '0 0 25px -5px rgba(16, 185, 129, 0.15)',
        'cyan-glow': '0 0 25px -5px rgba(6, 182, 212, 0.15)',
      },
    },
  },
  plugins: [],
};
