# Inclusion Kit

[![CI](https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml/badge.svg)](https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml)

Inclusion Kit is a monorepo containing the web app, mobile app, and supporting packages.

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
