// Caption timeline: transcribed chunks are stored by media time, so seeking, pausing and playback speed keep them in place.

export type Cue = { start: number; end: number; text: string };
export type TimedSegment = { start: number; end: number; text: string };

// Two lines of about 42 characters, the usual broadcast subtitle limit.
export const MAX_CUE_CHARS = 84;

/** Splits a chunk's text into readable cues, one sentence or line pair each, timed in proportion to their length. */
export function splitCaptions(text: string, start: number, end: number): Cue[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || end <= start) return [];
  const pieces = clean.split(/(?<=[.!?…])\s+/).flatMap(wrap);
  const total = pieces.reduce((sum, piece) => sum + piece.length, 0);
  let at = start;
  return pieces.map((piece, index) => {
    const cueEnd = index === pieces.length - 1 ? end : at + ((end - start) * piece.length) / total;
    const cue = { start: at, end: cueEnd, text: piece };
    at = cueEnd;
    return cue;
  });
}

/** Converts provider-relative segments to safe media-time cues, clipping and de-overlapping malformed timing. */
export function cuesFromSegments(segments: readonly TimedSegment[], chunkStart: number, chunkEnd: number): Cue[] {
  const duration = chunkEnd - chunkStart;
  if (!Number.isFinite(chunkStart) || !Number.isFinite(chunkEnd) || duration <= 0) return [];
  const sorted = segments
    .filter((segment) => Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.end > segment.start && segment.text.trim())
    .map((segment) => ({ ...segment, start: Math.max(0, segment.start), end: Math.min(duration, segment.end) }))
    .filter((segment) => segment.start < segment.end)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const cues: Cue[] = [];
  let previousEnd = 0;
  for (const segment of sorted) {
    const start = Math.max(segment.start, previousEnd);
    if (start >= segment.end) continue;
    cues.push(...splitCaptions(segment.text, chunkStart + start, chunkStart + segment.end));
    previousEnd = segment.end;
  }
  return cues;
}

/** Breaks a long sentence at a comma past the middle, else at the last space that fits. */
function wrap(sentence: string): string[] {
  const out: string[] = [];
  let rest = sentence;
  while (rest.length > MAX_CUE_CHARS) {
    const head = rest.slice(0, MAX_CUE_CHARS + 1);
    const comma = head.lastIndexOf(", ");
    const space = head.lastIndexOf(" ");
    const cut = comma > MAX_CUE_CHARS / 2 ? comma + 1 : space > 0 ? space : MAX_CUE_CHARS;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

type Chunk = { start: number; end: number; cues: Cue[]; lag: number | null };

/**
 * Text arrives a few seconds after the speech, once its chunk is transcribed. A cue shows in sync when
 * the video plays its time range again (after seeking back), otherwise once, delayed by `lag` seconds of media time.
 */
export function createCaptionTrack() {
  let chunks: Chunk[] = [];

  return {
    /** `lag`: media seconds between the chunk's start and its arrival; null when a seek made it meaningless. */
    add(text: string, start: number, end: number, lag: number | null, segments?: readonly TimedSegment[]) {
      const retained: Chunk[] = [];
      for (const chunk of chunks) {
        if (chunk.end <= start || chunk.start >= end) {
          retained.push(chunk);
          continue;
        }
        if (chunk.start < start) {
          retained.push({ ...chunk, end: start, cues: chunk.cues.filter((cue) => cue.end <= start) });
        }
        if (chunk.end > end) {
          retained.push({ ...chunk, start: end, cues: chunk.cues.filter((cue) => cue.start >= end) });
        }
      }
      const segmentCues = segments?.length ? cuesFromSegments(segments, start, end) : [];
      retained.push({ start, end, cues: segmentCues.length ? segmentCues : splitCaptions(text, start, end), lag });
      chunks = retained.sort((a, b) => a.start - b.start || a.end - b.end);
    },
    /** True when this range was already transcribed, so rewatching it costs no new request. */
    covered(start: number, end: number) {
      const overlap = chunks.reduce((sum, chunk) => sum + Math.max(0, Math.min(end, chunk.end) - Math.max(start, chunk.start)), 0);
      return end > start && overlap >= 0.9 * (end - start);
    },
    textAt(time: number): string {
      for (const chunk of chunks) for (const cue of chunk.cues) if (cue.start <= time && time < cue.end) return cue.text;
      for (const chunk of [...chunks].reverse()) {
        if (chunk.lag === null) continue;
        const lag = chunk.lag;
        const cue = chunk.cues.find((item) => item.start + lag <= time && time < item.end + lag);
        if (cue) return cue.text;
      }
      return "";
    },
    /** After a seek the delayed display would show text from elsewhere in the video: keep only in-sync cues. */
    unsync() {
      for (const chunk of chunks) chunk.lag = null;
    },
    clear() {
      chunks = [];
    },
  };
}

export type CaptionTrack = ReturnType<typeof createCaptionTrack>;
