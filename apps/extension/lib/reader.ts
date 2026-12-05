// Read-aloud queue: one utterance per paragraph keeps long articles stoppable and lets us highlight progress.

export type ReaderLang = "fr" | "mg" | "en";
export type ReaderState = "idle" | "playing" | "paused";
export type ReadItem = { text: string; element?: HTMLElement };

type Synth = Pick<SpeechSynthesis, "speak" | "cancel" | "pause" | "resume">;
type MakeUtterance = (text: string) => SpeechSynthesisUtterance;

export const SPEECH_LANG: Record<ReaderLang, string> = { fr: "fr-FR", mg: "mg-MG", en: "en-US" };

const BLOCKS = "h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption, dd, td";

/** Text blocks of the main content, outermost only so nested blocks are not read twice. */
export function readableBlocks(doc: Document): ReadItem[] {
  const scope = doc.querySelector("main, article, [role='main']") ?? doc.body;
  if (!scope) return [];
  return [...scope.querySelectorAll<HTMLElement>(BLOCKS)]
    .filter((element) => !element.parentElement?.closest(BLOCKS) && !element.closest("nav, header, footer, aside, [hidden], [aria-hidden='true']"))
    .map((element) => ({ text: (element.textContent ?? "").replace(/\s+/g, " ").trim(), element }))
    .filter((item) => item.text.length > 1);
}

export function createReader(synth: Synth, makeUtterance: MakeUtterance = (text) => new SpeechSynthesisUtterance(text)) {
  let queue: ReadItem[] = [];
  let index = 0;
  let state: ReaderState = "idle";
  let current: { element: HTMLElement; outline: string } | undefined;
  // Bumped on every play/stop so callbacks of a cancelled run are ignored.
  let run = 0;

  function unhighlight() {
    if (current) current.element.style.outline = current.outline;
    current = undefined;
  }

  function speakNext(lang: ReaderLang, id: number) {
    unhighlight();
    if (id !== run) return;
    const item = queue[index];
    if (!item) {
      state = "idle";
      return;
    }
    if (item.element) {
      current = { element: item.element, outline: item.element.style.outline };
      item.element.style.outline = "3px solid #f5a623";
      item.element.scrollIntoView?.({ block: "center" });
    }
    const utterance = makeUtterance(item.text);
    utterance.lang = SPEECH_LANG[lang];
    const next = () => {
      if (id !== run) return;
      index += 1;
      speakNext(lang, id);
    };
    utterance.onend = next;
    utterance.onerror = next;
    synth.speak(utterance);
  }

  return {
    get state() {
      return state;
    },
    play(items: ReadItem[], lang: ReaderLang) {
      synth.cancel();
      run += 1;
      queue = items;
      index = 0;
      state = items.length > 0 ? "playing" : "idle";
      speakNext(lang, run);
    },
    pause() {
      if (state !== "playing") return;
      synth.pause();
      state = "paused";
    },
    resume() {
      if (state !== "paused") return;
      synth.resume();
      state = "playing";
    },
    stop() {
      run += 1;
      synth.cancel();
      unhighlight();
      queue = [];
      state = "idle";
    },
  };
}
