import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://focus-noise.pages.dev",
  output: "static",
  build: {
    format: "directory",
  },
});
