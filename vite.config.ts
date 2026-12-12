import { defineConfig } from "vite";
import { resolve } from "node:path";
import { seoPlugin } from "./scripts/seo-plugin";

export default defineConfig({
  plugins: [seoPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        learn: resolve(__dirname, "learn/index.html"),
        practice: resolve(__dirname, "practice/index.html"),
        type: resolve(__dirname, "type/index.html"),
        saved: resolve(__dirname, "saved/index.html"),
      },
    },
  },
});
