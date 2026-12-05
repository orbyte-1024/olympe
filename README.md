# Inclusion Kit

[![CI](https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml/badge.svg)](https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml)

Inclusion Kit is a monorepo containing the web app, mobile app, and supporting packages.

## Languages and reading comfort (web)

- The interface speaks French, Malagasy and English. The locale comes from the
  `NEXT_LOCALE` cookie set by the header language select, then the browser's
  `Accept-Language`, then French (`apps/web/i18n/request.ts`, `apps/web/lib/locale.ts`).
- Landing texts live in `apps/web/content/site.{fr,en,mg}.ts`, next to the hero texts in
  `hero.*.ts`. `en` and `mg` are typed against `fr`: a missing key fails `pnpm typecheck`.
  Malagasy texts must be proofread by a native speaker before release.
- The reading comfort panel (header) sets text size, high contrast, reduced motion
  and a dyslexia-friendly font. Its colour-blind palette choice is stored but not yet
  styled on the landing. Choices stay in `localStorage`
  and are applied before first paint by an inline script (`lib/preferences-script.ts`).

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
