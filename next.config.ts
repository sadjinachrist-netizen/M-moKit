import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les tests de parcours compilent à part, sans gêner un « npm run dev » ouvert.
  distDir: process.env.DOSSIER_BUILD ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Un package-lock.json traîne dans D:\coursprojets : on fixe la racine du projet explicitement.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
