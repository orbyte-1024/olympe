// @ts-check
import { spawnSync } from "node:child_process";
import { serwist } from "@serwist/next/config";

// Same revision for the whole deploy: Vercel gives the commit, git works locally.
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ??
  String(Date.now());

export default serwist({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  // The offline page and the main pages are ready before the first time the network drops.
  // Photos, video and audio are cached on first use instead: precaching them costs megabytes on mobile data.
  globIgnores: ["public/images/**", "public/videos/**", "public/audio/**"],
  additionalPrecacheEntries: ["/~offline", "/", "/download"].map((url) => ({ url, revision })),
});
