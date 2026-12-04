/** @type {import('tailwindcss').Config} */
// Paleta del wireframe «Tió, tió!»: paper, tinta, vermell, verd i mostassa.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F3EFE3',
        card: '#FFFDF5',
        ink: '#1E1E1A',
        muted: '#7C786C',
        line: '#D9D3C2',
        red: { DEFAULT: '#B5362C', soft: '#F6DCD6' },
        pine: { DEFAULT: '#5B7A4E', soft: '#E3EADB' },
        mustard: '#D9B26A',
      },
      screens: {
        // Pantalles d'escriptori baixes: compacta el que no cap sense scroll.
        short: { raw: '(min-width: 1024px) and (max-height: 860px)' },
      },
      fontFamily: {
        pixel: ['"Pixelify Sans"', 'ui-monospace', 'monospace'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
