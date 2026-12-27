# Orbit 4.1 · Personal Toolbox

[Open Orbit](https://orbit-toolbox-eight.vercel.app) · [Tool guides](https://orbit-toolbox-eight.vercel.app/tools/) · [Mobile preview](docs/mobile.png) · [Run locally](#run-locally)

**65 tools in one installable workspace.** Merge PDFs, resize images, calculate loan payments, or set a timer from the same dashboard. Press `/` to search, select a category to see its full collection, and star frequent tools for quick access.

![Orbit desktop workspace with grouped PDF and image tools](docs/desktop.png)

<details>
<summary>Mobile dashboard, queue and scientific calculator</summary>

<img src="docs/mobile.png" width="260" alt="Orbit mobile dashboard"> <img src="docs/queue.png" width="260" alt="Batch queue on mobile"> <img src="docs/scientific.png" width="260" alt="Scientific calculator with degree and radian modes">
</details>

## Sync across devices

1. Open **Customize → Cloud sync → Enable cloud sync** on your first device.
2. Choose **Copy sync code**. Keep it private. Anyone with the code can access, change or delete the shared settings.
3. On the second device, paste the code under **Cloud sync**, select **Connect this device** and confirm replacing its dashboard settings.

Orbit saves changes automatically while online and checks for remote changes on focus and periodically while visible. Use **Sync now** for an immediate check. Offline edits to different preferences merge, and favorites merge by tool. If both devices change the same setting, the device pushing its pending change wins. A language change may require a reload.

Only favorites, order, shortcuts, theme, accent, language and dashboard display preferences sync. Files, queue entries, activity, alarms, expenses, passwords and diagnostic preferences stay local. Private mode pauses sync. **Disconnect** removes this browser's link. **Delete cloud copy** removes the shared preferences. Delete the copy before clearing your last linked device if you no longer need it. A lost code cannot be recovered from the server.

## Workspace features

- **Queue** saves PDFs and images to IndexedDB on the current device. Combine rotation, a text watermark, PDF page numbers and image format, width or quality settings. Save one reusable workflow without retaining watermark text. Jobs run in a worker while the app is open. After a reload, an unfinished file restarts from the beginning. Remove saved files when finished, especially on shared devices.
- **Customize** offers four accents, card order, Alt + 1 through Alt + 9 shortcuts and optional preview before downloading single PDFs or images. Drag cards within one category or use the move buttons. Optional encrypted cloud sync works without an account. Manual export and import are also available.
- **Scan to PDF** optionally locates light pages on a dark background. Review the result before sharing. Cropping assumes an upright page and does not correct perspective.
- **Quick tour** introduces common actions. Reopen it from **What's new**. Supported launchers provide shortcuts for Merge PDF, Scan to PDF, Compress image and Calculator.

## Quick start

- Press **Ctrl + K** or **⌘ + K**, type a tool name, move with the arrow keys and press Enter. Use **/** for dashboard search.
- Drag a PDF or photo onto the dashboard, paste a clipboard image or choose **Open files** to find compatible tools. On supported devices the installed app can receive files from the system share sheet. Incoming files expire after one minute if Orbit has not received them.
- Choose **Compress image** and export WebP. Under **Continue with**, choose **Convert to JPG**, then **Watermark image**. A single supported output transfers directly to the next tool. ZIP archives are not passed between tools.
- WebP batches on supported browsers show progress and allow pausing between photos, resuming or canceling. Closing a tool discards the active job. There is no background processing after closing the app.
- In **Customize**, select compact cards, show every tool, hide recents or enable vibration where available. English, Bengali and Hindi cover the dashboard, tool names, all 65 tool descriptions, cloud controls and quick tour. Many labels and instructions are translated. Some descriptions, settings and status messages remain in English.
- **History** lists export metadata for up to seven days, with a shared limit of 60 recent tool and export entries. It does not keep original filenames, file contents or download links. Clear history manually or enable private mode to clear it and stop new activity records and diagnostic counts. Favorites, settings, expenses and alarms are separate.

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

The animated intro plays on every launch and refresh in the browser and installed app. It finishes automatically and respects the device’s reduced motion setting.

## Try it

- **PDF → Organize PDF** — add several documents, move files up or down, then enter a sequence such as `3,1,5-7`. Only selected pages appear in the output.
- **Images → Blur face** — check the automatic selections, drag over missed faces and preview the result before downloading.
- **Calculators → Scientific calculator** — enter `sin(30)+2^3` in degree mode. The expected result is **8.5**.
- **Clock → Timer** — set hours, minutes and seconds. Keep Orbit open and the device awake for timely sound alerts.

## Processing and privacy

Read the [privacy notice](https://orbit-toolbox-eight.vercel.app/privacy/) and [terms](https://orbit-toolbox-eight.vercel.app/terms/). Optional diagnostics send only launch and error categories to the Orbit endpoint. Reporting is disabled by default. Private mode stops activity records and pauses the queue after the current file. It does not erase saved queue items.

Ordinary file operations run in the browser. No Orbit account or application database is required. Local file selections are limited to 50 MB per operation. High-resolution files and long documents may still exceed device memory.

- **Storage** — favorites, theme, expenses and time settings stay in browser storage. The Expense Tracker saves the previous list before every edit so you can restore one change, including a deletion. This copy stays on the same device. Clearing site data removes all local copies. Optional password history lasts only until you close PassForge.
- **Offline** — the service worker caches the application and core tools. Full Office conversion, vision models and media conversion load additional assets on demand. The Office engine alone downloads approximately 78 MB.
- **Network services** — the production weather service receives the city you enter and queries Open-Meteo, video metadata uses YouTube oEmbed, and Site Monitor contacts the supplied address. Any HTTP response can count as reachable. Browser permissions and cross-origin restrictions apply.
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
| `jobs.ts`, `job-worker.ts` | Persistent batch queue and document and image processing |
| `preferences.ts`, `strings.ts` | Theme, ordering, shortcuts, preference transfer and interface translations |
| `registry.ts`, `site.cjs` | Shared tool registry, static tool guides, structured data, sitemap and notices |
| `hub.ts`, `language.ts`, `activity.ts` | Command palette, file routing, dashboard preferences, translations and local activity |
| `main.ts`, `catalog.ts`, `launch.ts` | Dashboard, category filters, saved tools, app installation and launch animation |
| `workspace.ts`, `tools.ts` | Shared file queue, downloads, dialog cleanup and original utilities |
| `pdf.ts`, `pages.ts`, `edit.ts`, `read.ts`, `archive.ts`, `office.ts` | PDF rendering, transformations, editing, extraction, archival and Office conversion |
| `image.ts`, `vision.ts`, `media.ts`, `web.ts` | Canvas operations, MediaPipe, FFmpeg, HTML rendering and capture |
| `pair.ts`, `time.ts`, `calculate.ts` | Device pairing, clocks and expression parsing |
| `prepare.cjs`, `cache.cjs`, `public/` | Local assets, WebAssembly, service worker generation, styles and PWA manifest |

## Runtime behavior

Search waits for a 150 ms pause. The dashboard defers PDF processing code until needed. Compress image defaults to WebP and queues photos one at a time in a Web Worker on supported browsers. Closing the tool stops the worker. JPEG remains available.

### Forecast service

Production runs `api/weather.mjs` as a Vercel function. Send a JSON POST to `/api/weather` with a city and an optional page number from 1 through 3. Pages contain up to five days. Fetching the first page requests the city coordinates once and the complete forecast once. Concurrent requests for the same location share that work on a warm instance. The local Python server uses the original direct five-day forecast fallback.

- Forecasts expire after ten minutes. Missing cities expire after one minute. Requests time out after 8.5 seconds upstream. Four consecutive failures pause new upstream calls on that instance for 30 seconds.
- Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in server-side Vercel environment variables and redeploy for shared Redis caching and rate limits. Without Redis, the cache and 30 requests per IP per minute limit apply independently on each warm instance. The service does not require sticky sessions.
- OpenTelemetry spans go to structured runtime logs. Filter by `weather.request` for duration, status, trace ID and cache outcome. The p95 covers the last 100 requests on that instance. For a global percentile aggregate raw durations across instances. The application logger omits IP addresses and search terms.
- Orbit has no login, SQL store, session cookies or remote user-data writes. PassForge generates passwords locally. It does not store account credentials.

## Private sync storage

Connect a **private** Vercel Blob store to the project to supply `BLOB_READ_WRITE_TOKEN`. Keep the token server-side. Each device uses Web Crypto to encrypt a compact allowlist of preferences with AES-GCM. The client keeps the randomly generated key and sends a derived identifier. Conditional writes prevent stale versions from silently overwriting a newer copy. Production builds use a short-lived random test record to check storage. Local tests use a mock store.

## Verification and deployment

`npm test` checks TypeScript, calculator behavior, catalog counts, API pagination, cache behavior, rate limits, provider outages and rollback decisions. External services are mocked. The Chromium smoke suite opens all 65 tools and tests queue recovery. After building, install Python Playwright and Chromium and run `python smoke.py` and `python sync_smoke.py` for browser integration checks. For browser smoke testing, verify offline reload, a three-page PDF split, an image export, a short countdown and the intro on both web and installed app reloads.

Vercel uses `vercel.json` to install dependencies, build with esbuild and serve `dist/`. Other hosts need an equivalent weather route and should serve the build at the domain root over HTTPS with the same headers.

The GitHub Actions workflow checks pushes to main and pull requests in Chromium, Firefox and WebKit. The release job runs only on main when the repository variable `ORBIT_AUTO_DEPLOY` is `true`. Configure repository variables `VERCEL_TEAM_ID` and `VERCEL_PROJECT_ID` plus the Actions secret `VERCEL_TOKEN` before enabling it. Keep credentials out of source control. Deployment uses the existing Orbit project and runs a health check that can request rollback.

For standalone post-deploy checks, run `node release-check.mjs` in trusted release automation with `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID`, `DEPLOYMENT_ID` and `PREVIOUS_DEPLOYMENT_ID` set by the release system. The check probes the shell, JavaScript and weather validation route. After three failures it verifies the previous target and rechecks the current production ID before requesting a rollback. This command requires separate CI configuration.

Built by [Soma Roy](https://github.com/somaroyy97-spec).
