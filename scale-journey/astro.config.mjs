import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://scale-journey.pages.dev",
  output: "static",
  build: {
    format: "directory",
  },
});
