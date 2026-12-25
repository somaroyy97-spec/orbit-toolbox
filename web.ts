import { Kit, input, info, textArea, bytes, surface } from "./workspace";
import { PDFDocument } from "pdf-lib";
import DOMPurify from "dompurify";
import html2canvas from "html2canvas";
export function open(name: string, k: Kit) {
  const pdf = name.endsWith("PDF");
  k.form(
    "",
    false,
    input("Web address", "address", 'placeholder="https://example.org"') +
      '<button id="visit" class="subtle">Open webpage ↗</button>' +
      info(
        pdf
          ? "Open a URL and use Print → Save as PDF in that tab for the complete page. Or paste HTML below for a local PDF."
          : "Open a URL, then choose its tab when prompted for a screenshot. Only the visible area is captured. You can also paste HTML instead.",
      ) +
      textArea("HTML · basic text, lists and tables only", "markup"),
    pdf ? "Create PDF" : "Create image",
    async () => {
      let c: HTMLCanvasElement;
      const code = k.val("markup");
      if (!code) {
        if (pdf) {
          k.get("visit").click();
          return;
        }
        if (!navigator.mediaDevices?.getDisplayMedia)
          throw Error(
            "Tab capture requires a supported desktop browser. Paste HTML instead.",
          );
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });
        try {
          const video = document.createElement("video");
          video.srcObject = stream;
          video.muted = true;
          await video.play();
          c = surface(video.videoWidth, video.videoHeight);
          c.getContext("2d")!.drawImage(video, 0, 0);
        } finally {
          stream.getTracks().forEach((t) => t.stop());
        }
      } else {
        const page = document.createElement("div");
        page.style.cssText =
          "position:fixed;top:0;left:0;width:780px;padding:38px;background:white;color:black;font:17px/1.5 system-ui;overflow-wrap:anywhere;z-index:-1;";
        page.innerHTML = DOMPurify.sanitize(code, {
          ALLOWED_TAGS: [
            "p",
            "br",
            "h1",
            "h2",
            "h3",
            "h4",
            "strong",
            "b",
            "i",
            "em",
            "li",
            "ul",
            "ol",
            "table",
            "tr",
            "th",
            "td",
            "div",
            "span",
            "code",
            "pre",
            "blockquote",
            "hr",
          ],
          ALLOWED_ATTR: [],
        });
        if (!page.textContent?.trim()) throw Error("No readable content.");
        document.body.append(page);
        try {
          if (page.offsetHeight > 7600)
            throw Error("Split the HTML into smaller sections.");
          c = await html2canvas(page, { scale: 1.5, logging: false });
        } finally {
          page.remove();
        }
      }
      if (!pdf) return k.download(await bytes(c), "page.png");
      const doc = await PDFDocument.create(),
        height = Math.floor((c.width * 842) / 595);
      for (let y = 0; y < c.height; y += height) {
        const tile = surface(c.width, height),
          g = tile.getContext("2d")!;
        g.fillStyle = "white";
        g.fillRect(0, 0, tile.width, tile.height);
        g.drawImage(c, 0, -y);
        doc
          .addPage([595, 842])
          .drawImage(await doc.embedPng(await bytes(tile)), {
            x: 0,
            y: 0,
            width: 595,
            height: 842,
          });
      }
      k.download(await doc.save(), "page.pdf");
    },
  );
  k.get("visit").onclick = () => {
    try {
      const u = new URL(k.val("address"));
      if (!["https:", "http:"].includes(u.protocol)) throw Error();
      window.open(u.href, "_blank", "noopener,noreferrer");
      k.note(
        pdf
          ? "Print the opened tab and choose Save as PDF."
          : "Return here and choose Create image.",
      );
    } catch {
      k.note("Enter an http or https address.");
    }
  };
}
