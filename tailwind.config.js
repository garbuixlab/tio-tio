/** @type {import('tailwindcss').Config} */
// Paleta del disseny: crema, blanc i un sol coral. Tot en pixel art.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8EB',
        paper: '#FFFFFF',
        coral: { DEFAULT: '#FF716C', dark: '#E8544F', soft: '#FFD9D6', ghost: '#F6CFCB' },
        ink: '#2B201E',
        muted: '#8C7B77',
      },
      fontFamily: {
        // Títols i destacats
        goth: ['"Jacquarda Bastarda 9"', 'serif'],
        // Text en cursiva (destacats)
        serif: ['"IBM Plex Serif"', 'Georgia', 'serif'],
        // Text general i botons
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        // Botons
        pixel: ['"Pixelify Sans"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
