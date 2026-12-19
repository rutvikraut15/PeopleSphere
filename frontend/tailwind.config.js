/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: {
          DEFAULT: '#0B1324',
          soft: '#111C33',
        },
        navy: {
          DEFAULT: '#16233B',
          hover: '#1D2D4B',
        },
        indigo: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          500: '#4F6BED',
          600: '#3B5BDB',
          700: '#2F4BC4',
          DEFAULT: '#3B5BDB',
          hover: '#2F4BC4',
        },
        cobalt: {
          DEFAULT: '#3B5BDB',
          hover: '#2F4BC4',
          soft: '#EEF2FF',
        },
        teal: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
          DEFAULT: '#0D9488',
          bright: '#14B8A6',
          soft: '#E6F7F5',
        },
        canvas: '#F6F7FB',
        ivory: '#F6F7FB',
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F9FAFC',
        },
        ink: {
          DEFAULT: '#0F172A',
          secondary: '#475569',
          muted: '#64748B',
          subtle: '#94A3B8',
        },
        line: {
          DEFAULT: '#E5E9F2',
          strong: '#CBD5E1',
        },
        status: {
          success: '#059669',
          warning: '#D97706',
          danger: '#E11D48',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(11, 19, 36, 0.03)',
        card: '0 1px 2px 0 rgba(11, 19, 36, 0.04), 0 1px 3px 0 rgba(11, 19, 36, 0.02)',
        elevated: '0 10px 28px -6px rgba(11, 19, 36, 0.08), 0 2px 8px -2px rgba(11, 19, 36, 0.04)',
        popover: '0 16px 36px -8px rgba(11, 19, 36, 0.14), 0 4px 12px -2px rgba(11, 19, 36, 0.06)',
        modal: '0 24px 60px -12px rgba(11, 19, 36, 0.28)',
      },
      borderRadius: {
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px) scale(0.99)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-up': 'slide-up 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-down': 'slide-down 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        'toast-in': 'toast-in 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
