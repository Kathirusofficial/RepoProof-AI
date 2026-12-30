/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#09090B',
          900: '#0C0C0F',
          850: '#111114',
        },
        surface: {
          base: '#0F0F12',
          card: '#141418',
          elevated: '#1B1B20',
          hover: '#232329',
          border: '#27272D',
          'border-light': '#34343C',
        },
        proof: {
          emerald: '#10B981',
          cyan: '#14B8A6',
          indigo: '#0D9488',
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
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.35)',
        card: '0 2px 8px -2px rgba(0, 0, 0, 0.4)',
        glow: 'none',
        'cyan-glow': 'none',
      },
    },
  },
  plugins: [],
};
