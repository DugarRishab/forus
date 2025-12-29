/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'hsl(340, 75%, 60%)',
          hover: 'hsl(340, 75%, 55%)',
          soft: 'hsl(340, 40%, 20%)',
        },
        secondary: {
          DEFAULT: 'hsl(280, 55%, 65%)',
          soft: 'hsl(280, 40%, 20%)',
        },
        accent: {
          DEFAULT: 'hsl(25, 90%, 60%)',
          soft: 'hsl(25, 40%, 20%)',
        },
        bg: {
          DEFAULT: 'hsl(260, 20%, 10%)',
          card: 'hsl(260, 20%, 14%)',
          elevated: 'hsl(260, 20%, 18%)',
        },
        text: {
          DEFAULT: 'hsl(260, 15%, 90%)',
          secondary: 'hsl(260, 10%, 70%)',
          muted: 'hsl(260, 10%, 50%)',
        },
        border: {
          DEFAULT: 'hsl(260, 15%, 25%)',
          light: 'hsl(260, 15%, 20%)',
        }
      },
      fontFamily: {
        display: ['"Borel"', 'cursive'],
        body: ['"Nunito Sans"', 'sans-serif'],
        handwritten: ['"Borel"', 'cursive'],
      },
      animation: {
        'fade-in': 'fadeInUp 0.4s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'fly-away': 'flyAway 0.8s forwards cubic-bezier(0.4, 0, 0.2, 1)',
        'heart-explode': 'heartExplode 0.6s ease-out forwards',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        flyAway: {
          '0%': { transform: 'translate(0, 0) rotate(0) scale(1)', opacity: '1' },
          '20%': { transform: 'translate(-20px, 10px) rotate(-5deg) scale(1.05)' },
          '100%': { transform: 'translate(500px, -500px) rotate(15deg) scale(0.2)', opacity: '0' },
        },
        heartExplode: {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '50%': { transform: 'scale(1.5)', opacity: '1' },
          '100%': { transform: 'scale(2)', opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}
