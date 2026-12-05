// Video detection: queried on demand, so videos added after the page loaded are found too.

export type VideoInfo = { index: number; label: string; width: number; height: number; playing: boolean };

/** Rendered videos of the page, in document order. Hidden or zero-sized ones (preloaders, ads off screen) are skipped. */
export function findVideos(doc: Document): HTMLVideoElement[] {
  return [...doc.querySelectorAll("video")].filter((video) => {
    const { width, height } = video.getBoundingClientRect();
    return width > 0 && height > 0 && !video.closest("[hidden], [aria-hidden='true']");
  });
}

/** What the popup shows to tell videos apart. The page's own labels are used, never its URLs. */
export function describeVideos(videos: HTMLVideoElement[]): VideoInfo[] {
  return videos.map((video, index) => {
    const { width, height } = video.getBoundingClientRect();
    const label = (video.getAttribute("aria-label") || video.title || "").replace(/\s+/g, " ").trim().slice(0, 80);
    return { index, label, width: Math.round(width), height: Math.round(height), playing: !video.paused && !video.ended };
  });
}
