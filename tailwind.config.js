/** @type {import('tailwindcss').Config} */
// Disseny net: blanc, negre i un sol accent vermell (esbós «El Tió de Nadal»).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FFFFFF',
        card: '#FFFFFF',
        ink: '#111111',
        muted: '#8A8A8A',
        line: '#E5E5E5',
        soft: '#F3F3F3',
        red: { DEFAULT: '#FF2A1F', soft: '#FFF1F0' },
        pine: { DEFAULT: '#1FA02A', soft: '#EAF6EB' },
      },
      screens: {
        // Pantalles d'escriptori baixes: compacta el que no cap sense scroll.
        short: { raw: '(min-width: 1024px) and (max-height: 820px)' },
        xshort: { raw: '(min-width: 1024px) and (max-height: 780px)' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Silkscreen', 'ui-monospace', 'monospace'],
        pixel: ['"Pixelify Sans"', 'ui-monospace', 'monospace'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
