# Olympe developer guide

Setup, environment variables, API, AI providers, voice, mobile, extension and deployment.
The project overview, in French, is in the [README](../README.md).

## Brand

The logo, its colours and every icon size are in [`content/logos/`](../content/logos/README.md).

## Database (local development)

Postgres runs in Docker on port 5433 so it never collides with a local instance:

```bash
docker compose up -d db      # start
docker compose stop db       # stop
```

Set `DATABASE_URL` in `apps/web/.env.local`, then apply the schema:

```bash
pnpm --filter web db:migrate
pnpm --filter web db:seed       # demo learner, no real personal data
pnpm --filter web db:health     # connection check
```

Docker connection string:

```
postgresql://olympe:olympe@localhost:5433/olympe
```

### Neon (remote)

The shared database is the Neon project `olympe` (AWS us-east-1, next to the Vercel
functions in `iad1`). It has two branches:

- `main`: production, used by Vercel.
- `dev`: local development and tests. It never holds production data.

Each branch has two URLs, both on the Neon dashboard (Connect):

| Variable | URL | Used by |
| --- | --- | --- |
| `DATABASE_URL` | pooled (host contains `-pooler`) | the app, tests, seed, health |
| `DATABASE_URL_UNPOOLED` | direct | `db:migrate` (the pooler drops session state) |

With a `*.neon.tech` URL the app talks to Neon over WebSocket on port 443
(`@neondatabase/serverless`). That way it also works on networks that block Postgres's port
5432, which is the case on some Malagasy connections. Any other URL (Docker, CI) uses `pg`
over TCP. `db:migrate` runs the SQL files in `apps/web/drizzle/` through the same drivers.

The schema lives in `apps/web/db/schema.ts`. After editing it, run
`pnpm --filter web db:generate`, then `db:migrate` on `dev`. Apply to production by running
`db:migrate` with the `main` URLs before deploying the code that needs the new schema.

## Web authentication

The web app uses Better Auth for email/password, email one-time codes, Google OAuth,
passkeys and anonymous guest sessions. Set these server-only variables in
`apps/web/.env.local` (never commit their real values):

| Variable | Purpose |
| --- | --- |
| `BETTER_AUTH_SECRET` | Session and token signing secret; generate locally with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Canonical web origin, e.g. `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google OAuth credentials. |
| `RESEND_API_KEY` / `EMAIL_FROM` | Resend API key and verified sender for email OTP. |

For Google OAuth, register `http://localhost:3000/api/auth/callback/google` as an
authorized redirect URI in Google Cloud Console. For passkeys, the RP ID is derived
from the hostname in `BETTER_AUTH_URL`; use the same host users will visit. Without a
Resend key, OTPs are printed to the server console only in development; production
refuses to silently drop them. Apply the auth tables with `pnpm --filter web db:migrate`.

Guest-to-account linking moves existing `accessibility_profiles` and `atlas_progress`
rows when present. Reading preferences stay in browser storage, and new Atlas activity
is still local-only; server persistence for those stores is not implemented yet.

Reset the local database (destroys all local data, then replays migrations):

```bash
docker compose down -v && docker compose up -d db && pnpm --filter web db:migrate
```

## Web API

Every route lives under `apps/web/app/api` and validates its input with the Zod schemas of
`@olympe/contracts`. Web and mobile call it through the same typed client,
`createApiClient()`.

| Route | Auth | Purpose |
| --- | --- | --- |
| `POST /api/assistant` | guest | Hermès: reply and interface actions |
| `POST /api/compose` | guest | Sentence builder: key words in, one sentence out |
| `GET /api/faq?locale=` | guest | Event FAQ in fr, mg or en |
| `POST /api/telemetry` | guest | Anonymous product events |
| `POST /api/stt` | guest | Voice dictation (multipart audio) |
| `POST /api/tts` | guest | Welcome voice |
| `GET /api/me` | session | Signed-in user and saved reading settings |
| `PUT /api/me/preferences` | session | Save reading settings (display settings only, no health data) |
| `/api/auth/*` | | Better Auth (sign-in, sign-up, sessions, account deletion) |

- **Errors.** Every error is `{ "error": "<code>", "issues"?: [{ "path", "code" }] }`. A 400 lists
  the invalid fields; nothing echoes user input, internal messages or stacks. Without a session,
  the response is 401 `unauthorized`, before any user data is read. When limited, the response
  is 429 `rate_limited` with `Retry-After`.
- **Tracing.** Each response carries `X-Request-Id` (Vercel's id in production), and the server
  logs one JSON line per request (`api.request`: method, path, status, duration), with no bodies,
  headers or identities.
- **Versioning.** Contracts change only in a backward-compatible way (new optional fields, new
  routes) while web and mobile ship from this repository. Removing or renaming a field means a
  new route (`/api/v2/...`), kept next to the old one until the mobile release that stopped using
  it has replaced the previous one. A schema change breaks typecheck at every call site.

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

## Accessibility assistant (web)

Named **Hermès** in the product; see "The AI Family of Olympe" in `ABOUT.md` for every AI name.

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

## Voice dictation (speech-to-text)

Users who cannot type can fill the main text fields by voice: the assistant field and the
profile notes in the reading comfort panel, and the FAQ search on web and mobile. The flow
is the same everywhere: **Record → Stop → edit the transcript → Insert**, with **Undo** of
the last insertion while the field still holds it. The field always stays usable with the
keyboard.

**Web (server Whisper).** `VoiceDictation` (`apps/web/components/voice`) records with
`MediaRecorder` (webm/ogg Opus, mp4 on Safari) and posts the audio and the active locale
(`fr`, `mg`, `en`) as a language hint to `POST /api/stt`. The route transcribes with Groq
`whisper-large-v3-turbo` (`GROQ_STT_MODEL` overrides it, e.g. `whisper-large-v3`) and reuses
`GROQ_API_KEYS` rotation from `@inclusion-kit/ai`: a key that answers `429` or `5xx` sits out
and the next key retries. Keys never leave the server. Denied microphone access shows how to
allow it in the browser.

**Mobile (offline `whisper.rn`).** The app records a 16 kHz mono WAV with `expo-audio`.
When the native module and the model are present, it transcribes on the device with
`whisper.rn`, with no network needed. Otherwise, when online, it falls back to `/api/stt`.

- The model (`ggml-base-q5_1.bin`, about 57 MB) is downloaded on request from the home
  screen ("Dictée hors ligne", Wi-Fi advised) into the app's document directory. A partial
  download never replaces it.
- Expo Go has no `whisper.rn` native code. There, dictation uses the server only, and
  needs a development build (`eas build --profile development`) to run offline.
- Malagasy is weaker on the small offline model. The server model handles it better.

**Limits and provider retention.**

| Limit | Value | Where |
| --- | --- | --- |
| Recording duration | 60 s, then recording stops by itself | `STT_MAX_SECONDS` in `@olympe/contracts` |
| Upload size | 5 MB, else `413` (checked on `Content-Length` and on the file) | `STT_MAX_BYTES` |
| Audio types | webm, ogg, mp4/m4a/aac, wav, mpeg, else `415` | `STT_AUDIO_TYPES` |
| Rate | 20 dictations per minute and client | `/api/stt` |

- Olympe keeps the upload in server memory only and does not store or log the audio or
  transcript. Groq performs transcription and may temporarily retain inputs and outputs
  for up to 30 days, depending on its policy and the organization's applicable settings.
  Zero Data Retention may be available subject to eligibility and organization
  configuration; Olympe does not assume it is enabled and cannot guarantee provider-side
  deletion.
- On mobile, the WAV recording is deleted in a `finally` block after every transcription,
  whether it succeeded or failed. It is also deleted when the screen closes mid-recording.
- The browser releases the microphone and drops the recorded chunks as soon as a
  recording stops or the component unmounts.

## Mobile app (Expo)

The app calls the web API through the same typed client as the web
(`createApiClient` in `@olympe/contracts`): responses are validated with Zod, and failures
come back as `offline`, `timeout`, `rate_limited`, `server`, `bad_request` or
`invalid_response`, each shown as a plain message with a retry.

- **API URL.** `EXPO_PUBLIC_API_URL` in `apps/mobile/.env` (see `.env.example`), e.g. the
  Vercel URL. It is inlined in the bundle, so it must never hold a secret: AI and voice
  keys stay on the web server. Left empty in development, the app calls port 3000 of the
  computer running Metro.
- **Accounts.** The sign-in screen uses the web server's Better Auth through
  `@better-auth/expo`: email and password, a 6-digit email code, Google (in the system
  browser; it needs the same Google keys as the web) or a guest session. Passkeys stay
  web-only. The session cookie is kept in the device keychain (`expo-secure-store`) and
  sent with every API call, so `/api/me` and the per-session quotas know the account. The
  server trusts the app's scheme `olympe://`, plus `exp://` in development for Expo Go.
  Offline, "Continuer sans compte" opens the app without a session, and a saved session
  opens it directly.
- **Hermès and Hestia.** The home screen has an "Ask Hermès" field (typed or dictated). Online,
  it calls `POST /api/assistant`. Offline, or when the server cannot answer, Hestia answers on the
  phone with the shared parser `@inclusion-kit/ai/commands` (language, text size, read aloud,
  stop, in fr, mg and en). Actions change the reading settings shared with Atlas
  (`setAtlasAccessibility`) and read aloud with `expo-speech`; the home reading text follows the
  chosen size and font.
- **Local model (optional).** The "Modèle local (hors ligne)" card downloads
  Qwen2.5 0.5B Instruct (GGUF, 4-bit, 469 MB, pinned commit, size checked) into app storage,
  over Wi-Fi only and after the user taps download; it pauses, resumes (also after a restart)
  and deletes. Offline, Hestia then runs it through `llama.rn` with a JSON grammar limited to the
  four commands; its output is validated with the API contract, and any failure, invalid
  output or empty answer falls back to the parser. The model is never bundled or committed
  (`*.gguf` is git-ignored). Supported: Android 7.0+ (API 24, the Expo minimum), 64-bit CPU
  (`arm64-v8a`), at least 3 GB of RAM, in a development or store build (not Expo Go). The APK
  ships only `arm64-v8a`, so 32-bit ARM and x86 devices cannot install it. Other phones see why and keep the parser. Logic and fallbacks are covered by
  `src/lib/local-llm-core.test.ts`.
- **Live captions.** `src/app/captions.tsx` keeps the microphone open and rotates the WAV file
  every 6 s (`CAPTION_SLICE_MS`). Each slice goes through the same path as dictation (local
  Whisper when the model is downloaded, else `POST /api/stt`), in order, then is deleted.
  `cleanCaption` drops silence and the lines Whisper invents on it. The screen stays awake while
  listening. "Écrire pour parler" reads a typed sentence aloud with `expo-speech`, offline.
- **Sentence builder** (`src/app/sentence.tsx`, opened from the home screen). The user types or
  dictates a few key words ("vouloir acheter yaourt"), presses Enter, and `POST /api/compose`
  returns one sentence ("Je voudrais acheter un yaourt."). The user can fix it by hand, then
  "Confirm and read" speaks the confirmed text with `expo-speech`, on the phone. Offline, the AI
  step is skipped but the user can still write the sentence and have it read. Texts are in fr,
  en and mg (`src/content/sentence-builder.ts`) and follow the reading-settings language.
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
5. Local model, on a physical 64-bit phone with 3 GB+ of RAM: download the model on Wi-Fi
   (pause and resume once), switch to airplane mode, then ask Hermès "mets le texte plus grand",
   "parle en anglais" and "lis la page". Delete the model and check the storage is freed and the
   same commands still work through the parser.

`pnpm --filter mobile test` covers the telemetry queue and the dictation lifecycle; `typecheck` and `lint` run in CI.

## Browser extension

`apps/extension` ("Sous-titrage Olympe") is a Manifest V3 extension built with WXT. It
adds automatic subtitles to the videos of any website. The popup also keeps three display
settings for the page: text size (normal, large, extra large), contrast (standard, high
contrast, soft sepia) and a readable font. The popup is available in French, Malagasy and
English and works fully from the keyboard.

### Build and load it

1. `pnpm install`, then `pnpm --filter extension build`. To make subtitles call a
   deployed app by default, set `WXT_WEBAPP_URL` (e.g. the Vercel URL) before building.
   Without it, the default is `http://localhost:3000`, and users can change it under
   **Settings** in the popup.
2. In Chrome, Edge or Brave, open `chrome://extensions` (`edge://extensions`,
   `brave://extensions`), turn on **Developer mode**, click **Load unpacked** and choose
   `apps/extension/.output/chrome-mv3`.
3. Run the web app (`pnpm --filter web dev`), open a page with a video, click the Olympe
   icon and choose **Start subtitles**.

For live reload while developing, run `pnpm --filter extension dev`. For the stores,
`pnpm --filter extension zip` (or `zip:firefox`) writes the archive to
`apps/extension/.output/`.

### Permissions and privacy

| Permission | Why |
| --- | --- |
| `activeTab`, `scripting` | Apply settings and run subtitles on the tab where you open the popup, and only that tab. |
| `storage` | Keep your settings, language and app address on this device (`storage.local`). |
| Optional: the Olympe app origin | Asked the first time you click **Start subtitles**, so the extension can call `/api/stt`. |
| Optional: all websites | Asked only if you turn on **Apply on every website automatically**. Settings then come back after a reload and in new tabs without opening the popup. Turning the option off removes the permission. |

- The extension holds no API key: transcription goes through the Olympe web API, which
  keeps the provider keys on the server.
- Page text never leaves the browser.
- Subtitles send the chosen video's sound, and nothing else, to `/api/stt`, only while they
  are on and the video plays. Chunks stay in memory and are dropped once transcribed.
  Olympe does not store or log them; Groq may temporarily retain inputs and outputs for up
  to 30 days under its policy and the organization's settings. Zero Data Retention may be
  available when eligible and configured, but is not presumed active and provider-side
  deletion is not guaranteed.
- Browser pages such as `chrome://` pages and the web store do not accept extensions. The
  popup says so and keeps the settings for other sites.

### Automatic subtitles

Open a page with a video, open the popup and choose **Start subtitles** (pick the video
first when the page has several). Subtitles appear on the video and keep running once the
popup is closed. **Subtitle appearance** sets the text size, text and background colours,
background opacity, position and alignment, with a live preview; settings are saved on
the device and apply to the video straight away.

How it works:

1. The content script captures the chosen video's own sound with
   `HTMLMediaElement.captureStream()`. No microphone or tab capture is involved.
2. While the video plays, `MediaRecorder` records 4 second Opus chunks; a pause, a seek or
   the end of the video closes the current chunk early. Silent chunks are skipped, because
   Whisper tends to invent text for silence.
3. The background worker sends each chunk to `/api/stt` (Whisper). The language comes from
   **Language spoken in the video** in the popup (French, Malagasy or English); left on
   **Detect automatically**, Whisper guesses it per chunk, which often fails on short
   Malagasy chunks. Content scripts follow the page's CORS rules, so they cannot call the
   API themselves.
4. Groq segment timestamps are converted from chunk-relative to absolute media time; when
   segments are unavailable, the text is cut into cues of one sentence or two lines and
   timed proportionally. Live, each chunk shows a few seconds after the speech (chunk length plus
   transcription time). After a seek back, cues show exactly in sync and the moment is not
   sent again. The overlay sits in a shadow root above the video and never takes clicks.
   When a player puts its container in fullscreen, the overlay moves into it.

Limits:

- **Chrome, Edge and Brave only.** Firefox only offers `mozCaptureStream()`, which mutes
  the page while it records; there, **Start subtitles** answers that the browser is not
  supported.
- A bare `<video>` put in fullscreen with the browser's own controls hides the overlay:
  nothing can be drawn over that element. Players that make their container fullscreen
  (most video sites) are not affected.
- **Videos from another site or with DRM** (most streaming services) refuse capture. The
  popup and the video say so. Capturing the whole tab with `tabCapture` and an offscreen
  document would lift the cross-origin limit, but not DRM.
- Videos inside iframes or shadow roots are not found.
- A word cut at a chunk boundary may be misheard. If Groq omits usable segment timestamps,
  cue timing falls back to an estimate based on text length.
- Each chunk is one `/api/stt` request: about 15 per minute of video, under the quota
  of 20 per minute that the route shares with web dictation.

`pnpm --filter extension test` covers the style engine,
video detection, the caption timeline,
the subtitle session (chunks, pauses, seeks, silence, errors), the transcription relay,
the overlay and the subtitle appearance settings.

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

## Deployment (Vercel), offline mode and Android download

### Vercel project

1. Import the repository in Vercel and set **Root Directory** to `apps/web`. Vercel detects
   Next.js and the pnpm workspace, installs from the repository root and runs `pnpm build`
   (`next build && serwist build`). Keep "Include files outside the root directory" on:
   the app imports `packages/*`.
2. Production deploys come from `main`; every pull request gets a preview deploy.
3. Set the environment variables in Settings → Environment Variables. Never commit them and
   never paste them in issues or chats.

| Variable | Scope | Notes |
| --- | --- | --- |
| `GROQ_API_KEYS`, `GEMINI_API_KEYS`, `OPENROUTER_API_KEYS`, `NVIDIA_API_KEYS` | Production, Preview | Server-only. At least one. Preview can use separate, low-quota keys. |
| `ELEVENLABS_API_KEYS`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID` | Production, Preview | Optional welcome voice. |
| `NEXT_PUBLIC_WEBAPP_URL` | Production | The production URL, e.g. `https://olympe.vercel.app`. Inlined at build time: redeploy after changing it. The QR code on `/download` uses it, so a code printed from a preview still opens production. |
| `APK_URL` | Production, Preview | Current APK file, https. See below. |

The web app sends security headers (HSTS, a base CSP, no framing, microphone for this
origin only) from `apps/web/next.config.ts`.

### Offline mode (PWA)

Serwist builds `public/sw.js` after `next build` (`apps/web/serwist.config.mjs`,
`apps/web/app/sw.ts`). It precaches the app shell, `/`, `/download` and an offline page,
with the deploy's commit as revision, so a new deploy replaces only what changed and
old caches are deleted. Pages load network-first with the last visited copy as backup;
images, audio and video are cached the first time they are used; an unvisited page opens
the translated `/~offline` page. The worker is off in `next dev`: test it with
`pnpm --filter web build && pnpm --filter web start`, then DevTools → Application.

### Android download and APK releases

`/download` shows a QR code and a button. Both point to `/apk` on this site, which
redirects (302, not cached) to `APK_URL`, or, when it is empty, to the APK attached to the
latest GitHub release (`https://github.com/orbyte-1024/olympe/releases/latest/download/olympe.apk`). **A printed QR code never changes**: to ship a
new APK, replace the file or change `APK_URL`, not the code.

Release steps:

1. Build the APK: `cd apps/mobile && npx eas-cli@latest build --platform android --profile preview`
   (the `preview` profile produces an installable `.apk`). Download it from the build page.
2. Publish a GitHub release (`vX.Y.Z`, marked as latest) with the file attached under the
   exact name `olympe.apk`: `gh release create vX.Y.Z olympe.apk --title "Olympe X.Y.Z"`.
   `/apk` follows `releases/latest`, so nothing else changes and no redeploy is needed.
3. Only to serve the APK from other storage: set `APK_URL` to its https URL in Vercel and
   redeploy.
4. Check from a phone: scan the QR code on `/download`; the download must start.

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
