/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        carbon: '#111111',
        surface: '#F5F5F5',
        'neutral-gray': '#777777',
        'accent-gold': '#D4AF37',
        canvas: '#111111',
        elevated: '#181818',
        interactive: '#222222',
        ink: {
          primary: '#F5F5F5',
          secondary: '#B8B8B8',
          muted: '#777777',
          onLight: '#111111',
          mutedOnLight: '#555555',
        },
        gold: {
          50: '#FBF7E8',
          100: '#F5EBCA',
          200: '#EAD695',
          300: '#DFC164',
          400: '#DEC05A',
          500: '#D4AF37', // Dourado oficial (5% destaque)
          600: '#B89428', // Dourado hover/ativo
          700: '#94741D',
          800: '#6E5616',
          900: '#4A390E',
          950: '#261D07',
        },
        obsidian: {
          50: '#F5F5F5',  // Branco gelo oficial (30%)
          100: '#E8E8E8',
          200: '#D4D4D4',
          300: '#B0B0B0',
          400: '#8E8E8E',
          500: '#777777', // Cinza oficial (15%)
          600: '#555555',
          700: '#3A3A3A',
          750: '#2A2A2A',
          800: '#1F1F1F',
          850: '#181818',
          900: '#111111', // Preto carbono oficial (50%)
          950: '#111111', // Preto carbono oficial (50%)
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 12px rgba(212, 175, 55, 0.16)',
        'subtle-card': '0 8px 24px rgba(0, 0, 0, 0.35)',
      }
    },
  },
  plugins: [],
}
