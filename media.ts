import { Kit, input, choose, info } from "./workspace";
import { FFmpeg } from "@ffmpeg/ffmpeg";
function address(k: Kit) {
  const u = new URL(k.val("url"));
  if (u.protocol !== "https:" || u.username || u.password)
    throw Error("Use an HTTPS address without login credentials.");
  return u;
}
export function open(name: string, k: Kit) {
  if (name === "Social downloads") {
    k.form(
      "",
      false,
      input(
        "Social post or reel URL",
        "url",
        'type=url placeholder="https://…"',
      ) +
        info(
          "Find official download options for your own posts. Orbit cannot extract streams from a post. Only use content you have permission to save.",
        ),
      "Find download options",
      () => {
        const u = address(k);
        const matches = (domain: string) =>
          u.hostname === domain || u.hostname.endsWith("." + domain);
        const result = k.output();
        const link = (title: string, url: string) => {
          const a = document.createElement("a");
          a.textContent = title;
          a.className = "save";
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          result.append(a);
        };
        if (matches("youtube.com") || matches("youtu.be")) {
          result.textContent =
            "For your own videos, open Studio, select Content, then use the video menu to download.";
          link("YouTube Studio ↗", "https://studio.youtube.com/");
        } else if (matches("instagram.com") || matches("facebook.com")) {
          result.textContent =
            "Use the download option on eligible reels, or export your own posts from Accounts Center.";
          link(
            "Accounts Center ↗",
            matches("instagram.com")
              ? "https://accountscenter.instagram.com/"
              : "https://accountscenter.facebook.com/",
          );
        } else if (
          matches("tiktok.com") ||
          matches("pinterest.com") ||
          matches("x.com") ||
          matches("twitter.com") ||
          matches("snapchat.com")
        ) {
          result.textContent =
            "Check the share menu for a download or save video action. Availability depends on creator settings.";
        } else
          throw Error(
            "Use an Instagram, Facebook, YouTube, TikTok, X, Snapchat or Pinterest post.",
          );
        link("Open original post ↗", u.href);
      },
    );
    return;
  }
  if (name === "Direct media download") {
    k.form(
      "",
      false,
      input(
        "Direct HTTPS file link",
        "url",
        'type=url placeholder="https://…/video.mp4"',
      ) +
        info(
          "MP4 and MP3 only. The host must allow browser downloads. Use files you own or can lawfully download.",
        ),
      "Download file",
      async () => {
        const u = address(k);
        const r = await fetch(u, {
          credentials: "omit",
          signal: AbortSignal.any([k.signal, AbortSignal.timeout(120000)]),
          referrerPolicy: "no-referrer",
        });
        if (!r.ok || !r.body) throw Error("File is unavailable.");
        const type = r.headers.get("content-type")?.split(";")[0];
        if (type === "text/html")
          throw Error("This is a webpage. Use a direct media file link.");
        const reader = r.body.getReader(),
          chunks: Uint8Array<ArrayBuffer>[] = [];
        let count = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          count += value.length;
          if (count > 100000000) {
            await reader.cancel();
            throw Error("100 MB download limit exceeded.");
          }
          chunks.push(new Uint8Array(value));
        }
        const blob = new Blob(chunks),
          head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
        const fmt =
          String.fromCharCode(...head.slice(4, 8)) === "ftyp"
            ? "mp4"
            : String.fromCharCode(...head.slice(0, 3)) === "ID3" ||
                (head[0] === 255 && (head[1] & 224) === 224)
              ? "mp3"
              : "";
        if (!fmt)
          throw Error("The response was not a supported MP3 or MP4 file.");
        k.download(blob, "media." + fmt);
      },
    );
    return;
  }
  const mp3 = name.endsWith("MP3");
  k.form(
    mp3 ? "video/*,audio/*" : "video/*",
    false,
    (mp3
      ? choose("Bit rate", "rate", ["192k", "128k", "256k", "320k"])
      : choose("Maximum height", "height", ["720", "1080", "480"])) +
      info(
        "Local conversion downloads a media engine on first use. Choose a file you own, up to 50 MB.",
      ),
    "Convert",
    async ([file]) => {
      const engine = new FFmpeg();
      k.signal.addEventListener("abort", () => engine.terminate(), {
        once: true,
      });
      try {
        k.note("Loading media engine…");
        await engine.load({
          classWorkerURL: "/media-worker.js",
          coreURL: location.origin + "/media-core.js",
          wasmURL: location.origin + "/media-core.wasm",
        });
        engine.on("progress", ({ progress }) =>
          k.note(
            "Converting · " +
              Math.round(Math.min(1, Math.max(0, progress)) * 100) +
              "%",
          ),
        );
        await engine.writeFile(
          "input",
          new Uint8Array(await file.arrayBuffer()),
        );
        const target = mp3 ? "audio.mp3" : "video.mp4";
        const args = mp3
          ? ["-vn", "-c:a", "libmp3lame", "-b:a", k.val("rate")]
          : [
              "-map",
              "0:v:0",
              "-map",
              "0:a?",
              "-vf",
              "scale=-2:trunc(min(ih\\," + k.val("height") + ")/2)*2",
              "-pix_fmt",
              "yuv420p",
              "-c:v",
              "libx264",
              "-preset",
              "veryfast",
              "-crf",
              "22",
              "-c:a",
              "aac",
              "-movflags",
              "+faststart",
            ];
        if ((await engine.exec(["-i", "input", ...args, target])) !== 0)
          throw Error(
            "Check that this file has a supported " +
              (mp3 ? "audio" : "video") +
              " track.",
          );
        k.download((await engine.readFile(target)) as Uint8Array, target);
        k.note("Conversion complete.");
      } finally {
        engine.terminate();
      }
    },
  );
}
