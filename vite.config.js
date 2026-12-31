import { defineConfig } from "vite";

/** Inline the built stylesheet so the page renders from a single request. */
const inlineCss = {
  name: "inline-css",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const html = bundle["index.html"];
    const css = Object.values(bundle).find((f) => f.fileName.endsWith(".css"));
    const link = /<link rel="stylesheet"[^>]*>/;

    if (!css || !link.test(html.source)) this.error("No stylesheet to inline");

    html.source = html.source.replace(
      link,
      () => `<style>${css.source.trim()}</style>`,
    );
    delete bundle[css.fileName];
  },
};

export default defineConfig({
  base: "/cv-website/",
  plugins: [inlineCss],
});
