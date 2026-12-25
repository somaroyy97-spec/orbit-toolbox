import {
  FilePlus2,
  Scissors,
  Archive,
  FileText,
  Presentation,
  Table2,
  PenTool,
  Image,
  Signature,
  Stamp,
  RotateCw,
  Globe,
  Lock,
  LockOpen,
  Layers,
  Wrench,
  Hash,
  ScanLine,
  ScanText,
  Columns2,
  Eraser,
  Crop,
  ListChecks,
  AlignLeft,
  Languages,
  FileCode,
  ZoomIn,
  Sparkles,
  Smile,
  SlidersHorizontal,
  Scaling,
  RefreshCw,
  ScanFace,
  Calculator,
  ChartNoAxesCombined,
  Sigma,
  Clock3,
  AlarmClock,
  Timer,
  TimerReset,
} from "lucide";
export type Entry = [string, number, string, any, string];
export const extra: Entry[] = [];
export const group: Record<string, string> = {};
function add(
  category: number,
  section: string,
  items: [string, string, any][],
) {
  for (const [name, description, icon] of items) {
    group[name] = section;
    extra.push([name, category, description, icon, "#fb4318"]);
  }
}
add(6, "Organize", [
  ["Merge PDF", "Reorder and combine documents.", FilePlus2],
  ["Split PDF", "Extract pages or ranges into separate files.", Scissors],
  ["Organize PDF", "Rearrange, repeat, insert or remove pages.", Layers],
  ["Rotate PDF", "Turn selected pages across multiple files.", RotateCw],
  ["Crop PDF", "Trim page margins by points or selection.", Crop],
  ["Compare PDF", "View both versions and highlight differences.", Columns2],
]);
add(6, "Optimize", [
  ["Compress PDF", "Reduce image size or optimize losslessly.", Archive],
  ["Repair PDF", "Attempt to rebuild a damaged PDF structure.", Wrench],
  ["PDF to PDF/A", "Create a flattened archival PDF/A-2b candidate.", Archive],
  ["OCR PDF", "Add searchable English text to scans.", ScanText],
]);
add(6, "Convert", [
  ["PDF to Word", "Export editable text to DOCX.", FileText],
  [
    "PDF to PowerPoint",
    "Create editable PPTX slides from page text.",
    Presentation,
  ],
  ["PDF to Excel", "Extract rows and columns into XLSX.", Table2],
  ["Word to PDF", "Reflow DOCX text into printable pages.", FileText],
  [
    "PowerPoint to PDF",
    "Convert PPTX slide text into PDF pages.",
    Presentation,
  ],
  ["Excel to PDF", "Create a PDF of worksheet values.", Table2],
  ["PDF to JPG", "Render pages or extract embedded photos.", Image],
  ["JPG to PDF", "Set paper, margins and orientation.", Image],
  ["HTML to PDF", "Print a URL or render pasted HTML.", Globe],
  ["Scan to PDF", "Capture pages with your phone camera.", ScanLine],
  ["PDF to Markdown", "Extract headings, links and readable text.", FileCode],
]);
add(6, "Edit", [
  ["Edit PDF", "Draw, place text, boxes and images on pages.", PenTool],
  ["Watermark PDF", "Apply an image or translucent text.", Stamp],
  ["Page numbers", "Choose numbering, font and placement.", Hash],
  ["PDF Forms", "Inspect, fill or create interactive fields.", ListChecks],
]);
add(6, "Security", [
  ["Sign PDF", "Draw a signature or draft an email request.", Signature],
  ["Protect PDF", "Encrypt a document with a password.", Lock],
  [
    "Unlock PDF",
    "Open with your current password and export a copy.",
    LockOpen,
  ],
  ["Redact PDF", "Permanently mask areas on flattened pages.", Eraser],
]);
add(6, "Reading", [
  ["AI Summarizer", "Summarize PDFs or pasted text on device.", AlignLeft],
  [
    "Translate PDF",
    "Translate extracted text in supported browsers.",
    Languages,
  ],
]);
add(7, "Optimize", [
  ["Compress image", "Choose output quality for smaller photos.", Archive],
  ["Upscale image", "Enlarge with high-quality resampling.", ZoomIn],
  ["Remove background", "Cut out portraits or remove a solid color.", Sparkles],
]);
add(7, "Create", [
  ["Meme generator", "Add bold top and bottom captions.", Smile],
  ["Photo editor", "Adjust brightness, contrast and color.", SlidersHorizontal],
]);
add(7, "Modify", [
  ["Resize image", "Set dimensions and preserve proportions.", Scaling],
  ["Crop image", "Drag out a crop on the preview.", Crop],
  ["Rotate image", "Rotate and flip your pictures.", RotateCw],
]);
add(7, "Convert", [
  ["Convert to JPG", "Turn browser-readable images into JPEG.", RefreshCw],
  ["Convert from JPG", "Export PNG or WebP images.", RefreshCw],
  ["HTML to image", "Capture a tab or render pasted markup.", Globe],
]);
add(7, "Security", [
  ["Watermark image", "Stamp photos with a label or logo.", Stamp],
  ["Blur face", "Detect faces or drag to blur regions.", ScanFace],
]);
add(8, "Calculate", [
  ["Calculator", "Everyday arithmetic, memory and history.", Calculator],
  [
    "Scientific calculator",
    "Trig, powers, logs, factorials and constants.",
    Sigma,
  ],
  [
    "Business calculator",
    "GST, EMI, margins, interest and more.",
    ChartNoAxesCombined,
  ],
]);
add(9, "Time", [
  ["World clock", "Compare time zones, dates and local time.", Clock3],
  ["Alarm clock", "Schedule alarms with labels and snooze.", AlarmClock],
  ["Timer", "Count down and ring when time is up.", Timer],
  ["Stopwatch", "Track elapsed time and record laps.", TimerReset],
]);
add(10, "Media", [
  [
    "Social downloads",
    "Instagram reels, YouTube Shorts and other social media exports.",
    Globe,
  ],
  [
    "Direct media download",
    "Save an authorized MP3 or MP4 file URL.",
    RefreshCw,
  ],
  [
    "Convert to MP3",
    "Extract audio from your own media files.",
    SlidersHorizontal,
  ],
  [
    "Convert to MP4",
    "Convert your videos to H.264 with AAC audio.",
    Presentation,
  ],
]);
