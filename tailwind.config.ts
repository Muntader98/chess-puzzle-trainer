import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Crimson Pro"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#faf6ef',
        ink: '#1a1a1a',
        mute: '#6b6b6b',
        board: { light: '#f0d9b5', dark: '#b58863' },
        forest: { 600: '#5a8a4a', 700: '#4a7a3a', 800: '#3a5a2e' },
        wood: '#b58863',
        danger: '#c64545',
        success: '#4a7a3a',
      },
    },
  },
  plugins: [],
};

export default config;
