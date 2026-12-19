import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFFFFF',
        mist: '#F8F9FA',
        fog: '#F1F5F6',
        stone: '#F5F6F7',
        blush: '#F4F7F8',
        hairline: '#E7ECEE',
        taupe: '#727B80',
        espresso: '#23282B',
        ink: '#2B3033',
        fiji: '#1F6E73',
        sand: '#C29771',
        pop: '#1F6E73',
        rose: '#E4EFF0',
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        script: ['var(--font-caveat)', 'var(--font-playfair)', 'cursive'],
        sans: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-space-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 20px 50px -28px rgba(31,42,46,0.18)',
        card: '0 10px 30px -20px rgba(31,42,46,0.14)',
        elevated: '0 24px 56px -24px rgba(31,42,46,0.22)',
        pill: '0 10px 24px -12px rgba(31,42,46,0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
