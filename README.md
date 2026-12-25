# Orbit · Personal Toolbox

[Open Orbit](https://orbit-toolbox-eight.vercel.app) · [Mobile preview](docs/mobile.png) · [Run locally](#run-locally)

Orbit brings ten everyday utilities into one installable web app. Organize a folder, extract pages from a PDF, or compare a résumé with a job description without uploading your documents. Search with `/` and star the tools you use most.

![Orbit desktop dashboard showing search, category filters and the first six utilities](docs/desktop.png)

<details>
<summary>View the mobile layout</summary>

<img src="docs/mobile.png" width="320" alt="Orbit dashboard with mobile navigation, search and stacked tool cards">

</details>

## Tools

| Category | Tool | What it does |
| --- | --- | --- |
| Security | PassForge | Generates 12–64 character passwords with the browser’s cryptographic random number generator. |
| Files | File Organizer | Groups copies by type in a ZIP and flags duplicates using SHA-256. Originals stay untouched. |
| Files | PDF Toolkit | Merges PDFs or exports selected pages in the order you specify. |
| Productivity | Expense Tracker | Records expenses in Indian rupees and calculates a running total. |
| Web | Weather | Looks up a city and displays current conditions and a five-day forecast from Open-Meteo. |
| Web | YouTube Insights | Retrieves a public video’s title, channel and thumbnail through YouTube oEmbed. |
| Web | Site Monitor | Checks HTTPS reachability every minute while the tool is open. HTTP error responses can still count as reachable. |
| Smart tools | Résumé Match | Compares job description keywords against a résumé and lists matches and gaps. |
| Smart tools | Gesture Control | Uses camera motion on either side of the frame to navigate text slides. |
| Smart tools | Document Q&A | Ranks passages from a text file, selectable-text PDF or pasted content by keyword overlap. |

## Install and use offline

Open the [live app](https://orbit-toolbox-eight.vercel.app) while connected and let the first load finish. Select **Install app** in a supported browser. On iOS, open Safari and choose **Share → Add to Home Screen**.

The service worker caches the application and its local assets. Weather, YouTube Insights and Site Monitor require a network connection. Browser permissions, background throttling and cross-origin restrictions can affect live checks.

## Privacy and limits

- File operations run in the browser with a 50 MB limit per selection. Scanned PDFs require OCR before text analysis.
- Résumé Match and Document Q&A use local keyword matching. Coverage scores measure shared words only.
- Favorites, expenses and theme preferences stay in local storage. Clearing site data removes them. Optional password history lasts until the tool closes. Clipboard contents are managed separately by the device.
- Gesture Control requires camera permission. Frames are processed locally. Background movement can trigger a slide change.
- Online tools send the city, video link or site request to the corresponding service.

## Run locally

Use Node.js 24 with npm. Python 3 provides a convenient static server for the compiled app.

```sh
git clone https://github.com/somaroyy97-spec/orbit-toolbox.git
cd orbit-toolbox
npm ci
npm test
npm run build
python -m http.server 8080 --directory dist --bind 127.0.0.1
```

Open [localhost:8080](http://localhost:8080). On Windows, use `py` if `python` is unavailable. No API keys or database are required. Rebuild after changing the source. If an older service worker is active, refresh after it updates.

## Engineering notes

| File | Responsibility |
| --- | --- |
| `main.ts` | Dashboard, filtering, favorites, theme and PWA installation |
| `tools.ts` | Utility logic, file processing, permissions and network requests |
| `launch.ts` | Skippable intro, replay and reduced-motion handling |
| `public/` | HTML, CSS, app icons and web manifest |
| `prepare.cjs` | Copies assets, Manrope font and PDF.js worker into a clean build directory |
| `cache.cjs` | Generates the service worker with a cache version derived from build contents |

TypeScript and esbuild produce a static site. Lucide supplies the interface icons, pdf-lib edits PDFs, PDF.js extracts text, and fflate writes ZIP archives.

### Verification

`npm test` runs the TypeScript checker. For a browser smoke test, load the dashboard, filter by **Files**, star a tool and reload. Confirm the favorite remains. Switch the browser offline, reload again and generate a password with PassForge.

### Deployment

Import the repository into Vercel with the project root set to the repository root. The included `vercel.json` runs `npm ci` and `npm run build`, then serves `dist/`. Other static hosts should serve the build at the domain root over HTTPS.

Built by [Soma Roy](https://github.com/somaroyy97-spec).
