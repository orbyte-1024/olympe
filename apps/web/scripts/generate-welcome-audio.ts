import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_APP_NAME,
  resolveWelcomeCues,
  resolveWelcomeTranscript,
} from "../content/voice/welcome-scripts";
import { ElevenLabsClient, parseApiKeys } from "../lib/voice/elevenlabs-client";
import { VOICE_LOCALES, type VoiceLocale, type VoiceManifest, type VoiceTrack } from "../lib/voice/types";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "../../..");
const audioDir = path.join(projectRoot, "apps/web/public/audio");
const manifestPath = path.join(audioDir, "manifest.json");
const dryRun = process.argv.includes("--dry-run");

async function fileMetadata(filePath: string) {
  try {
    const data = await readFile(filePath);
    return {
      sizeBytes: data.byteLength,
      sha256: createHash("sha256").update(data).digest("hex"),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { sizeBytes: 0, sha256: "" };
    }
    throw error;
  }
}

async function main() {
  await mkdir(audioDir, { recursive: true });

  const appName = process.env.APP_NAME?.trim() || DEFAULT_APP_NAME;
  const apiKeys = parseApiKeys(process.env.ELEVENLABS_API_KEYS);
  if (!dryRun && apiKeys.length === 0) {
    throw new Error("ELEVENLABS_API_KEYS is required to generate audio. Use --dry-run to build the manifest only.");
  }

  const client = dryRun ? null : ElevenLabsClient.fromEnv();
  const tracks = {} as Record<VoiceLocale, VoiceTrack>;
  const failures: VoiceLocale[] = [];

  for (const locale of VOICE_LOCALES) {
    const cues = resolveWelcomeCues(locale, appName);
    const transcript = resolveWelcomeTranscript(locale, appName);
    const fileName = `welcome-${locale}.mp3`;
    const filePath = path.join(audioDir, fileName);

    if (client) {
      try {
        const audio = await client.synthesize(transcript);
        await writeFile(filePath, Buffer.from(audio));
        console.log(`Generated ${fileName}`);
      } catch (error) {
        failures.push(locale);
        const reason = error instanceof Error ? error.message : String(error);
        console.error(`Could not generate ${fileName}: ${reason}`);
      }
    }

    tracks[locale] = {
      locale,
      audioPath: `/audio/${fileName}`,
      durationMs: cues.at(-1)?.endMs ?? 0,
      ...(await fileMetadata(filePath)),
      cues,
      transcript,
    };
  }

  const manifest: VoiceManifest = { version: 1, tracks };
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`${dryRun ? "Dry run: wrote" : "Wrote"} ${path.relative(projectRoot, manifestPath)}`);

  if (failures.length > 0) {
    console.error(`Audio generation failed for: ${failures.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
