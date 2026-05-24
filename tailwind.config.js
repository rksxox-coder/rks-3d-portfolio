/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // HUD palette - high contrast on dark, subtle accent
        hud: {
          bg: '#05060a',
          panel: 'rgba(10, 14, 22, 0.6)',
          border: 'rgba(120, 220, 255, 0.18)',
          text: '#cfe7ff',
          dim: '#6b7a90',
          accent: '#7cf3ff',
          warn: '#ffb547',
          danger: '#ff5b6a',
          ok: '#5ef0a0',
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      keyframes: {
        scan: {
          '0%, 100%': { opacity: '0.15' },
          '50%': { opacity: '0.45' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.85)', opacity: '0.8' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        caret: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
      },
      animation: {
        scan: 'scan 2.4s ease-in-out infinite',
        pulseRing: 'pulseRing 1.6s ease-out infinite',
        caret: 'caret 1.06s steps(1) infinite',
      },
    },
  },
  plugins: [],
};
