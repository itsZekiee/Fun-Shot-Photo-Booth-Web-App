import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFFDF8',
        stone: '#F5EFE6',
        blush: '#FFE9E1',
        hairline: '#E8E0D5',
        taupe: '#6D6259',
        espresso: '#18141F',
        ink: '#14121A',
        pop: '#FF2E63',
        rose: '#FFD6E0',
        marigold: '#FFB703',
        cobalt: '#2563EB',
        tealStudio: '#112A2C',
        midnight: '#121018',
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        script: ['var(--font-caveat)', 'var(--font-playfair)', 'cursive'],
        sans: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-space-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 24px 60px -24px rgba(18,16,24,0.34)',
        card: '0 14px 36px -20px rgba(18,16,24,0.22)',
        polaroid: '0 22px 46px -20px rgba(18,16,24,0.42), 0 6px 16px -6px rgba(18,16,24,0.16)',
        elevated: '0 32px 70px -22px rgba(18,16,24,0.36)',
        glow: '0 16px 40px -10px rgba(255,46,99,0.55)',
        pill: '0 12px 28px -10px rgba(18,16,24,0.45)',
      },
    },
  },
  plugins: [],
};

export default config;
