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
