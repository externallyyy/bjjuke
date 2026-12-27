// Technique page entry: the 3D plate + click-to-load YouTube facades.
// Nothing from YouTube (cookies, scripts, thumbnails) is requested until the visitor presses play.
import { youtubeEmbedUrl } from "./lib/text.ts";
import { initPlates } from "./plate.ts";

initPlates();

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-youtube]")) {
  button.addEventListener("click", () => {
    const id = button.dataset.youtube;
    if (!id) return;
    const frame = document.createElement("div");
    frame.className = "video__frame";
    const iframe = document.createElement("iframe");
    iframe.src = youtubeEmbedUrl(id);
    iframe.title = button.dataset.videoTitle ?? "YouTube video";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.setAttribute("allowfullscreen", "");
    frame.append(iframe);
    button.replaceWith(frame);
    iframe.focus();
  });
}
