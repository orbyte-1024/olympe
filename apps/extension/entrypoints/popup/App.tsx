import { createApiClient, type ApiClient } from "@olympe/contracts";
import { useEffect, useState } from "react";
import { browser } from "wxt/browser";
import type { ContentMessage, SubtitleReport } from "../content";
import { DEFAULT_COMFORT, parseComfort, STORAGE_KEY, type Comfort, type Contrast, type TextSize } from "../../lib/comfort";
import { detectLocale, LOCALES, MESSAGES, type Locale } from "../../lib/i18n";
import type { ReaderState } from "../../lib/reader";
import { baseFontSize, OVERLAY_CSS } from "../../lib/overlay";
import { simplifySelection, type Simplified } from "../../lib/simplify";
import {
  ALIGNS,
  DEFAULT_SUBTITLE_PREFS,
  FONT_SCALE,
  frameStyle,
  lineStyle,
  parseSubtitlePrefs,
  POSITIONS,
  SUBTITLE_KEY,
  worstContrast,
  type SubtitlePrefs,
} from "../../lib/subtitle-style";
import { API_KEY, apiOrigin, DEFAULT_API } from "../../lib/transcribe";

const LOCALE_KEY = "olympe:locale";
const CONTENT_SCRIPT = "/content-scripts/content.js";
const SCRIPT_ID = "olympe-comfort";
const EVERY_SITE = { origins: ["http://*/*", "https://*/*"] };

const SIZES: TextSize[] = ["normal", "large", "extra-large"];
const CONTRASTS: Contrast[] = ["standard", "high-contrast", "soft-sepia"];

// The preview is 16:9 across the popup's content width.
const PREVIEW_HEIGHT = 175;

const unreachable: Pick<ApiClient, "assistant"> = { assistant: () => Promise.reject(new Error("permission_denied")) };

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => detectLocale(navigator.language));
  const [comfort, setComfort] = useState<Comfort>(DEFAULT_COMFORT);
  const [apiUrl, setApiUrl] = useState(DEFAULT_API);
  const [everySite, setEverySite] = useState(false);
  const [tabId, setTabId] = useState<number>();
  const [restricted, setRestricted] = useState(false);
  const [reading, setReading] = useState<ReaderState>("idle");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<Simplified>();
  const [subtitles, setSubtitles] = useState<SubtitleReport>({ videos: [], state: { status: "off" } });
  const [videoIndex, setVideoIndex] = useState(0);
  // Kept apart from the report: the next poll would otherwise erase it before it is read.
  const [denied, setDenied] = useState(false);
  const [prefs, setPrefs] = useState<SubtitlePrefs>(DEFAULT_SUBTITLE_PREFS);
  const t = MESSAGES[locale];
  const live = subtitles.state.status === "loading" || subtitles.state.status === "active";
  const subtitleError = denied && !live ? "permission" : subtitles.state.error;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    void (async () => {
      const stored = await browser.storage.local.get([STORAGE_KEY, LOCALE_KEY, API_KEY, SUBTITLE_KEY]);
      setComfort(parseComfort(stored[STORAGE_KEY]));
      setPrefs(parseSubtitlePrefs(stored[SUBTITLE_KEY]));
      if (LOCALES.includes(stored[LOCALE_KEY] as Locale)) setLocale(stored[LOCALE_KEY] as Locale);
      if (typeof stored[API_KEY] === "string") setApiUrl(stored[API_KEY]);
      setEverySite(await browser.permissions.contains(EVERY_SITE));

      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      try {
        // activeTab grants this tab only, and only because the user opened the popup on it.
        await browser.scripting.executeScript({ target: { tabId: tab!.id! }, files: [CONTENT_SCRIPT] });
        setTabId(tab!.id);
        setReading((await send(tab!.id!, { type: "olympe:state" })) as ReaderState);
        const report = (await send(tab!.id!, { type: "olympe:subtitles" })) as SubtitleReport;
        setSubtitles(report);
        setVideoIndex(report.index ?? Math.max(0, report.videos.findIndex((video) => video.playing)));
      } catch {
        // Browser pages (chrome://, the web store, PDF viewer) refuse scripts.
        setRestricted(true);
      }
    })();
  }, []);

  // While the popup is open, follow the subtitles' progress and the videos the page adds or removes.
  useEffect(() => {
    if (tabId === undefined) return;
    const timer = setInterval(() => void send(tabId, { type: "olympe:subtitles" }).then((report) => setSubtitles(report as SubtitleReport)).catch(() => undefined), 1000);
    return () => clearInterval(timer);
  }, [tabId]);

  function send(id: number, message: ContentMessage) {
    return browser.tabs.sendMessage(id, message);
  }

  function update(next: Comfort) {
    setComfort(next);
    void browser.storage.local.set({ [STORAGE_KEY]: next });
  }

  // Saved on every change: the video's overlay follows through storage, so it doubles as a live preview.
  function updatePrefs(next: SubtitlePrefs) {
    setPrefs(next);
    void browser.storage.local.set({ [SUBTITLE_KEY]: next });
  }

  function changeLocale(next: Locale) {
    setLocale(next);
    void browser.storage.local.set({ [LOCALE_KEY]: next });
  }

  async function read(type: "olympe:pause" | "olympe:resume" | "olympe:stop" | "olympe:read") {
    if (tabId === undefined) return;
    const message: ContentMessage = type === "olympe:read" ? { type, lang: locale } : { type };
    setReading((await send(tabId, message)) as ReaderState);
  }

  async function simplify() {
    if (tabId === undefined) return;
    setResult(undefined);
    setNotice("");
    const origin = apiOrigin(apiUrl);
    // Ask for the API origin first, while the click still counts as a user gesture.
    const granted = origin ? await browser.permissions.request({ origins: [`${origin}/*`] }).catch(() => false) : false;
    const selection = (await send(tabId, { type: "olympe:selection" })) as string;
    if (!selection) return setNotice(t.noSelection);
    setBusy(true);
    const client = granted ? createApiClient({ baseUrl: apiUrl, retries: 1, timeoutMs: 15_000 }) : unreachable;
    setResult(await simplifySelection(selection, locale, client));
    setBusy(false);
  }

  async function startSubtitles() {
    if (tabId === undefined) return;
    const origin = apiOrigin(apiUrl);
    // Asked on this click, while it still counts as a user gesture: the audio goes to this origin only.
    const granted = origin ? await browser.permissions.request({ origins: [`${origin}/*`] }).catch(() => false) : false;
    setDenied(!granted);
    if (!granted) return;
    setSubtitles((await send(tabId, { type: "olympe:subtitles-start", index: videoIndex, locale })) as SubtitleReport);
  }

  async function stopSubtitles() {
    if (tabId === undefined) return;
    setSubtitles((await send(tabId, { type: "olympe:subtitles-stop" })) as SubtitleReport);
  }

  async function lookAgain() {
    if (tabId === undefined) return;
    const report = (await send(tabId, { type: "olympe:subtitles" })) as SubtitleReport;
    setSubtitles(report);
    setVideoIndex(Math.max(0, report.videos.findIndex((video) => video.playing)));
  }

  async function toggleEverySite(on: boolean) {
    if (on) {
      if (!(await browser.permissions.request(EVERY_SITE))) return;
      await browser.scripting
        .registerContentScripts([{ id: SCRIPT_ID, matches: EVERY_SITE.origins, js: [CONTENT_SCRIPT], runAt: "document_start" }])
        .catch(() => undefined); // already registered
    } else {
      await browser.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] }).catch(() => undefined);
      await browser.permissions.remove(EVERY_SITE);
    }
    setEverySite(on);
  }

  async function reset() {
    update(DEFAULT_COMFORT);
    setResult(undefined);
    if (tabId !== undefined) await read("olympe:stop");
  }

  return (
    <main>
      <header>
        <h1>{t.title}</h1>
        <label className="language">
          <span>{t.language}</span>
          <select value={locale} onChange={(event) => changeLocale(event.target.value as Locale)}>
            {LOCALES.map((code) => (
              <option key={code} value={code} lang={code}>
                {t.languages[code]}
              </option>
            ))}
          </select>
        </label>
      </header>

      {restricted && (
        <p className="notice" role="alert">
          {t.restricted}
        </p>
      )}

      <fieldset>
        <legend>{t.textSize}</legend>
        <div className="segmented">
          {SIZES.map((size) => (
            <label key={size}>
              <input type="radio" name="size" checked={comfort.textSize === size} onChange={() => update({ ...comfort, textSize: size })} />
              <span>{t.sizes[size]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t.contrast}</legend>
        <div className="segmented">
          {CONTRASTS.map((contrast) => (
            <label key={contrast}>
              <input type="radio" name="contrast" checked={comfort.contrast === contrast} onChange={() => update({ ...comfort, contrast })} />
              <span>{t.contrasts[contrast]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="check">
        <input type="checkbox" checked={comfort.readableFont} onChange={(event) => update({ ...comfort, readableFont: event.target.checked })} />
        <span>{t.readableFont}</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={comfort.reduceMotion} onChange={(event) => update({ ...comfort, reduceMotion: event.target.checked })} />
        <span>{t.reduceMotion}</span>
      </label>

      <section aria-labelledby="subtitles-title">
        <h2 id="subtitles-title">{t.subtitles}</h2>
        <p className="hint" id="subtitles-hint">
          {t.subtitlesHint}
        </p>
        {!restricted && subtitles.videos.length === 0 && (
          <div className="row">
            <p className="hint grow">{t.noVideo}</p>
            <button type="button" className="secondary" onClick={() => void lookAgain()}>
              {t.lookAgain}
            </button>
          </div>
        )}
        {subtitles.videos.length > 1 && (
          <fieldset disabled={live}>
            <legend className="sr-only">{t.video}</legend>
            {subtitles.videos.map((video) => (
              <label key={video.index} className="check">
                <input type="radio" name="video" checked={videoIndex === video.index} onChange={() => setVideoIndex(video.index)} />
                <span>
                  {t.video} {video.index + 1}
                  {video.label && ` · ${video.label}`} · {video.width}×{video.height}
                  {video.playing && ` · ${t.playing}`}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="row">
          {live ? (
            <button type="button" onClick={() => void stopSubtitles()}>
              {t.stopSubtitles}
            </button>
          ) : (
            <button type="button" disabled={restricted || subtitles.videos.length === 0} aria-describedby="subtitles-hint" onClick={() => void startSubtitles()}>
              {t.startSubtitles}
            </button>
          )}
        </div>
        <p className={subtitleError && !live ? "notice" : "hint"} aria-live="polite">
          {subtitleError ? t.subtitleErrors[subtitleError] : t.subtitleStatus[subtitles.state.status]}
        </p>

        <details className="appearance">
          <summary>{t.appearance}</summary>
          <label className="field">
            <span>
              {/* The value is announced through aria-valuetext; an <output> here would steal the label from the slider. */}
              {t.subtitleSize} <span className="value" aria-hidden="true">{prefs.fontScale} %</span>
            </span>
            <input
              type="range"
              min={FONT_SCALE.min}
              max={FONT_SCALE.max}
              step={FONT_SCALE.step}
              value={prefs.fontScale}
              aria-valuetext={`${prefs.fontScale} %`}
              onChange={(event) => updatePrefs({ ...prefs, fontScale: Number(event.target.value) })}
            />
          </label>
          <div className="row">
            <label className="color">
              <input type="color" value={prefs.textColor} onChange={(event) => updatePrefs({ ...prefs, textColor: event.target.value })} />
              <span>{t.textColor}</span>
            </label>
            <label className="color">
              <input type="color" value={prefs.backgroundColor} onChange={(event) => updatePrefs({ ...prefs, backgroundColor: event.target.value })} />
              <span>{t.backgroundColor}</span>
            </label>
          </div>
          <label className="field">
            <span>
              {t.backgroundOpacity} <span className="value" aria-hidden="true">{Math.round(prefs.backgroundOpacity * 100)} %</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(prefs.backgroundOpacity * 100)}
              aria-valuetext={`${Math.round(prefs.backgroundOpacity * 100)} %`}
              onChange={(event) => updatePrefs({ ...prefs, backgroundOpacity: Number(event.target.value) / 100 })}
            />
          </label>
          <fieldset>
            <legend>{t.position}</legend>
            <div className="segmented">
              {POSITIONS.map((position) => (
                <label key={position}>
                  <input type="radio" name="subtitle-position" checked={prefs.position === position} onChange={() => updatePrefs({ ...prefs, position })} />
                  <span>{t.positions[position]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t.alignment}</legend>
            <div className="segmented">
              {ALIGNS.map((align) => (
                <label key={align}>
                  <input type="radio" name="subtitle-align" checked={prefs.align === align} onChange={() => updatePrefs({ ...prefs, align })} />
                  <span>{t.aligns[align]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <figure className="preview">
            <figcaption>{t.preview}</figcaption>
            {/* A light and a dark half: the caption must stay readable over both kinds of scene. */}
            <div className="preview-video" style={{ height: PREVIEW_HEIGHT }}>
              <style>{OVERLAY_CSS}</style>
              <div className="frame" style={frameStyle(prefs)}>
                <div className="line" style={lineStyle(prefs, baseFontSize(PREVIEW_HEIGHT))}>
                  {t.previewText}
                </div>
              </div>
            </div>
          </figure>
          {worstContrast(prefs) < 4.5 && (
            <p className="notice" role="status">
              {t.lowContrast}
            </p>
          )}
          <button type="button" className="secondary" onClick={() => updatePrefs(DEFAULT_SUBTITLE_PREFS)}>
            {t.resetAppearance}
          </button>
        </details>
      </section>

      <section aria-labelledby="read-title">
        <h2 id="read-title">{t.readAloud}</h2>
        <p className="hint" id="read-hint">
          {t.readHint}
        </p>
        <div className="row">
          {reading === "idle" && (
            <button type="button" disabled={restricted} aria-describedby="read-hint" onClick={() => void read("olympe:read")}>
              {t.play}
            </button>
          )}
          {reading === "playing" && (
            <button type="button" onClick={() => void read("olympe:pause")}>
              {t.pause}
            </button>
          )}
          {reading === "paused" && (
            <button type="button" onClick={() => void read("olympe:resume")}>
              {t.resume}
            </button>
          )}
          <button type="button" disabled={reading === "idle"} onClick={() => void read("olympe:stop")}>
            {t.stop}
          </button>
        </div>
      </section>

      <section aria-labelledby="simplify-title">
        <h2 id="simplify-title">{t.simplify}</h2>
        <p className="hint" id="simplify-hint">
          {t.simplifyHint}
        </p>
        <button type="button" disabled={restricted || busy} aria-describedby="simplify-hint" onClick={() => void simplify()}>
          {busy ? t.simplifying : t.simplify}
        </button>
        <div aria-live="polite" className="result">
          {notice && <p>{notice}</p>}
          {result && (
            <>
              {result.source === "local" && <p className="hint">{t.simplifiedLocal}</p>}
              {result.truncated && <p className="hint">{t.truncated}</p>}
              <p className="simplified">{result.text}</p>
            </>
          )}
        </div>
      </section>

      <button type="button" className="reset" onClick={() => void reset()}>
        {t.reset}
      </button>

      <details>
        <summary>{t.settings}</summary>
        <label className="check">
          <input type="checkbox" checked={everySite} aria-describedby="every-hint" onChange={(event) => void toggleEverySite(event.target.checked)} />
          <span>{t.everySite}</span>
        </label>
        <p className="hint" id="every-hint">
          {t.everySiteHint}
        </p>
        <label className="field">
          <span>{t.apiUrl}</span>
          <input
            type="url"
            value={apiUrl}
            onChange={(event) => {
              setApiUrl(event.target.value);
              void browser.storage.local.set({ [API_KEY]: event.target.value });
            }}
          />
        </label>
      </details>
    </main>
  );
}
