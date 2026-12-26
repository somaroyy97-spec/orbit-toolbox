import type { DataConnection, Peer } from "peerjs";
import type { Kit } from "./workspace";
export function pairing(
  k: Kit,
  mode: "scan" | "sign",
  add: (files: File[]) => void,
) {
  const panel = document.createElement("details");
  const id = location.hash.match(/^#(scan|sign)-([0-9a-f-]{36})$/)?.[2];
  const join = !!id && location.hash.startsWith("#" + mode + "-");
  panel.open = join;
  const title =
    mode === "scan"
      ? join
        ? "Send scan to browser"
        : "Receive a phone scan"
      : join
        ? "Receive document to sign"
        : "Request a signature";
  panel.innerHTML =
    "<summary>" +
    title +
    '</summary><p>Live transfer · both tabs must stay open. PeerJS coordinates the connection. Peers can see network addresses. Share the invitation privately and confirm the pairing code before sending. Max 15 MB.</p><button class="subtle">' +
    (join ? "Join session" : "Create 10-minute invitation") +
    '</button><div class="fields"></div>';
  k.root.prepend(panel);
  let peer: Peer | undefined,
    conn: DataConnection | undefined,
    output: Uint8Array | undefined,
    source: File | undefined;
  const start = panel.querySelector("button")!,
    area = panel.querySelector("div")!;
  const status = document.createElement("p");
  const send = document.createElement("button");
  send.className = "primary";
  send.hidden = true;
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    conn?.close();
    peer?.destroy();
    peer = undefined;
    conn = undefined;
    send.hidden = true;
    start.disabled = false;
  };
  k.signal.addEventListener("abort", stop, { once: true });
  const canSend = () => {
    send.hidden = !conn?.open || !(join ? output : mode === "sign" && source);
  };
  function bind(c: DataConnection) {
    if (conn) {
      c.close();
      return;
    }
    conn = c;
    c.on("open", () => {
      const code = (join ? peer!.id : c.peer).slice(-6).toUpperCase();
      area.replaceChildren(status, send);
      status.textContent = "Connected · confirm " + code + " on both screens.";
      send.textContent = join
        ? mode === "sign"
          ? "Send signed PDF"
          : "Send scan"
        : "Send selected PDF for signature";
      canSend();
    });
    c.on("close", () => {
      if (conn === c) {
        status.textContent = "Session closed.";
        conn = undefined;
        send.hidden = true;
        start.disabled = false;
      }
    });
    c.on("error", () => {
      status.textContent = "Connection failed. Try a new session.";
      stop();
    });
    c.on("data", (data) => {
      if (data === "received") {
        status.textContent = "PDF received on the other device.";
        return;
      }
      if (
        !(data instanceof ArrayBuffer) ||
        data.byteLength > 15000000 ||
        data.byteLength < 5 ||
        new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-"
      )
        return;
      const file = new File(
        [data],
        join ? "to-sign.pdf" : mode === "sign" ? "signed.pdf" : "scan.pdf",
        { type: "application/pdf" },
      );
      const accept = document.createElement("button");
      accept.textContent = join
        ? "Load received document for signing"
        : "Download received PDF";
      status.textContent =
        "Received " +
        Math.ceil(file.size / 1024) +
        " KB. Only open files from a trusted sender.";
      area.append(accept);
      accept.onclick = () => {
        if (join) add([file]);
        else k.download(file, file.name);
        accept.remove();
      };
      c.send("received");
    });
  }
  send.onclick = async () => {
    try {
      const data = join
        ? output
        : source && new Uint8Array(await source.arrayBuffer());
      if (!data || !conn?.open) throw Error("Reconnect first.");
      if (data.length > 15000000) throw Error("Use a PDF under 15 MB.");
      status.textContent = "Sending…";
      conn.send(new Uint8Array(data).buffer);
    } catch (e) {
      k.fail(e);
    }
  };
  start.onclick = async () => {
    stop();
    start.disabled = true;
    area.replaceChildren(status);
    status.textContent = "Connecting…";
    try {
      const { Peer } = await import("peerjs");
      if (k.signal.aborted) return;
      const key = crypto.randomUUID();
      const local = (peer = new Peer(key, { secure: true }));
      timer = window.setTimeout(() => {
        stop();
        area.replaceChildren(status);
        status.textContent = "Session expired.";
      }, 600000);
      local.on("error", () => {
        if (peer === local) {
          status.textContent =
            "Unable to connect. Try another network or use a local file.";
          stop();
        }
      });
      local.on("open", async () => {
        if (join) {
          bind(local.connect(id!, { reliable: true }));
          return;
        }
        const link =
          location.origin + location.pathname + "#" + mode + "-" + key;
        const code = document.createElement("img");
        code.alt = "Invitation QR code";
        code.width = 190;
        code.height = 190;
        code.className = "qr";
        code.decoding = "async";
        code.loading = "lazy";
        code.width = 240;
        code.height = 240;
        const copy = document.createElement("button");
        copy.textContent = "Copy invitation link";
        copy.onclick = async () => {
          try {
            await navigator.clipboard.writeText(link);
            copy.textContent = "Copied";
          } catch {
            status.textContent = link;
          }
        };
        const qr = (await import("qrcode")).default;
        code.src = await qr.toDataURL(link, { width: 240 });
        if (!conn) {
          status.textContent = "Scan to join or send the link privately.";
          area.append(code, copy);
        }
      });
      local.on("connection", (c) => {
        if (join) c.close();
        else bind(c);
      });
    } catch (e) {
      stop();
      k.fail(e);
    }
  };
  return {
    setSource(f?: File) {
      source = f;
      output = undefined;
      canSend();
    },
    ready(data: Uint8Array) {
      output = data;
      canSend();
    },
  };
}
