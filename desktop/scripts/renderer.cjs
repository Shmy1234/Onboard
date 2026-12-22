const path = require("node:path");
const { createServer } = require("node:http");
const { once } = require("node:events");

async function bundle() {
  const { build } =
    await import("../../web/node_modules/vite/dist/node/index.js");
  const root = path.resolve("site");
  const entry = path.join(root, "citation-check.jsx").replaceAll("\\", "/");
  const result = await build({
    root,
    configFile: false,
    publicDir: false,
    logLevel: "error",
    resolve: { alias: { "@": path.join(root, "src") } },
    esbuild: { jsx: "automatic" },
    plugins: [
      {
        name: "citation-check",
        resolveId(id) {
          if (id === entry) return entry;
        },
        load(id) {
          if (id === entry)
            return `
          import {createRoot} from "react-dom/client";
          import {DesktopBridge} from "@/components/ai/DesktopBridge";
          createRoot(document.querySelector("main")).render(<DesktopBridge guest />);
        `;
        },
      },
    ],
    build: {
      write: false,
      rollupOptions: { input: entry, output: { inlineDynamicImports: true } },
    },
  });
  return result.output[0].code;
}

async function serveRenderer() {
  const script = await bundle();
  const server = createServer((req, res) => {
    if (req.url === "/app/ask-the-repo") {
      res.setHeader("Content-Type", "text/html");
      res.end(
        '<!doctype html><main></main><script type="module" src="/app.js"></script>',
      );
    } else if (req.url === "/app.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(script);
    } else res.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

module.exports = { serveRenderer };
