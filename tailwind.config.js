/** @type {import('tailwindcss').Config} */
module.exports = {
  // Dark mode via class (NativeWind sets it from the phone's setting: src/hooks/useTheme.tsx)
  darkMode: 'class',
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      screens: {
        xs: '360px',
        phone: '400px',
        tablet: '768px',
      },
      colors: {
        // The app is black and white: every `gray-*` class is Tailwind's neutral ramp, as plain hex. The same hex values
        // are in src/hooks/useTheme.tsx (`gray`), for the places a class can't reach (icon colours, placeholders).
        gray: require('tailwindcss/colors').neutral,
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
        '5xl': '40px',
      },
      // Font sizes are deliberately NOT overridden: Tailwind's default scale (text-xs 12, sm 14, base 16, lg 18,
      // xl 20, 2xl 24, 3xl 30, ...) is the standard. Use the classes; do not add custom sizes here or text-[Npx]
      // in components. (An earlier override made every step ~2px larger and the app read as zoomed in on 360 dp
      // phones.)
      keyframes: {
        'fade-in-down': {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in-down': 'fade-in-down 0.2s ease-out forwards',
      }
    },
  },
  plugins: [],
}
