# Extension Subtitle Corrections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep valid subtitle text and release captured audio tracks reliably in the browser extension.

**Architecture:** Keep `createCaptionTrack()` and `createSubtitleSession()` APIs unchanged. Add safe fallback and non-overlapping chunk replacement within the caption timeline; release the captured stream from the session's idempotent stop path.

**Tech Stack:** TypeScript, Vitest, pnpm, WXT.

**Spec:** `docs/superpowers/specs/2026-12-06-extension-subtitle-corrections-design.md`

## Global Constraints

- Preserve all 17 pre-existing modified files and their changes.
- Keep changes confined to the browser extension and correction documentation.
- Do not truncate cues crossing replacement boundaries.
- Do not stage or commit unrelated work; do not push or change branches.

## Review Focus

- Segment conversion returns no usable cues: prove proportional fallback is used once.
- Partly usable segments: prove segment timing remains authoritative without duplicate fallback cues.
- Chunks with cues on both sides of replacement: prove outside cues remain and timeline order is stable.
- Cues crossing a replacement boundary: prove they are discarded intact, not clipped or split.
- Session stops after recorder start, including errors and repeated stop calls: prove recorder is stopped before every captured track and tracks stop only once.

---

### Task 1: Restore caption fallback

**Files:**
- Modify: `apps/extension/lib/captions.ts`
- Test: `apps/extension/lib/captions.test.ts`

**Interfaces:**
- Consumes: `cuesFromSegments(segments, start, end): Cue[]` and `splitCaptions(text, start, end): Cue[]`.
- Produces: unchanged `createCaptionTrack().add(text, start, end, lag, segments?)` behavior except fallback when segment conversion is empty.

- [ ] **Step 1: Add focused fallback tests** for an empty segment array, a nonempty wholly invalid array, and mixed valid/invalid segments. Assert only proportional cues for the first two, and only segment-derived cues for the mixed case.
- [ ] **Step 2: Run** `pnpm --filter extension exec vitest run lib/captions.test.ts` and confirm the empty-result fallback tests fail before the implementation.
- [ ] **Step 3: Update `add()`** to compute segment cues once and use them only when the resulting array is nonempty; otherwise call `splitCaptions()` once.
- [ ] **Step 4: Re-run** `pnpm --filter extension exec vitest run lib/captions.test.ts`; expect all caption tests to pass.
- [ ] **Step 5: Commit only the fallback implementation and tests** with `fix(extension): restore caption fallback for unusable segments`.

### Task 2: Preserve cues outside replaced chunk ranges

**Files:**
- Modify: `apps/extension/lib/captions.ts`
- Test: `apps/extension/lib/captions.test.ts`
- Update: `docs/superpowers/specs/2026-12-06-extension-subtitle-corrections-design.md`

**Interfaces:**
- Consumes: `Chunk` entries stored by `createCaptionTrack()`.
- Produces: unchanged public caption-track API; sorted chunks with cues wholly outside the new chunk's range retained.

- [ ] **Step 1: Add tests** for a fully covered replacement, partial replacement preserving cues on both sides, a chunk spanning both sides, and cues crossing either replacement boundary. Assert retained cues are not truncated, crossing cues disappear, newly added cues remain, and `textAt()` selects cues chronologically.
- [ ] **Step 2: Run** `pnpm --filter extension exec vitest run lib/captions.test.ts` and confirm partial-overlap preservation fails before the implementation.
- [ ] **Step 3: Update `add()`** to retain old cues only when their full interval is outside the replacement range, split overlapping chunk ranges into non-overlapping left/right remnants, append the new chunk, and sort by chunk start. Keep crossing cues intact only by discarding them.
- [ ] **Step 4: Re-run** `pnpm --filter extension exec vitest run lib/captions.test.ts`; expect all caption tests to pass.
- [ ] **Step 5: Commit only the overlap implementation, tests, and directly related behavior documentation** with `fix(extension): preserve captions outside replaced chunk ranges`.

### Task 3: Release captured audio tracks

**Files:**
- Modify: `apps/extension/lib/subtitles.ts`
- Test: `apps/extension/lib/subtitles.test.ts`

**Interfaces:**
- Consumes: captured `MediaStream`, active recorder, and existing `stop()`/`fail()` lifecycle.
- Produces: unchanged session API; idempotent stop that requests recorder stop before stopping every captured track and clears the captured stream reference.

- [ ] **Step 1: Extend the test stream** to provide all tracks and record `stop()` calls; add tests for normal stop ordering, repeated stop, and fatal-error teardown.
- [ ] **Step 2: Run** `pnpm --filter extension exec vitest run lib/subtitles.test.ts` and confirm track-release assertions fail before the implementation.
- [ ] **Step 3: Update `stop()`** to cut/discard the active recorder first, then stop every track from the captured stream and clear the reference. Keep the existing stopped guard as the idempotency boundary.
- [ ] **Step 4: Re-run** `pnpm --filter extension exec vitest run lib/subtitles.test.ts`; expect teardown assertions and all session tests to pass.
- [ ] **Step 5: Commit only stream-release implementation and tests** with `fix(extension): stop captured audio tracks on shutdown`.

### Task 4: Verify extension and isolate commits

**Files:**
- Verify: extension package only; no further product edits expected.
- Commit: correction design and implementation plan documentation.

- [ ] **Step 1: Run** `pnpm --filter extension test`, `pnpm --filter extension typecheck`, and `pnpm --filter extension lint`.
- [ ] **Step 2: Run** `pnpm --filter extension build` and `pnpm --filter extension build:firefox`.
- [ ] **Step 3: Review baseline and correction diffs separately; stage only this implementation-plan document, inspect `git diff --cached`, then commit it as `docs(extension): document subtitle correction plan`.
- [ ] **Step 4: Confirm** all baseline modifications remain in the worktree, only the correction and design-doc commits were created, and no unrelated files were staged or committed.
