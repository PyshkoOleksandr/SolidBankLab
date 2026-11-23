import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ejs from "ejs";
import { defineConfig } from "vite";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

/**
 * Lightweight Vite plugin that compiles EJS partials inside HTML entry files
 * during both dev server and production build.
 */
function solidBankEjsPlugin() {
  const partialsDir = resolve(__dirname, "src/partials");

  return {
    name: "solidbank-ejs",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        return ejs.render(
          html,
          {
            appName: "SolidBank",
            year: 2026
          },
          {
            filename: ctx.filename,
            views: [partialsDir]
          }
        );
      }
    },
    handleHotUpdate({ file, server }) {
      if (file.endsWith(".ejs")) {
        server.ws.send({ type: "full-reload" });
      }
    }
  };
}

export default defineConfig({
  base: "./",
  root: ".",
  plugins: [solidBankEjsPlugin()],
  css: {
    preprocessorOptions: {
      scss: {
        api: "modern-compiler"
      }
    }
  },
  server: {
    port: 5173,
    open: false
  },
  preview: {
    port: 4173
  },
  build: {
    outDir: "dist",
    sourcemap: true,
    rollupOptions: {
      input: {
        dashboard: resolve(__dirname, "index.html"),
        transactions: resolve(__dirname, "transactions.html"),
        transfers: resolve(__dirname, "transfers.html"),
        settings: resolve(__dirname, "settings.html")
      }
    }
  }
});
