import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        shopwave: {
          navy: "#1f2a44",
          sky: "#1d9bf0",
          skyDeep: "#127ec6",
          mint: "#2ec4b6",
          mist: "#f3f7fb",
        },
      },
    },
  },
  plugins: [],
};
export default config;
