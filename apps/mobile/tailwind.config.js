/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Monochrome workspace tokens — mirror the web app's semantic names
        // so hand-porting a component from web to mobile is class-copy safe.
        background: "#0a0a0a",
        foreground: "#fafafa",
        card: "#111111",
        border: "#262626",
        muted: "#171717",
        "muted-foreground": "#a1a1a1",
      },
    },
  },
  plugins: [],
};
