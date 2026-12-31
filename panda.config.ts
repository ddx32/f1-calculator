import { defineConfig } from "@pandacss/dev";

export default defineConfig({
  preflight: true,
  // Panda 2 no longer adds these implicitly; without them utilities lose
  // shorthands and token resolution (e.g. darkGray becomes the CSS named color).
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
  include: ["./src/**/*.{js,jsx,ts,tsx}"],
  exclude: [],
  outdir: "styled-system",
  theme: {
    extend: {
      tokens: {
        colors: {
          black: { value: "#000000" },
          white: { value: "#FFFFFF" },
          darkGray: { value: "#292929" },
          midGray: { value: "#313131" },
          lightGray: { value: "#4E4E4E" },
          thinGray: { value: "#B4B4B4" },
          gold: { value: "#E1A500" },
          danger: { value: "#B3170B" },
          // Secondary text on light backgrounds.
          inkGray: { value: "#555555" },
        },
      },
    },
  },
});
