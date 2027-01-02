import { readdirSync } from "node:fs";

import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";

import { COOKIE_SESSION, estProtegee, PAGES_ETUDIANT, PAGES_VISITEUR } from "@/lib/auth/chemins";
import { config } from "@/proxy";

const passe = (url: string, options: { headers?: Record<string, string>; cookies?: Record<string, string> } = {}) =>
  unstable_doesMiddlewareMatch({ config, url, ...options });

describe("requêtes contrôlées par le proxy", () => {
  it.each([...PAGES_ETUDIANT, "/themes/un-sujet", "/admin", "/admin/themes/nouveau", "/nouveau-mot-de-passe", "/api/documents/1/telecharger"])(
    "%s passe toujours par le contrôle",
    (url) => expect(passe(url)).toBe(true),
  );

  it("aucune page de l'espace étudiant n'est oubliée", () => {
    const pages = readdirSync("app/(etudiant)", { withFileTypes: true }).filter((d) => d.isDirectory());
    expect(pages.length).toBeGreaterThan(0);
    pages.forEach(({ name }) => {
      expect(estProtegee(`/${name}`), name).toBe(true);
      expect(passe(`/${name}`), name).toBe(true);
    });
  });

  it.each(["/", "/mentions-legales", "/icon.svg", "/_next/static/chunks/a.js", "/auth/callback"])("%s est servi directement", (url) =>
    expect(passe(url, { cookies: { [COOKIE_SESSION]: "x" } })).toBe(false),
  );

  it.each(PAGES_VISITEUR)("%s n'est contrôlée que si une session existe", (url) => {
    expect(passe(url)).toBe(false);
    expect(passe(url, { cookies: { [COOKIE_SESSION]: "x" } })).toBe(true);
    expect(passe(url, { cookies: { [`${COOKIE_SESSION}.0`]: "x" } })).toBe(true);
  });

  it("le préchargement d'un lien ne passe pas par le contrôle", () =>
    expect(passe("/catalogue", { headers: { "next-router-prefetch": "1" } })).toBe(false));
});
