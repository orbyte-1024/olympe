# Contributing

## Language

All code, identifiers, comments, branch names, commit messages, issue titles, and
pull request titles must be written in **English**. Issue descriptions and pull
request descriptions may be bilingual when it helps review clarity.

Do not mention the team name in public files, documentation, commit messages, or
the user interface. Use the product name and feature names instead.

## Branch naming

Every issue must be resolved in its own dedicated branch created from `main`.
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

## Commit messages & atomic commits

Commits follow [Conventional Commits 1.0.0](https://conventionalcommits.org) and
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

- **Multiple atomic commits per issue**: Break down every issue into several small, logical, and self-contained conventional commits. Do not push a single massive commit for an entire feature.
- **Final commit footer required**: The last atomic commit of each branch must include a footer line after a blank line: `Closes #<issue-number>` (example: `Closes #8`).
- **Imperative mood**: Use `add`, not `added` or `adds`.
- **Subject length**: Keep the subject line under 72 characters.
- **Context**: Explain the *why* in the commit body when the change is not obvious.
- **Single responsibility**: Never mix unrelated changes in one commit.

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

## Workflow & Quality Gate

1. Pick an issue and assign yourself.
2. Create a dedicated branch from `main` using the naming convention above.
3. Implement the solution through **multiple small, atomic conventional commits** in English.
4. **Local testing**: Thoroughly test your changes locally (unit/integration tests, manual UI/device verification, lint, typecheck, and build).
5. Open a pull request linking the issue (`Closes #<number>`), including a clear summary and test evidence.
6. **Strict merge policy**: Nothing may be merged into `main` unless the code is completely clean, bug-free, fully functional, reviewed, and all CI checks pass.

