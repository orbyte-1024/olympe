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
