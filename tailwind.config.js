/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.html'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#18181B', 2: '#27272A' },
        body: '#3F3F46',
        muted: '#52525B',
        stroke: '#71717A',
        cream: '#FEFCE8',
        tint: '#FEF9C3',
        lemon: { DEFAULT: '#FEF08A', edge: '#FDE047' },
        hairline: '#FDE68A',
        paper: '#FAF9F5',
        line: { DEFAULT: '#E4E4E7', dark: '#3F3F46' },
        ochre: '#854D0E',
        signal: { DEFAULT: '#FACC15', hover: '#EAB308', edge: '#CA8A04' },
        danger: '#B91C1C'
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      }
    }
  }
};
