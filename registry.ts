import { extra } from "./catalog";
import {
  KeyRound,
  FolderOpen,
  Wallet,
  CloudSun,
  Play,
  FileText,
  Activity,
  ClipboardCheck,
  Hand,
  MessagesSquare,
} from "lucide";
export const tools: [string, number, string, any, string][] = [
  [
    "PassForge",
    1,
    "Generate strong passwords with custom rules.",
    KeyRound,
    "#7345ed",
  ],
  [
    "File Organizer",
    2,
    "Sort files by type and spot duplicate copies.",
    FolderOpen,
    "#2285f2",
  ],
  [
    "Expense Tracker",
    3,
    "Log expenses and track your spending in ₹.",
    Wallet,
    "#0aa881",
  ],
  [
    "Weather",
    4,
    "Check local conditions and a five-day forecast.",
    CloudSun,
    "#f18a13",
  ],
  [
    "YouTube Insights",
    4,
    "Find video details, channel and thumbnail.",
    Play,
    "#ee394e",
  ],
  [
    "PDF Toolkit",
    2,
    "Merge PDFs or extract the pages you need.",
    FileText,
    "#db4a9c",
  ],
  [
    "Site Monitor",
    4,
    "Check a website’s reachability over time.",
    Activity,
    "#128dae",
  ],
  [
    "Résumé Match",
    5,
    "Compare résumé keywords with a job listing.",
    ClipboardCheck,
    "#5765ee",
  ],
  [
    "Gesture Control",
    5,
    "Move your hand to change slides on camera.",
    Hand,
    "#e86935",
  ],
  [
    "Document Q&A",
    5,
    "Find relevant passages in a PDF or text file.",
    MessagesSquare,
    "#9646e6",
  ],
];
tools.push(...extra);

export const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
