/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Design system palette
        background: '#080D18',
        'bg-secondary': '#101827',
        'bg-card': '#162235',
        gold: {
          DEFAULT: '#F5B942',
          light: '#F9CF71',
          dark: '#D99A1E',
        },
        muted: '#94A3B8',
        success: '#22C55E',
        danger: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Rajdhani', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'stadium-gradient': 'linear-gradient(135deg, #080D18 0%, #101827 50%, #0D1B2A 100%)',
        'gold-gradient': 'linear-gradient(90deg, #D99A1E 0%, #F5B942 50%, #F9CF71 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-gold': 'pulseGold 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(245,185,66,0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(245,185,66,0)' },
        },
      },
    },
  },
  plugins: [],
};
