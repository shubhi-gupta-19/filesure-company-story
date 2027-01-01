/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        paper: '#F8F7F4',
        surface: '#FFFFFF',
        ink: '#14213D',
        slateink: '#475467',
        muted: '#6B7280',
        hairline: '#E6E3DC',
        positive: {
          DEFAULT: '#1F6E43',
          soft: '#EDF6F0',
          border: '#C6E2D1',
        },
        negative: {
          DEFAULT: '#B42318',
          soft: '#FEF3F2',
          border: '#F7C9C5',
        },
        warning: {
          DEFAULT: '#B45309',
          soft: '#FEF7EC',
          border: '#F5D5A8',
        },
        info: {
          DEFAULT: '#1D4E89',
          soft: '#EEF4FA',
          border: '#C7DAEE',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(20, 33, 61, 0.04)',
        card: '0 1px 3px rgba(20, 33, 61, 0.05), 0 1px 2px rgba(20, 33, 61, 0.03)',
      },
    },
  },
  plugins: [],
};

