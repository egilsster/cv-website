// Bundles index.html into dist/, with the CSS inlined so the page renders from one request.
import { rm } from "node:fs/promises";

const { outputs } = await Bun.build({
  entrypoints: ["index.html"],
  minify: true,
  publicPath: "./",
});

async function read(extension: string): Promise<string> {
  const output = outputs.find(({ path }) => path.endsWith(extension));
  if (!output) throw new Error(`No ${extension} file in the bundle`);

  return (await output.text()).trim();
}

const css = await read(".css");

// Bun always adds an entry script, which is empty as long as the page has no modules.
if (await read(".js")) throw new Error("Unexpected JavaScript in the bundle");

const html = new HTMLRewriter()
  .on('link[rel="stylesheet"]', {
    element(link) {
      link.replace(`<style>${css}</style>`, { html: true });
    },
  })
  .on("script[src]", {
    element(script) {
      script.remove();
    },
  })
  .transform(await read(".html"));

if (!html.includes("<style>")) throw new Error("No stylesheet to inline");

await rm("dist", { recursive: true, force: true });
await Bun.write("dist/index.html", html);

for (const output of outputs) {
  if (/\.(html|css|js)$/.test(output.path)) continue;
  await Bun.write(`dist/${output.path}`, output);
}

const size = Bun.gzipSync(html).length / 1000;
console.log(`dist/index.html: ${size.toFixed(1)} kB gzipped`);
