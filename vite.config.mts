import autoprefixer from "autoprefixer";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { hosting, readBasePath } from "./scripts/hosting.mjs";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // From the deploy settings only: see scripts/hosting.mjs.
  const publicUrl = readBasePath(env);

  return {
    base: `${publicUrl}/`,
    build: { outDir: "build", manifest: true },
    css: { postcss: { plugins: [autoprefixer()] } },
    define: {
      "process.env.PUBLIC_URL": JSON.stringify(publicUrl),
      "process.env.REACT_APP_USE_DEFAULT_PORTLAND_LOCATION": JSON.stringify(
        env.REACT_APP_USE_DEFAULT_PORTLAND_LOCATION,
      ),
      "process.env.REACT_APP_USE_FIXTURE": JSON.stringify(
        env.REACT_APP_USE_FIXTURE,
      ),
    },
    plugins: [react(), hosting(env)],
    resolve: {
      alias: {
        "!mapbox-gl": "mapbox-gl",
      },
    },
  };
});
