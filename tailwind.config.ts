import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        stone: '#ECE7E0',
        blush: '#EFEAE3',
        hairline: '#E5E0D8',
        taupe: '#72665A',
        espresso: '#2C2621',
        ink: '#1A1A1A',
        pop: '#FF3B6B',
        rose: '#F7E1E4',
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        script: ['var(--font-caveat)', 'var(--font-playfair)', 'cursive'],
        sans: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-space-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 24px 60px -28px rgba(26,26,26,0.28)',
        card: '0 14px 36px -22px rgba(26,26,26,0.22)',
        polaroid: '0 18px 40px -20px rgba(44,38,33,0.34), 0 4px 12px -4px rgba(44,38,33,0.12)',
        elevated: '0 30px 65px -24px rgba(26,26,26,0.32)',
        pill: '0 12px 28px -10px rgba(26,26,26,0.45)',
      },
    },
  },
  plugins: [],
};

export default config;
