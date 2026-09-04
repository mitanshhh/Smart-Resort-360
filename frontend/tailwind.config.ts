import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: '#EBE7DF',
        input: '#F2EFE9',
        ring: '#D4AF37',
        background: '#FAF8F5',
        foreground: '#1C1C1E',
        primary: {
          DEFAULT: '#D4AF37',
          foreground: '#ffffff',
          container: '#F3E5AB',
        },
        secondary: {
          DEFAULT: '#8E8E93',
          foreground: '#ffffff',
          container: '#EBE7DF',
        },
        tertiary: {
          DEFAULT: '#5f5e59',
          foreground: '#ffffff',
          container: '#94928c',
        },
        surface: {
          DEFAULT: '#FAF8F5',
          dim: '#dcd9d9',
          bright: '#FFFFFF',
          container: '#F2EFE9',
          high: '#eae7e7',
          highest: '#e5e2e1',
          inverse: '#1C1C1E',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: '#F2EFE9',
          foreground: '#8E8E93',
        },
        accent: {
          DEFAULT: '#D4AF37',
          foreground: '#ffffff',
        },
        popover: {
          DEFAULT: '#FFFFFF',
          foreground: '#1C1C1E',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#1C1C1E',
        },
        brand: {
          bg: '#FAF8F5',
          dark: '#1C1C1E',
          gold: '#D4AF37',
          gray: '#8E8E93',
          card: '#FFFFFF',
          input: '#F2EFE9'
        },
        status: {
          progress: '#FFE8CC',
          'progress-text': '#D97706',
          dispatched: '#D1FAE5',
          'dispatched-text': '#059669',
        }
      },
      borderRadius: {
        '3xl': '2rem',
        '2xl': '1.5rem',
        xl: '1rem',
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'dark': '0 10px 40px -10px rgba(0, 0, 0, 0.5)',
      },
      fontFamily: {
        sans: ['var(--font-hanken)', 'system-ui', 'sans-serif'],
        display: ['var(--font-caslon)', 'system-ui', 'serif'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-out-right': {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(100%)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'fade-out': {
          from: { opacity: '1' },
          to: { opacity: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'slide-out-right': 'slide-out-right 0.3s ease-out',
        'fade-in': 'fade-in 0.2s ease-out',
        'fade-out': 'fade-out 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
