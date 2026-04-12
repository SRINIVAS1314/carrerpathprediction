/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        /** Main app background — very light blue (not white) */
        page: '#EAF4FF',
        /** Cards and elevated surfaces */
        surface: '#FFFFFF',
        /** Primary sky blue */
        primary: '#38BDF8',
        /** Text / emphasis */
        accent: '#0F172A',
        /** Light blue borders */
        borderline: '#DCEAFB',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(15, 23, 42, 0.06)',
        card: '0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 10px 28px -8px rgba(56, 189, 248, 0.08)',
        lift: '0 12px 40px -12px rgba(56, 189, 248, 0.2)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'slide-up': 'slideUp 0.45s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
