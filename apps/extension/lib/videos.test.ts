// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { describeVideos, findVideos } from "./videos";

// happy-dom does no layout: give each video the size a browser would compute.
function sized(video: HTMLVideoElement, width: number, height: number) {
  video.getBoundingClientRect = () => ({ width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) });
  return video;
}

describe("video detection", () => {
  it("lists rendered videos and skips hidden or zero-sized ones", () => {
    document.body.innerHTML = `
      <video id="a" aria-label="  Lecture   1 "></video>
      <video id="b" title="Interview"></video>
      <div hidden><video id="c"></video></div>
      <video id="d"></video>`;
    const [a, b, c, d] = [..."abcd"].map((id) => document.getElementById(id) as HTMLVideoElement);
    sized(a!, 640, 360);
    sized(b!, 320, 180);
    sized(c!, 640, 360);
    sized(d!, 0, 0);

    const videos = findVideos(document);
    expect(videos).toEqual([a, b]);
    expect(describeVideos(videos)).toEqual([
      { index: 0, label: "Lecture 1", width: 640, height: 360, playing: false },
      { index: 1, label: "Interview", width: 320, height: 180, playing: false },
    ]);
  });

  it("finds a video added after the page loaded", () => {
    document.body.innerHTML = "<main></main>";
    expect(findVideos(document)).toEqual([]);
    const late = sized(document.createElement("video"), 400, 225);
    document.querySelector("main")!.append(late);
    expect(findVideos(document)).toEqual([late]);
  });
});
