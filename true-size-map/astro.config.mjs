import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://true-size-map.pages.dev",
  output: "static",
  build: {
    format: "directory",
  },
});
