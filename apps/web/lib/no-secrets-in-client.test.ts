import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const skip = new Set(["node_modules", ".next", ".expo", "dist", ".output", ".wxt"]);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (skip.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

// Code that ships to browsers or phones: web client components and the whole mobile app.
const clientFiles = [
  ...sources(join(repo, "apps/web")).filter((file) => /^\s*["']use client["']/.test(readFileSync(file, "utf8"))),
  ...sources(join(repo, "apps/mobile/src")),
];

// Only these prefixes are meant to be inlined into a client bundle.
const PUBLIC_ENV = /^(NEXT_PUBLIC_|EXPO_PUBLIC_)|^NODE_ENV$/;

describe("client bundles", () => {
  it("covers the web client components and the mobile app", () => {
    expect(clientFiles.some((file) => file.includes("apps/web/"))).toBe(true);
    expect(clientFiles.some((file) => file.includes("apps/mobile/"))).toBe(true);
  });

  it("read no server-only environment variable", () => {
    const leaks = clientFiles.flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/process\.env\.([A-Z0-9_]+)|process\.env\[["']([A-Z0-9_]+)["']\]/g)]
        .map((match) => match[1] ?? match[2] ?? "")
        .filter((name) => !PUBLIC_ENV.test(name))
        .map((name) => `${relative(repo, file)}: ${name}`),
    );
    expect(leaks).toEqual([]);
  });

  it("never name a provider key or auth secret", () => {
    const secretNames = /\b(GROQ_API_KEYS|GEMINI_API_KEYS|OPENROUTER_API_KEYS|NVIDIA_API_KEYS|ELEVENLABS_API_KEYS|RESEND_API_KEY|BETTER_AUTH_SECRET|GOOGLE_CLIENT_SECRET|DATABASE_URL\w*)\b/;
    const hits = clientFiles.filter((file) => secretNames.test(readFileSync(file, "utf8"))).map((file) => relative(repo, file));
    expect(hits).toEqual([]);
  });
});
