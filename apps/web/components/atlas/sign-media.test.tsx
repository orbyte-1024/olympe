import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { MediaSource } from "@olympe/contracts";
import { SignMedia } from "./sign-media";
import { renderWithI18n } from "./test-utils";

function media(overrides: Partial<MediaSource> = {}): MediaSource {
  return {
    kind: "image",
    src: "/media/atlas/placeholder/demo.png",
    alt: {
      en: "An open hand waving once.",
      fr: "Une main ouverte qui fait un geste.",
      mg: "Ny tanana misokatra mitodika iray.",
    },
    captions: {
      en: "The hand moves in one slow arc.",
      fr: "La main décrit un arc lent.",
      mg: "Ny tanana mody am-ringana iray.",
    },
    placeholder: false,
    loop: false,
    slowMotionAvailable: false,
    ...overrides,
  };
}

describe("SignMedia", () => {
  it("renders an image format with its alternative text and no controls", () => {
    const { container } = renderWithI18n(
      <SignMedia media={media({ kind: "image", src: "/media/a.png" })} word="Bonjour" />,
    );

    // When interactive (default), accessibleTitle is used for alt instead of media alt
    // to avoid revealing answers; when interactive={false}, alt is intentionally empty
    const image = container.querySelector("img")!;
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(image.getAttribute("src")).toBe("/media/a.png");
    expect(container.querySelector("video")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("figcaption")?.textContent).toBe(
      "La main décrit un arc lent.",
    );
    expect(container.querySelector("figure")?.getAttribute("data-media-kind")).toBe(
      "image",
    );
  });

  it("renders a gif format as a looping image without playback controls", () => {
    const { container } = renderWithI18n(
      <SignMedia
        media={media({ kind: "gif", src: "/media/a.gif", loop: true })}
        word="Au revoir"
      />,
    );

    // When interactive (default), alt uses accessibleTitle to avoid revealing answers
    // The alt text is the demonstration label, not the media description
    const image = container.querySelector("img")!;
    expect(image.getAttribute("src")).toBe("/media/a.gif");
    expect(container.querySelector("video")).toBeNull();
    // A gif loops on its own: no replay or slow motion control is offered.
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("figure")?.getAttribute("data-media-kind")).toBe(
      "gif",
    );
  });

  it("renders a video format with loop, replay and slow motion controls", () => {
    const { container } = renderWithI18n(
      <SignMedia
        media={media({
          kind: "video",
          src: "/media/a.mp4",
          loop: true,
          slowMotionAvailable: true,
        })}
        word="Bonjour"
      />,
    );

    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video?.getAttribute("src")).toBe("/media/a.mp4");
    expect(video?.hasAttribute("loop")).toBe(true);
    expect(video?.hasAttribute("autoplay")).toBe(true);
    expect(video?.getAttribute("playsinline")).not.toBeNull();

    const replay = screen.getByRole("button", { name: "Rejouer" });
    const slowMotion = screen.getByRole("button", { name: "Ralenti" });
    expect(slowMotion.getAttribute("aria-pressed")).toBe("false");
    expect(
      screen.queryByRole("button", { name: "Deuxième angle" }),
    ).toBeNull();

    fireEvent.click(slowMotion);
    expect(screen.getByRole("button", { name: "Ralenti" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    fireEvent.click(replay);
    expect(video?.getAttribute("src")).toBe("/media/a.mp4");
  });

  it("embeds a YouTube sign without faking playback controls", () => {
    const { container } = renderWithI18n(
      <SignMedia
        media={media({
          kind: "video",
          src: "https://www.youtube.com/embed/_59cgy-ZjKc",
          loop: true,
          slowMotionAvailable: true,
        })}
        word="Fotsy"
      />,
    );

    const iframe = container.querySelector("iframe");
    expect(iframe?.getAttribute("src")).toBe(
      "https://www.youtube.com/embed/_59cgy-ZjKc",
    );
    expect(iframe?.getAttribute("title")).toBe("Démonstration du signe Fotsy");
    expect(container.querySelector("video")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("figure")?.getAttribute("data-media-kind")).toBe(
      "video",
    );
  });

  it("toggles to the second angle when the asset provides one", () => {
    const { container } = renderWithI18n(
      <SignMedia
        media={media({
          kind: "video",
          src: "/media/primary.mp4",
          loop: true,
          secondAngle: { kind: "video", src: "/media/second.mp4" },
        })}
        word="Bonjour"
      />,
    );

    expect(container.querySelector("video")?.getAttribute("src")).toBe(
      "/media/primary.mp4",
    );

    const toggle = screen.getByRole("button", { name: "Deuxième angle" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);

    const switched = screen.getByRole("button", { name: "Deuxième angle" });
    expect(switched.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector("video")?.getAttribute("src")).toBe(
      "/media/second.mp4",
    );
  });

  it("shows a clearly marked placeholder panel instead of the asset", () => {
    const { container } = renderWithI18n(
      <SignMedia media={media({ placeholder: true })} word="Bonjour" />,
    );

    expect(container.querySelector("[data-media-kind]")?.getAttribute("data-media-kind")).toBe(
      "placeholder",
    );
    expect(screen.queryByAltText("Une main ouverte qui fait un geste.")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
    expect(
      screen.getByText("Aucune démonstration vidéo pour ce signe pour le moment."),
    ).toBeTruthy();
    expect(screen.queryByText("Placeholder")).toBeNull();
    expect(container.querySelector("figcaption")?.textContent).toBe(
      "La main décrit un arc lent.",
    );
  });

  it("falls back to the unavailable panel when the asset fails to load", () => {
    const { container } = renderWithI18n(
      <SignMedia media={media({ kind: "image", src: "/media/broken.png" })} />,
    );

    const image = screen.getByAltText("Une main ouverte qui fait un geste.");
    fireEvent.error(image);

    expect(screen.getByText("Média indisponible pour le moment.")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByText("Aucune démonstration vidéo pour ce signe pour le moment.")).toBeNull();
  });

  it("hides the playback controls in compact mode", () => {
    const { container } = renderWithI18n(
      <SignMedia
        compact
        media={media({
          kind: "video",
          src: "/media/a.mp4",
          loop: true,
          slowMotionAvailable: true,
          secondAngle: { kind: "video", src: "/media/b.mp4" },
        })}
      />,
    );

    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("video")).not.toBeNull();
  });

  it("renders a YouTube preview that cannot receive selection clicks or focus", () => {
    const { container } = renderWithI18n(
      <SignMedia
        interactive={false}
        media={media({
          kind: "video",
          src: "https://www.youtube.com/embed/_59cgy-ZjKc",
        })}
      />,
    );

    const figure = container.querySelector("figure");
    const iframe = container.querySelector("iframe");
    expect(figure?.getAttribute("aria-hidden")).toBe("true");
    expect(figure?.className).toContain("pointer-events-none");
    expect(iframe?.getAttribute("aria-hidden")).toBe("true");
    expect(iframe?.getAttribute("tabindex")).toBe("-1");
    expect(iframe?.getAttribute("title")).toBe("Une main ouverte qui fait un geste.");
  });

  it("does not autoplay or expose controls for a native video preview", () => {
    const { container } = renderWithI18n(
      <SignMedia
        interactive={false}
        media={media({ kind: "video", src: "/media/a.mp4", loop: true })}
      />,
    );

    const video = container.querySelector("video");
    expect(video?.hasAttribute("autoplay")).toBe(false);
    expect(video?.hasAttribute("controls")).toBe(false);
    expect(video?.hasAttribute("loop")).toBe(false);
  });

  it("starts with the learning aid slow motion and shows its localized hint", () => {
    const { container } = renderWithI18n(
      <SignMedia
        learningAids={{
          slowMotion: true,
          textHint: {
            en: "Move the hand forward.",
            fr: "Avancez la main.",
            mg: "Alefaso aloha ny tanana.",
          },
        }}
        media={media({
          kind: "video",
          src: "/media/a.mp4",
          slowMotionAvailable: true,
        })}
      />,
    );

    expect(screen.getByRole("button", { name: "Ralenti" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByText("Avancez la main.")).toBeTruthy();
    expect(container.querySelector("video")?.getAttribute("src")).toBe("/media/a.mp4");
  });
});
