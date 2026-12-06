# Extension subtitle corrections

## Intent and goals

Prevent valid speech from disappearing when provider segments cannot produce cues, release captured audio resources on every session shutdown, and retain valid captions outside a replaced chunk's range.

## Non-goals and constraints

Keep the existing extension APIs and proportional timing fallback. Do not truncate cues crossing replacement boundaries, alter web/mobile behavior, or disturb the 17 pre-existing modified files. Add focused regression tests and keep all correction commits limited to these fixes.

## Approaches

- **Targeted fixes (chosen):** use segment cues only when nonempty; stop the recorder before stopping and clearing captured stream tracks; preserve old cues wholly outside the replaced range and sort the merged chunks. This fits the existing chunk model and minimizes risk.
- **Rewrite the caption timeline:** represent all cues as independently merged records. This could support more complex overlap policies but expands the change unnecessarily.
- **Skip overlap merging:** limits scope to the P1 fixes, but leaves the reported caption loss unaddressed despite a safe policy for wholly out-of-range cues.

## Behavior

If segment conversion yields no cues, use `splitCaptions()` once; otherwise use segment cues without a proportional duplicate. On replacement, split overlapping old chunk ranges into non-overlapping left/right remnants, retain only cues wholly outside the replacement range, append the new cues, and order chunks chronologically. Cues crossing either boundary are discarded rather than clipped or split. Session stop remains idempotent and stops the recorder before all captured tracks, then clears the stream reference.

## Verification

Add focused tests for empty, invalid, and mixed segment arrays; simple, partial, and boundary-crossing overlaps; and captured-track release across normal, error, and explicit-stop paths. Run extension tests, typecheck/lint, and Chrome/Firefox builds.
