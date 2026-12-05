# Generated welcome audio

These files are produced by the root command:

```bash
pnpm voice:generate
```

It writes `welcome-fr.mp3`, `welcome-mg.mp3`, `welcome-en.mp3`, and `manifest.json`.
The manifest stores the public path, estimated duration, file size, SHA-256 hash, and
synchronized subtitle cues for each language.

Without ElevenLabs credentials, run `pnpm voice:generate --dry-run` to refresh the
manifest only. Missing audio files fall back to the browser `speechSynthesis` API at
runtime, so the page stays complete and the captions keep working.
