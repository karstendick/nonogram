/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      screens: {
        // Enough room for the game page's full header. Width alone is not
        // enough: a phone on its side, or a foldable's inner screen, is wide
        // but short, and the full header would leave the board no height.
        roomy: { raw: '(min-width: 640px) and (min-height: 700px)' },
      },
    },
  },
  plugins: [],
};
