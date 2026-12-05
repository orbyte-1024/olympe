# Inclusion Kit

[![CI](https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml/badge.svg)](https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml)

Inclusion Kit is a monorepo containing the web app, mobile app, and supporting packages.

## Voice & Audio Generation

The welcome message is pre-generated once per language (`fr`, `mg`, `en`) and served as a static mp3 with a manifest of synchronized subtitle cues. The web player reads `apps/web/public/audio/manifest.json` and falls back to the browser `speechSynthesis` API when an audio file is missing, invalid, or unavailable offline.

### Environment variables

Add these values to your local `.env` or `.env.local` file:

```bash
# Comma-separated ElevenLabs API keys used with circular rotation.
ELEVENLABS_API_KEYS=key-one,key-two,key-three
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
ELEVENLABS_MODEL_ID=eleven_multilingual_v2

# Optional: overrides the product name used in the generated scripts.
APP_NAME=Inclusion Kit
```

Never commit real API keys. The generator reads them only from the environment.

### Generate or update the static audio

```bash
pnpm voice:generate
```

This writes `apps/web/public/audio/welcome-fr.mp3`, `welcome-mg.mp3`, `welcome-en.mp3`, and regenerates `apps/web/public/audio/manifest.json` with the public paths, estimated duration, size, SHA-256 hash, transcript, and subtitle cues.

To refresh only the manifest without calling ElevenLabs (useful in CI or without credentials):

```bash
pnpm voice:generate --dry-run
```

### Attribution

When the ElevenLabs free plan is used, keep the required attribution visible in the product: **Voice powered by ElevenLabs**.

## AI providers (server-only)

`packages/ai` exposes one `generate()` used by the web server (`apps/web/lib/ai.ts`).
It tries Groq, then Gemini, then OpenRouter, then NVIDIA, and moves to the next one on
`429`, `5xx`, timeouts and network errors. Set the keys in `apps/web/.env.local` locally
and in the Vercel project settings in production:

| Variable | Where to get it |
| --- | --- |
| `GROQ_API_KEYS` | console.groq.com → API Keys |
| `GEMINI_API_KEYS` | aistudio.google.com → Get API key |
| `OPENROUTER_API_KEYS` | openrouter.ai → Settings → Keys |
| `NVIDIA_API_KEYS` | build.nvidia.com → Get API Key |

- Several keys per provider, comma-separated, rotate; a key that failed sits out for a
  cooldown (60 s after a `429`) before being reused.
- `<PROVIDER>_MODEL` overrides a default model when a provider retires it.
- Logs are one JSON line per attempt (`ai.attempt`: provider, attempt, latency, reason),
  never the prompt, the answer or a key.
- `pnpm --filter @inclusion-kit/ai test` covers fallback order, rotation, timeouts and
  full-chain failure.

## AI providers (server-only)

`packages/ai` exposes one `generate()` used by the web server (`apps/web/lib/ai.ts`).
It tries Groq, then Gemini, then OpenRouter, then NVIDIA, and moves to the next one on
`429`, `5xx`, timeouts and network errors. Set the keys in `apps/web/.env.local` locally
and in the Vercel project settings in production:

| Variable | Where to get it |
| --- | --- |
| `GROQ_API_KEYS` | console.groq.com → API Keys |
| `GEMINI_API_KEYS` | aistudio.google.com → Get API key |
| `OPENROUTER_API_KEYS` | openrouter.ai → Settings → Keys |
| `NVIDIA_API_KEYS` | build.nvidia.com → Get API Key |

- Several keys per provider, comma-separated, rotate; a key that failed sits out for a
  cooldown (60 s after a `429`) before being reused.
- `<PROVIDER>_MODEL` overrides a default model when a provider retires it.
- Logs are one JSON line per attempt (`ai.attempt`: provider, attempt, latency, reason),
  never the prompt, the answer or a key.
- `pnpm --filter @inclusion-kit/ai test` covers fallback order, rotation, timeouts and
  full-chain failure.

## Accessibility assistant (web)

The reading comfort panel (header) has an "Ask the assistant" field. It posts the request
text and the UI locale, nothing else, to `POST /api/assistant` (`apps/web/lib/assistant`).

- Tools: `set_language`, `increase_text_size`, `read_page_aloud`, `stop_reading`,
  `simplify_text`, `answer_faq`. Each tool has one Zod schema that is both sent to the model
  and applied before dispatch. Unknown tools and invalid arguments are rejected and listed
  in `rejected`.
- FAQ answers come from `content/site.*.ts` in the user's language, not from the model.
- When no provider answers, or the browser is offline, a deterministic parser
  (`@inclusion-kit/ai/commands`) still handles language, text size and read/stop commands
  in French, Malagasy and English.
- Limited to 20 requests per minute and client, kept in memory per server instance.
  Guests are allowed; session checks plug in at the route.

## Mobile app (Expo)

The app calls the web API through the same typed client as the web
(`createApiClient` in `@olympe/contracts`): responses are validated with Zod, and failures
come back as `offline`, `timeout`, `rate_limited`, `server`, `bad_request` or
`invalid_response`, each shown as a plain message with a retry.

- **API URL.** `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` (see `.env.example`), e.g. the
  Vercel URL. It is inlined in the bundle, so it must never hold a secret: AI and voice
  keys stay on the web server. Left empty in development, the app calls port 3000 of the
  computer running Metro.
- **Network.** `expo-network` reports connectivity. Mobile data or an answer slower than
  2 s counts as a weak connection.
- **Lite mode** (home screen: Auto, On, Off; stored in AsyncStorage). It hides heavy
  images, skips the start-up telemetry send and reuses cached FAQ answers instead of
  refetching. The home screen shows the session's request count.
- **Telemetry.** Product events only (no free text, no identifiers) wait in AsyncStorage,
  capped at 200, and are sent in batches of 50 to `POST /api/telemetry` when the app
  starts online or the connection returns.

### Test on a device

1. Run the web API: `pnpm --filter web dev` (port 3000).
2. **Expo Go**: `pnpm --filter mobile start`, then scan the QR code with Expo Go on a
   phone on the same Wi-Fi. The app reaches the API through the computer's LAN address.
3. **Development build** (native modules, closer to the APK):
   `npx eas-cli@latest build --profile development --platform android`, install the
   APK, then `pnpm --filter mobile start --dev-client`.
4. Check offline handling with airplane mode: the home screen shows "Vous êtes hors
   ligne" with the cached answers. Turn the network back on: the FAQ reloads and queued
   telemetry is sent once.

`pnpm --filter mobile test` covers the telemetry queue; `typecheck` and `lint` run in CI.

## Accessible prompts (`@inclusion-kit/ai`)

Every model call is assembled by `buildAccessiblePromptContext` (`packages/ai/src/prompts`),
for the web route and the mobile app alike:

```ts
const context = buildAccessiblePromptContext({
  mode: "translate",            // "companion" | "simplify" | "translate" | "describe"
  content: pageText,            // untrusted: page text, a paste, OCR output
  translation: { from: "fr", to: "mg" },
  profile,                      // raw preferences; only known fields are read
});
await ai.generate({ messages: context.messages, tools: context.tools, maxTokens: context.maxTokens });
```

- **Privacy.** The profile (`vision`, `hearing`, `motor`, `cognitive`, `preferredLocale`,
  `simplificationLevel`) is read field by field from an allowlist and turned into neutral
  directives such as "Use plain language and short sentences". Names, contact details,
  diagnoses and free-form notes are never read, so they cannot reach a prompt.
- **Injection resistance.** The system message only holds text from this repository. Page
  text goes to the user message inside `<untrusted_content>` tags that the text cannot forge.
  Tools are only offered in companion mode when there is no untrusted content. Callers should
  replace any answer for which `revealsSystemPrompt(answer)` is true.
- **Length.** The simplification level sets sentence and token limits. Untrusted content is
  cut to `contentTokenBudget` (1500 estimated tokens by default) at a sentence end, and the
  model is told when it was shortened.
- **Add a mode.** Add it to `ASSIST_MODES` and `MODE_TEMPLATES` in `system-prompts.ts`, give it
  a task line in `build-context.ts`, add tests, and bump `PROMPT_VERSION`.
- **Update the event FAQ on the day.** Edit `EVENT_FAQ` in `event-faq.ts`: short English
  facts, no personal data. Then run `pnpm --filter @inclusion-kit/ai exec vitest run -u` to refresh
  the prompt snapshot, review the diff, and bump `PROMPT_VERSION`.

## CI/CD Pipeline

The GitHub Actions CI workflow runs on pull requests and pushes to `main`. It executes, in order:

- `pnpm turbo lint`
- `pnpm turbo typecheck`
- `pnpm turbo test`
- `pnpm turbo build`

Pull requests do not require repository secrets for the standard validation workflow; placeholder environment variables are provided in CI to allow builds to complete.

## Docker Fallback (Local)

You can build and run the web application locally with Docker when you prefer a containerized workflow.

### Build the web image

```bash
docker build -f apps/web/Dockerfile -t inclusion-web .
```

### Run the web container

```bash
docker run --rm -p 3000:3000 --env-file apps/web/.env inclusion-web
```

If you do not have an `apps/web/.env` file, create one from `apps/web/.env.example` (if present) or pass the required environment variables directly with `-e`.

### Use Docker Compose (fallback)

```bash
docker compose up --build
```

This starts the services defined in `compose.yaml` for local development and validation.
