# Orbit · Personal Toolbox

[Open Orbit](https://orbit-toolbox-eight.vercel.app) · [Mobile preview](docs/mobile.png) · [Run locally](#run-locally)

**65 tools in one installable workspace.** Merge PDFs, resize images, calculate loan payments, or set a timer from the same dashboard. Press `/` to search, select a category to see its full collection, and star frequent tools for quick access.

![Orbit desktop workspace with grouped PDF and image tools](docs/desktop.png)

<details>
<summary>Mobile dashboard and scientific calculator</summary>

<img src="docs/mobile.png" width="310" alt="Orbit mobile dashboard"> <img src="docs/scientific.png" width="310" alt="Scientific calculator with degree and radian modes">
</details>

## Tool library

| Collection | Count | Capabilities |
| --- | ---: | --- |
| PDF | 31 | Combine, split, reorder, rotate, crop, compare, compress, repair, archive, OCR, Office conversion, photos, HTML, scans, editing, signatures, security, forms, summaries, translation and Markdown |
| Images | 13 | Compression, upscaling, background removal, memes, filters, resize, crop, rotation, JPEG and WebP conversion, HTML capture, watermarks and face blur |
| Calculators | 3 | Everyday arithmetic, scientific expressions and ten business calculations including GST, EMI, interest, ROI, margins and break-even |
| Clock | 4 | World time, daily alarms, countdown timer and stopwatch with laps |
| Media | 4 | Official social export options, direct file downloads, local MP3 and MP4 conversion |
| Original tools | 10 | PassForge, File Organizer, Expense Tracker, Weather, YouTube Insights, PDF Toolkit, Site Monitor, Résumé Match, Gesture Control and Document Q&A |

## Install

Open the [web app](https://orbit-toolbox-eight.vercel.app) and choose **Install app** in a compatible browser. On iPhone or iPad, use **Safari → Share → Add to Home Screen**. Dismissing the web prompt snoozes it for seven days.

The intro runs on the first standalone launch in a browser profile, unless reduced motion is enabled. It stays off in the website and on later launches. Clearing app data resets this preference.

## Try it

- **PDF → Organize PDF** — add several documents, move files up or down, then enter a sequence such as `3,1,5-7`. Only selected pages appear in the output.
- **Images → Blur face** — check the automatic selections, drag over missed faces and preview the result before downloading.
- **Calculators → Scientific calculator** — enter `sin(30)+2^3` in degree mode. The expected result is **8.5**.
- **Clock → Timer** — set hours, minutes and seconds. Keep Orbit open and the device awake for timely sound alerts.

## Processing and privacy

Ordinary file operations run in the browser. No Orbit account or application database is required. Local file selections are limited to 50 MB per operation. High-resolution files and long documents may still exceed device memory.

- **Storage** — favorites, theme, expenses and time settings stay in browser storage. Clearing site data removes them. Optional password history lasts only until you close PassForge.
- **Offline** — the service worker caches the application and core tools. Full Office conversion, vision models and media conversion load additional assets on demand. The Office engine alone downloads approximately 78 MB.
- **Network services** — weather queries use Open-Meteo, video metadata uses YouTube oEmbed, and Site Monitor contacts the supplied address. Any HTTP response can count as reachable. Browser permissions and cross-origin restrictions apply.
- **Live sharing** — optional scan and signature invitations use PeerJS signaling and WebRTC. Keep both tabs open, share the link privately and compare the displayed code. Networks can block pairing. Transfers are limited to 15 MB. Visual signatures have no identity verification or signing audit trail.

## Conversion limits

- PDF-to-Office outputs prioritize editable text. Table detection and layout reconstruction are approximate. For scanned pages, run **OCR PDF** first. OCR currently uses English.
- Office-to-PDF offers lightweight text extraction for DOCX, PPTX and XLSX. The optional LibreOffice engine supports older formats and fuller layouts. It requires cross-origin isolation and may time out, especially with presentations.
- PDF editing, signing, watermarking and redaction flatten pages. Cropping hides content. Check exported redactions before sharing. Archival output is a PDF/A-2b candidate and needs independent conformance verification. Unlock requires the current password.
- AI summaries use the browser model where available, with a local sentence-ranking fallback. Translation requires a working browser Translator model and language pair. Translated PDF overlays work best on simple horizontal text.
- HTML tools render a restricted set of pasted tags. For URLs, use browser print or a user-approved tab capture. Social tools open platform export options. Direct downloads require an authorized MP3 or MP4 file URL that allows browser access. There is no social-page stream extraction.
- Gesture Control uses frame differences, so background movement can trigger it. Automatic face detection can miss faces. Review results manually.

## Run locally

Use Node.js 24 and npm. The included local server requires Python 3.

```sh
git clone https://github.com/somaroyy97-spec/orbit-toolbox.git
cd orbit-toolbox
npm ci
npm test
npm run build
python serve.py
```

Open [localhost:8080](http://localhost:8080). On Windows, use `py serve.py` if needed. Rebuild after editing the sources. The local server supplies the isolation headers used by the Office engine.

## Architecture

| Source | Responsibility |
| --- | --- |
| `main.ts`, `catalog.ts`, `launch.ts` | Dashboard, category filters, saved tools, app installation and first launch |
| `workspace.ts`, `tools.ts` | Shared file queue, downloads, dialog cleanup and original utilities |
| `pdf.ts`, `pages.ts`, `edit.ts`, `read.ts`, `archive.ts`, `office.ts` | PDF rendering, transformations, editing, extraction, archival and Office conversion |
| `image.ts`, `vision.ts`, `media.ts`, `web.ts` | Canvas operations, MediaPipe, FFmpeg, HTML rendering and capture |
| `pair.ts`, `time.ts`, `calculate.ts` | Device pairing, clocks and expression parsing |
| `prepare.cjs`, `cache.cjs`, `public/` | Local assets, WebAssembly, service worker generation, styles and PWA manifest |

## Verification and deployment

`npm test` checks TypeScript, calculator behavior and catalog counts. For browser smoke testing, verify offline reload, a three-page PDF split, an image export, a short countdown and the standalone-only launch behavior.

Vercel uses `vercel.json` to install dependencies, build with esbuild and serve `dist/`. Other hosts should serve the build at the domain root over HTTPS and mirror the response headers in that file.

Built by [Soma Roy](https://github.com/somaroyy97-spec).
