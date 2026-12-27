/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Luxurious black + neon lime league theme.
        ink: '#050604',
        surface: '#0A0C09',
        panel: '#0D0F0B',
        line: '#24271F',
        lime: {
          50: '#F4FFE0',
          100: '#E6FFC0',
          200: '#D4FF8F',
          300: '#C6FF64',
          400: '#B5FF35',
          500: '#B5FF35',
          600: '#96DB1B',
          700: '#6FA512',
          800: '#4B710E',
          900: '#2F4709',
        },
        // Legacy aliases kept so existing match centre pages share the new theme.
        pitch: {
          50: '#F4FFE0',
          100: '#E6FFC0',
          200: '#D4FF8F',
          300: '#C6FF64',
          400: '#B5FF35',
          500: '#B5FF35',
          600: '#96DB1B',
          700: '#6FA512',
          800: '#4B710E',
          900: '#2F4709',
        },
        navy: {
          50: '#EFF1EB',
          100: '#D9DDD3',
          200: '#B5BBAE',
          300: '#8A8F82',
          400: '#6E7468',
          500: '#555A50',
          600: '#3D423A',
          700: '#2A2E27',
          800: '#1A1D17',
          900: '#0D0F0B',
          950: '#050604',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 18px -4px rgba(0, 0, 0, 0.65)',
        glow: '0 0 0 1px rgba(181, 255, 53, 0.28), 0 8px 26px -10px rgba(181, 255, 53, 0.2)',
      },
    },
  },
  plugins: [],
};
