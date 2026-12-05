# Contributing

## Language

All code, identifiers, comments, branch names, commit messages, issue titles, and
pull request titles must be written in **English**. Issue descriptions and pull
request descriptions may be bilingual when it helps review clarity.

Do not mention the team name in public files, documentation, commit messages, or
the user interface. Use the product name and feature names instead.

## Branch naming

Every branch follows this format:

```
<type>/<scope>-<short-description>
```

Allowed types: `feat`, `fix`, `chore`, `ci`, `docs`.

- Use lowercase kebab-case for the scope and description.
- Keep the description short and specific.
- One branch per issue. Reference the issue number in the pull request.

Examples:

```
feat/atlas-sign-lessons
feat/web-reading-comfort
fix/ai-key-rotation
chore/ci-github-actions
ci/github-actions-docker
docs/contributing-guide
```

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and
must be written in English.

```
<type>(optional scope): <description>
```

Allowed types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`.

Examples:

```
feat(web): add reading comfort panel
feat(atlas): add multiple-choice lesson player
fix(ai): rotate keys after a 429 response
chore(deps): upgrade expo to sdk 58
docs: document branch conventions
refactor(api): extract zod contracts
test(auth): cover guest account conversion
ci: run lint and typecheck on pull requests
```

Rules:

- Use the imperative mood: `add`, not `added` or `adds`.
- Keep the subject under 72 characters.
- Explain the why in the commit body when the change is not obvious.
- Do not mix unrelated changes in one commit.

## Team roles

| Label | Owner | Responsibilities |
| --- | --- | --- |
| `role:fatratra` | fatratra | Mobile, Vercel deployment, AI core |
| `role:itokiana` | itokiana | AI, voice and accessibility, Ops/CI |
| `role:steevy` | steevy | Backend, security, auth, database |
| `role:julien` | julien | Atlas sign language learning module |

Domain labels:

| Label | Domain |
| --- | --- |
| `area:web` | Next.js web app, 3D landing, browser extension |
| `area:mobile` | Expo / React Native app |
| `area:ai-voice` | AI providers, voice, dictation, prompts |
| `area:atlas` | Atlas sign language curriculum and player |
| `area:backend-sec` | API, database, auth, security, privacy |
| `area:ops-ci` | CI/CD, Docker, deployment, PWA, releases |

## Workflow

1. Pick an issue and assign yourself.
2. Create a branch from `main` using the naming convention above.
3. Commit in small, conventional steps.
4. Open a pull request with the issue link, a short summary, and test evidence.
5. Merge only after review and a green CI run.
