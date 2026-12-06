# Atlas progress synchronization contract

## Status and ownership

Atlas progress is currently stored in the web app's persisted Zustand store at
`apps/web/lib/atlas-progress.ts`, under the `atlas:progress` key. The sync
contracts and client in `packages/contracts` and `packages/atlas` describe the
client/backend boundary; they do not implement an API route or database schema.

The endpoint paths, authentication behavior, event validation, and table design
below are proposals. Validate them with the backend owner before implementing
the server side. No web or mobile interface is wired to this client yet.

## Endpoints

All paths below are relative to the API origin and require the authenticated
learner identity to come from the existing server authentication mechanism.
Never accept a learner ID from the request body as the authorization boundary.

### Read the canonical progress snapshot

`GET /api/atlas/progress`

An optional `sinceVersion` query parameter may be sent as a non-negative
integer. The current client requests the full snapshot and does not send this
parameter.

`200 OK` body: `atlasProgressReadResponseSchema`

```json
{
  "progress": {
    "xp": 45,
    "level": 1,
    "streak": {
      "current": 1,
      "longest": 1,
      "lastCompletedDate": "2026-12-05"
    },
    "completedLessonIds": ["lesson-greetings-1"],
    "mastery": { "sign-hello": 0.75 },
    "reviewQueue": []
  },
  "serverVersion": 12,
  "updatedAt": "2026-12-05T12:00:00.000Z"
}
```

`serverVersion` is a monotonically increasing version for this learner's
snapshot. `updatedAt` and event timestamps are ISO UTC date-times.

### Submit a batch of offline events

`POST /api/atlas/progress/sync`

`Content-Type: application/json`

Request body: `atlasProgressSyncBatchSchema`

```json
{
  "baseVersion": 12,
  "events": [
    {
      "eventId": "c902ce6e-a02c-44da-a74a-35d610625e80",
      "occurredAt": "2026-12-05T12:00:00.000Z",
      "type": "lesson_completed",
      "lessonId": "lesson-greetings-1",
      "completedAt": "2026-12-05"
    },
    {
      "eventId": "d9fd7860-8ff3-4521-a930-675cd8f7e265",
      "occurredAt": "2026-12-05T12:00:01.000Z",
      "type": "exercise_answered",
      "lessonId": "lesson-greetings-1",
      "exerciseId": "exercise-hello-1",
      "answerId": "choice-hello",
      "correct": true
    },
    {
      "eventId": "d1722625-fb09-4afe-b95f-759d3ddb17d4",
      "occurredAt": "2026-12-05T12:00:02.000Z",
      "type": "xp_earned",
      "lessonId": "lesson-greetings-1",
      "amount": 45
    }
  ]
}
```

A batch contains 1–100 events and has a `baseVersion` from the last read.
`eventId` is a UUID idempotency key scoped to the authenticated learner. A
replay with an already processed `eventId` must return it as acknowledged
without applying its effects a second time. Reject duplicate IDs in a single
batch. The three event variants are:

| `type` | Required event-specific fields |
| --- | --- |
| `lesson_completed` | `lessonId`, `completedAt` (ISO day) |
| `exercise_answered` | `lessonId`, `exerciseId`, `answerId`, `correct` |
| `xp_earned` | `lessonId`, `amount` (non-negative integer) |

`200 OK` body: `atlasProgressSyncResponseSchema`

```json
{
  "acknowledgedEventIds": ["c902ce6e-a02c-44da-a74a-35d610625e80"],
  "rejectedEvents": [
    {
      "eventId": "d9fd7860-8ff3-4521-a930-675cd8f7e265",
      "code": "stale_reference"
    }
  ],
  "progress": {
    "xp": 45,
    "level": 1,
    "streak": {
      "current": 1,
      "longest": 1,
      "lastCompletedDate": "2026-12-05"
    },
    "completedLessonIds": ["lesson-greetings-1"],
    "mastery": { "sign-hello": 0.75 },
    "reviewQueue": []
  },
  "serverVersion": 13,
  "syncedAt": "2026-12-05T12:01:00.000Z"
}
```

Acknowledged and rejected IDs must be unique and disjoint. A rejected event
remains in the local queue for inspection or explicit retry. The server should
validate lesson/exercise references and recompute or validate client-reported
correctness and XP before updating the canonical snapshot.

If `baseVersion` is stale, merge against the current server snapshot and return
the canonical result in the same response. Do not make the client add XP to a
snapshot total: retries and concurrent devices must not double-count it.

### Error responses

Error body: `atlasProgressSyncErrorSchema`

| HTTP status | `error` | Client behavior |
| --- | --- | --- |
| `400` | `invalid_request` | Do not retry; correct the request. |
| `401` or `403` | `unauthorized` | Do not retry until authentication is restored. |
| `429` | `rate_limited` | Retry with exponential backoff; honor `Retry-After` or `retryAfterSeconds`. |
| `5xx` | `server_error` | Retry with exponential backoff. |

Network failures and request timeouts are retried by the client with
exponential backoff. A failed or interrupted request does not clear queued
events. A successful response removes only acknowledged events; rejected
events are retained in a non-pending state.

## Conflict merge policy

`mergeAtlasProgress(local, remote)` applies these client-side rules:

- XP and level never decrease; XP uses the maximum total, and level is at least
  the level implied by that XP.
- Completed lesson IDs are unioned and sorted for deterministic output.
- Streak current state comes from the snapshot with the latest completion day;
  for the same day, the larger current value wins. Longest streak is the
  maximum of both snapshots and the merged current value.
- Mastery is the maximum value per sign.
- Review entries are deduplicated by sign. Keep the earliest due entry so a
  conflict cannot defer a review; ties choose the lower reps, interval, then
  ease. The result is sorted by due day and sign ID.

The server must use compatible semantics for its authoritative state, or
return a canonical snapshot that the client can merge without losing local
progress. Validate this policy with the backend owner before server rollout.

## Local queue and client behavior

`createAtlasProgressQueue` takes an async key-value adapter (`getItem` and
`setItem`) and stores its serialized queue under `atlas:progress:sync-queue` by
default. Enqueue persists the event before it returns. Pending events retain
their UUID across retries and restarts; only acknowledged events are removed.
Corrupt queue data is preserved under a `:corrupt` backup key, and the queue
continues from an empty snapshot. Storage failures are surfaced.

`createAtlasProgressSyncClient` requires an injected `fetch`, a queue, a
connectivity adapter (`isOnline` and `subscribe`), and an `applyProgress`
callback. It reads the current server snapshot before posting pending events,
uses that snapshot's version as `baseVersion`, merges returned progress, and
retries transient errors. Calling `start(onError)` attempts a startup sync and
flushes again when connectivity returns. `enqueue(event)` persists first and
then attempts a sync if the connectivity adapter reports online.
Sync failures are reported through the `start(onError)` callback; they do not
reject an enqueue after its event has been persisted.

## Suggested storage model for review

This is a proposal only; do not change the Drizzle schema as part of this
client-contract work.

- `atlas_user_progress`: `user_id` primary/foreign key, `version` bigint,
  `snapshot` JSONB validated against `userAtlasProgressSchema`, and
  `updated_at` timestamp.
- `atlas_progress_events`: `user_id`, `event_id` UUID, `event_type`,
  `occurred_at`, `payload` JSONB, processing result/code, and `received_at`.
- Unique constraint on `(user_id, event_id)` provides server-side idempotency.
- Index by `(user_id, occurred_at)` for audit and retention queries.
- Apply event insertion, idempotency check, canonical progress update, version
  increment, and acknowledgments in one database transaction.
- Define retention, privacy, and recovery policy with the backend owner before
  persisting raw event payloads.

## Web and mobile integration work

Each app will need to:

1. Provide a persistent async key-value adapter and a platform UUID generator.
2. Provide `fetch` with the app's authenticated request behavior and a
   connectivity adapter that notifies the client when it comes online.
3. Call `start` after the local progress store is hydrated and enqueue the
   lesson, answer, and XP events alongside existing local updates.
4. Apply returned snapshots atomically with `mergeAtlasProgress` so a sync
   cannot overwrite progress written while a request was in flight.
5. Surface authentication and permanently rejected-event states without
   deleting their queued records.
6. Stop the connectivity subscription when the owning app service is disposed.

No interface or app wiring is included in this contract task.
