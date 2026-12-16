/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cap: {
          blue: '#1E40AF',       // Royal Blue
          'blue-hover': '#1D4ED8',
          'blue-dark': '#0F172A', // Dark Navy text
          'blue-light': '#EFF6FF', // Light blue background
          'blue-soft': '#DBEAFE',
          'blue-border': '#BFDBFE',
          accent: '#2563EB',
          success: '#10B981',
          warning: '#F59E0B',
          danger: '#EF4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
