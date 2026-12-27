const fs = require("node:fs"),
  path = require("node:path");
const source = require("esbuild").buildSync({
  entryPoints: ["registry.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
}).outputFiles[0].text;
const bundle = { exports: {} };
new Function("exports", "module", "require", source)(
  bundle.exports,
  bundle,
  require,
);
const out = bundle.exports;
const { tools, slug } = out,
  origin = "https://orbit-toolbox-eight.vercel.app",
  urls = ["/"];
if (tools.length !== 65 || new Set(tools.map((t) => slug(t[0]))).size !== 65)
  throw Error("Tool route collision");
function escape(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}
function page(route, name, desc, html, schema) {
  const dir = path.join("dist", route);
  fs.mkdirSync(dir, { recursive: true });
  urls.push(route);
  fs.writeFileSync(
    path.join(dir, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)} · Orbit</title><meta name="description" content="${escape(desc)}"><link rel="canonical" href="${origin + route}"><link rel="icon" href="/orbit-32.png"><link rel="stylesheet" href="/style.css">${schema ? '<script type="application/ld+json">' + JSON.stringify(schema) + "</script>" : ""}</head><body><main class="guide"><a href="/"><img src="/nav.webp" width="39" height="39" alt="">Orbit</a><h1>${escape(name)}</h1><p>${escape(desc)}</p>${html}<footer><a href="/tools/">All tools</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></footer></main></body></html>`,
  );
}
const link = ([name]) =>
  '<a href="/tools/' + slug(name) + '/">' + escape(name) + "</a>";
const tips = [
  "",
  "Generate a password locally and copy it to your password manager. Close the tool to clear the in-memory history.",
  "Choose files from your device. Check the list before exporting a new copy.",
  "Enter amounts in rupees. The expense list is stored in this browser.",
  "This tool needs internet access. Review the service details in the privacy notice.",
  "Check the input and review the result before relying on it.",
  "Start with a copy of your document. Check the page order, formatting and legibility before replacing an original.",
  "For best quality, start from the original image and check the preview before exporting.",
  "Enter your figures and verify units and rounding before using the result.",
  "Keep Orbit open and your device awake for time alerts.",
  "Use only material you have permission to process. Large files can require a high-memory device.",
];
for (const [name, g, desc] of tools) {
  const route = "/tools/" + slug(name) + "/";
  page(
    route,
    name,
    desc,
    '<a class="primary" href="/?tool=' +
      slug(name) +
      '">Open ' +
      escape(name) +
      " ↗</a><h2>Getting started</h2><p>" +
      tips[g] +
      '</p><h2>Related tools</h2><div class="directory">' +
      tools
        .filter((t) => t[1] === g && t[0] !== name)
        .slice(0, 5)
        .map(link)
        .join("") +
      "</div>",
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name,
      url: origin + route,
      description: desc,
      operatingSystem: "Web",
      applicationCategory: "UtilitiesApplication",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
  );
}
page(
  "/tools/",
  "Tool directory",
  "Browse all 65 tools or press Ctrl + K on the dashboard to search.",
  '<div class="directory">' + tools.map(link).join("") + "</div>",
);
page(
  "/privacy/",
  "Privacy",
  "Orbit processes ordinary document and image tasks on your device.",
  '<h2>Files and settings</h2><p>Preferences, recent tools, export metadata, expenses and alarms use browser storage. Private mode clears recent activity and stops recording new activity and diagnostics. It does not erase expenses, alarms or favorites. Adding a job to the batch queue saves its input and output in this browser until you remove it or clear site data. Optional cloud sync stores an encrypted copy of your dashboard preferences in private Vercel storage until deleted. Anyone with the sync code can access or delete those preferences. Disconnecting removes the local code only. Manual backups go to the destination you select.</p><h2>Network access</h2><p>Vercel hosts Orbit and handles network requests. Weather sends a city to the Orbit server and Open-Meteo. YouTube metadata, direct downloads and site checks contact external services. Optional device pairing uses PeerJS signaling and sends files to the paired device. Only share invitations privately.</p><h2>Optional diagnostics</h2><p>When enabled, Orbit sends launch and error categories to the hosting service. Application event logs exclude file contents, names, searches and user identifiers. Hosting infrastructure can process request metadata including IP addresses. You can disable reporting in Customize.</p><p><a href="https://github.com/somaroyy97-spec/orbit-toolbox/issues">Report an issue without personal information</a></p>',
);
page(
  "/terms/",
  "Terms of use",
  "Use Orbit only for files, media and services you are authorized to access.",
  "<h2>Review your output</h2><p>Keep original files. Conversions, OCR, translations, summaries, calculations and time alerts can be inaccurate or incomplete. Check important outputs independently. Visual signatures are drawings without an identity verification service.</p><h2>Responsible use</h2><p>Respect copyright, privacy and third-party service terms. Do not use Orbit to disrupt services, obtain unauthorized access or distribute harmful content. Use site monitoring only on authorized destinations.</p><h2>Availability</h2><p>Features depend on browser capabilities, device storage and external services. Files saved in the browser can be lost if site data is removed. Export copies you need to keep.</p>",
);
fs.writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((u) => "<url><loc>" + origin + u + "</loc></url>").join("") +
    "</urlset>",
);
fs.writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
);
