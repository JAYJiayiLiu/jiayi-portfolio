import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ARCHITECTURE_PROJECTS,
  ABOUT_ME_CV_IMAGES,
  ABOUT_ME_PROFILE_IMAGE,
  BEIJING_14_PHOTOGRAPHY_IMAGE,
  BRANDING_PROJECTS,
  CERTIFICATE_IMAGES,
  COMPETITION_PROJECTS,
  DRAWING_HERO_IMAGES,
  DRAWING_PROJECTS,
  MARKETING_PROJECTS,
  PHOTOGRAPHY_PROJECTS,
  type PortfolioProjectContent,
} from "./portfolioContentData";
import { LazyAssetImage } from "./components/LazyAssetImage";
import { PdfDocumentPreview } from "./components/PdfDocumentPreview";

// Seeded pseudo-random — deterministic per object so values never drift on re-render
function prng(seed: number, slot: number) {
  const s = Math.sin(seed * 127.1 + slot * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// 8 cluster anchor points (px offset from viewport centre), one per octant
const CLUSTER_OFFSETS = [
  { x:    0, y: -210 }, // 0  top
  { x:  260, y: -165 }, // 1  top-right
  { x:  385, y:    0 }, // 2  right
  { x:  260, y:  165 }, // 3  bottom-right
  { x:    0, y:  210 }, // 4  bottom
  { x: -260, y:  165 }, // 5  bottom-left
  { x: -385, y:    0 }, // 6  left
  { x: -260, y: -165 }, // 7  top-left
];

// Map each object's home position to the nearest octant cluster
function assignCluster(x: number, y: number): number {
  const angle = Math.atan2(y - 50, x - 50) * (180 / Math.PI);
  return Math.floor(((angle + 90 + 360) % 360) / 45) % 8;
}

// Per-object spread overrides — deliberately position specific objects within their cluster
const CUSTOM_SPREAD: Record<number, { x: number; y: number }> = {
  2:  { x: -45, y: -30 }, // ABOUT ME polaroid — sits just right of the behind-star, covers half of it
  3:  { x: -85, y: -55 }, // ABOUT ME star — upper-left, rendered behind polaroid
  27: { x:  35, y: -40 }, // ABOUT ME cherry — pulled closer to image centre
  38: { x: -20, y:  35 }, // ABOUT ME star — pulled closer to image centre
};

const CUSTOM_CLUSTER_TARGET: Record<number, number> = {
  23: 5, // lower-left hand-sketch card clusters into PHOTOGRAPHY
};

const CUSTOM_IMAGE_SOURCE_TARGET: Record<number, string> = {
  23: "MOROCO 2022",
};

// ── portfolio data ────────────────────────────────────────────────────────────

interface Project { title: string; year: string; tag: string; img: string; }
interface Category { id: number; label: string; title: string; subtitle: string; projects: Project[]; }

const PORTFOLIO: Category[] = [
  {
    id: 0, label: "ARCHITECTURE", title: "Architecture", subtitle: "Space & Environments",
    projects: [
      { title: "Void Studio",       year: "2024", tag: "Interior",     img: "1622915895300-b091980ef0c3" },
      { title: "Threshold House",   year: "2024", tag: "Architecture", img: "1705909772639-69d68969ab00" },
      { title: "Grid Pavilion",     year: "2023", tag: "Installation", img: "1604578762246-41134e37f9cc" },
      { title: "Light Well No. 3",  year: "2023", tag: "Interior",     img: "1554104707-a76b270e4bbb"   },
    ],
  },
  {
    id: 1, label: "COMPETITION", title: "Competition", subtitle: "Awards & Entries",
    projects: [
      { title: "Forma Studio",   year: "2024", tag: "Identity",   img: "1760386129108-d17b9cdfc4fa" },
      { title: "Arc Collective", year: "2024", tag: "Branding",   img: "1772479918263-6a140e376026" },
      { title: "Mute Press",     year: "2023", tag: "Typography", img: "1758813531001-3af022b8f449" },
      { title: "Vessel Co.",     year: "2023", tag: "Packaging",  img: "1769984867572-10dea95bd4f1" },
    ],
  },
  {
    id: 2, label: "BRANDING", title: "Branding", subtitle: "Identity & Visual Systems",
    projects: [
      { title: "Modular Chair",   year: "2024", tag: "Furniture",  img: "1554104707-a76b270e4bbb"   },
      { title: "Carry System",    year: "2024", tag: "Industrial", img: "1769151174211-a1b2d41117bd" },
      { title: "Desk Tool Set",   year: "2023", tag: "Objects",    img: "1764740109279-c7a8abd78821" },
      { title: "Minimal Vessel",  year: "2023", tag: "Ceramics",   img: "1617360547704-3da8b5363369" },
    ],
  },
  {
    id: 3, label: "CERTIFICATE", title: "Certificate", subtitle: "Awards & Certificates",
    projects: [
      { title: "Atlas Dashboard", year: "2024", tag: "Dashboard", img: "1522542550221-31fd19575a2d" },
      { title: "Fold Mobile App", year: "2024", tag: "Mobile",    img: "1674515513957-bc5b9c5ee367" },
      { title: "Grid CMS",        year: "2023", tag: "Web App",   img: "1561123760-0b8467594a63"   },
      { title: "Signal OS",       year: "2023", tag: "Interface", img: "1576153192396-180ecef2a715" },
    ],
  },
  {
    id: 4, label: "MARKETING", title: "Marketing", subtitle: "Campaigns & Communication",
    projects: [
      { title: "Fold Title Seq.", year: "2024", tag: "Film",      img: "1632059368252-be6d65abc4e2" },
      { title: "Matter Reel",     year: "2024", tag: "Animation", img: "1634696684126-462b1a767e22" },
      { title: "Arc Opener",      year: "2023", tag: "Broadcast", img: "1683818051102-dd1199d163b9" },
      { title: "Type Studies",    year: "2023", tag: "Kinetic",   img: "1600132806608-231446b2e7af" },
    ],
  },
  {
    id: 5, label: "PHOTOGRAPHY", title: "Photography", subtitle: "Image & Visual Stories",
    projects: [
      { title: "Form Annual",     year: "2024", tag: "Annual Report", img: "1600428610161-e98636332e98" },
      { title: "Grid Magazine",   year: "2024", tag: "Magazine",      img: "1742415106102-77bbfe14b872" },
      { title: "Process Book",    year: "2023", tag: "Book Design",   img: "1712696779652-dfca8766c5f8" },
      { title: "Type Specimen",   year: "2023", tag: "Typography",    img: "1586868538513-51335a0c5337" },
    ],
  },
  {
    id: 6, label: "DRAWING", title: "Drawing", subtitle: "Sketches & Illustration",
    projects: [
      { title: "Future Mobility",  year: "2024", tag: "Research",    img: "1769152683420-f4eff91cb30b" },
      { title: "Urban Grid Study", year: "2024", tag: "Urban Design", img: "1760894852056-c62d3b884793" },
      { title: "Material Atlas",   year: "2023", tag: "Systems",      img: "1721244654394-36a7bc2da288" },
      { title: "Interaction Audit",year: "2023", tag: "Strategy",     img: "1629752187687-3d3c7ea3a21b" },
    ],
  },
  {
    id: 7, label: "ABOUT ME", title: "About Me", subtitle: "Background & Practice",
    projects: [
      { title: "Sketch Studies",    year: "2024", tag: "Drawing",        img: "1542621334-a254cf47733d"   },
      { title: "Model Series",      year: "2024", tag: "Physical Model",  img: "1769151174211-a1b2d41117bd" },
      { title: "Blueprint Archive", year: "2023", tag: "Technical",       img: "1610650394144-a778795cf585" },
      { title: "Workshop Notes",    year: "2023", tag: "Process",         img: "1599420186985-5c3d1a038e84" },
    ],
  },
];

type ObjKind = "notebook" | "polaroid" | "sticker";

interface Obj {
  id: number;
  kind: ObjKind;
  x: number;
  y: number;
  w: number;
  rot: number;
  depth: number;
  delay: number;
  dur: number;
  img?: string;
  sticker?: string;
  behind?: boolean; // renders beneath images in same cluster
}

const OBJECTS: Obj[] = [
  // ── top strip ──────────────────────────────────────────────────────────
  { id: 1,  kind: "notebook", x: 7,  y: 11, w: 135, rot: -8,  depth: 0.025, delay: 0.0, dur: 3.2, img: "photo-1542621334-a254cf47733d" },
  { id: 2,  kind: "polaroid", x: 20, y: 7,  w: 145, rot:  6,  depth: 0.035, delay: 0.8, dur: 4.1, img: "photo-1721244654394-36a7bc2da288" },
  { id: 3,  kind: "sticker",  x: 35, y: 9,  w: 78,  rot: 14,  depth: 0.055, delay: 1.2, dur: 2.8, sticker: "star", behind: true },
  { id: 4,  kind: "notebook", x: 50, y: 6,  w: 155, rot: -3,  depth: 0.020, delay: 0.5, dur: 3.8, img: "photo-1610650394144-a778795cf585" },
  { id: 5,  kind: "sticker",  x: 63, y: 10, w: 70,  rot: -13, depth: 0.048, delay: 1.8, dur: 3.5, sticker: "heart" },
  { id: 6,  kind: "polaroid", x: 76, y: 8,  w: 140, rot:  9,  depth: 0.030, delay: 0.3, dur: 4.5, img: "photo-1712696779652-dfca8766c5f8" },
  { id: 7,  kind: "notebook", x: 88, y: 13, w: 125, rot: -11, depth: 0.025, delay: 1.5, dur: 3.6, img: "photo-1629752187687-3d3c7ea3a21b" },
  { id: 8,  kind: "sticker",  x: 95, y: 21, w: 65,  rot: 22,  depth: 0.060, delay: 0.7, dur: 2.5, sticker: "lightning" },
  // ── left strip ─────────────────────────────────────────────────────────
  { id: 9,  kind: "polaroid", x: 5,  y: 30, w: 130, rot: -16, depth: 0.032, delay: 2.1, dur: 4.2, img: "photo-1769152683420-f4eff91cb30b" },
  { id: 10, kind: "sticker",  x: 12, y: 45, w: 88,  rot:  8,  depth: 0.045, delay: 0.9, dur: 3.0, sticker: "rainbow" },
  { id: 11, kind: "notebook", x: 5,  y: 59, w: 140, rot: 13,  depth: 0.022, delay: 1.7, dur: 3.9, img: "photo-1522542550221-31fd19575a2d" },
  { id: 12, kind: "sticker",  x: 16, y: 70, w: 74,  rot: -6,  depth: 0.052, delay: 0.4, dur: 2.7, sticker: "flower" },
  { id: 13, kind: "polaroid", x: 7,  y: 79, w: 135, rot: -9,  depth: 0.030, delay: 1.3, dur: 4.3, img: "photo-1769151174211-a1b2d41117bd" },
  { id: 14, kind: "notebook", x: 18, y: 89, w: 120, rot: 11,  depth: 0.022, delay: 2.0, dur: 3.4, img: "photo-1576153192396-180ecef2a715" },
  // ── right strip ────────────────────────────────────────────────────────
  { id: 15, kind: "notebook", x: 93, y: 35, w: 135, rot:  7,  depth: 0.028, delay: 0.6, dur: 3.7, img: "photo-1561123760-0b8467594a63" },
  { id: 16, kind: "sticker",  x: 86, y: 48, w: 82,  rot: -19, depth: 0.050, delay: 1.6, dur: 2.9, sticker: "gem" },
  { id: 17, kind: "polaroid", x: 94, y: 60, w: 140, rot: -13, depth: 0.033, delay: 0.2, dur: 4.4, img: "photo-1632059368252-be6d65abc4e2" },
  { id: 18, kind: "sticker",  x: 83, y: 71, w: 68,  rot: 24,  depth: 0.055, delay: 1.1, dur: 3.1, sticker: "flame" },
  { id: 19, kind: "notebook", x: 93, y: 81, w: 130, rot: -5,  depth: 0.025, delay: 0.8, dur: 3.8, img: "photo-1600132806608-231446b2e7af" },
  { id: 20, kind: "polaroid", x: 79, y: 91, w: 145, rot:  6,  depth: 0.035, delay: 2.2, dur: 4.0, img: "photo-1617360547704-3da8b5363369" },
  // ── bottom strip ───────────────────────────────────────────────────────
  { id: 21, kind: "sticker",  x: 5,  y: 92, w: 80,  rot: -21, depth: 0.048, delay: 1.4, dur: 3.2, sticker: "moon" },
  { id: 22, kind: "notebook", x: 30, y: 93, w: 145, rot:  8,  depth: 0.022, delay: 0.3, dur: 4.1, img: "photo-1683818051102-dd1199d163b9" },
  { id: 23, kind: "polaroid", x: 45, y: 92, w: 135, rot: -10, depth: 0.030, delay: 1.9, dur: 3.6, img: "photo-1554104707-a76b270e4bbb" },
  { id: 24, kind: "sticker",  x: 58, y: 94, w: 76,  rot: 15,  depth: 0.052, delay: 0.7, dur: 2.8, sticker: "sparkle" },
  { id: 25, kind: "notebook", x: 70, y: 93, w: 130, rot: -6,  depth: 0.024, delay: 1.6, dur: 3.9, img: "photo-1615387000571-bdcfe92eb67c" },
  // ── upper mid (flanking title) ─────────────────────────────────────────
  { id: 26, kind: "polaroid", x: 24, y: 25, w: 140, rot: -13, depth: 0.040, delay: 0.5, dur: 4.2, img: "photo-1674515513957-bc5b9c5ee367" },
  { id: 27, kind: "sticker",  x: 40, y: 29, w: 88,  rot: 11,  depth: 0.058, delay: 1.2, dur: 2.7, sticker: "cherry" },
  { id: 28, kind: "notebook", x: 62, y: 26, w: 145, rot:  5,  depth: 0.035, delay: 0.9, dur: 3.8, img: "photo-1742415106102-77bbfe14b872" },
  { id: 29, kind: "sticker",  x: 74, y: 31, w: 80,  rot: -16, depth: 0.050, delay: 1.8, dur: 3.0, sticker: "crown" },
  { id: 30, kind: "polaroid", x: 86, y: 23, w: 130, rot:  9,  depth: 0.032, delay: 0.4, dur: 4.5, img: "photo-1760894852056-c62d3b884793" },
  { id: 31, kind: "notebook", x: 17, y: 33, w: 120, rot: 19,  depth: 0.026, delay: 2.0, dur: 3.5, img: "photo-1599420186985-5c3d1a038e84" },
  // ── lower mid (flanking title) ─────────────────────────────────────────
  { id: 32, kind: "sticker",  x: 27, y: 69, w: 84,  rot: -8,  depth: 0.052, delay: 0.6, dur: 2.9, sticker: "butterfly" },
  { id: 33, kind: "polaroid", x: 40, y: 73, w: 135, rot: 11,  depth: 0.038, delay: 1.3, dur: 4.1, img: "photo-1634696684126-462b1a767e22" },
  { id: 34, kind: "notebook", x: 56, y: 71, w: 140, rot: -15, depth: 0.025, delay: 0.8, dur: 3.7, img: "photo-1600428610161-e98636332e98" },
  { id: 35, kind: "sticker",  x: 69, y: 74, w: 78,  rot: 21,  depth: 0.054, delay: 1.7, dur: 3.2, sticker: "clover" },
  { id: 36, kind: "polaroid", x: 73, y: 65, w: 130, rot: -7,  depth: 0.035, delay: 0.1, dur: 4.3, img: "photo-1586868538513-51335a0c5337" },
  { id: 37, kind: "notebook", x: 30, y: 61, w: 125, rot: 13,  depth: 0.028, delay: 2.1, dur: 3.6, img: "photo-1764740109279-c7a8abd78821" },
  // ── near-center accents ────────────────────────────────────────────────
  { id: 38, kind: "sticker",  x: 46, y: 38, w: 68,  rot: -23, depth: 0.065, delay: 0.3, dur: 2.6, sticker: "star" },
  { id: 39, kind: "polaroid", x: 53, y: 63, w: 128, rot:  7,  depth: 0.042, delay: 1.5, dur: 4.0, img: "photo-1603901622056-0a5bee231395" },
  { id: 40, kind: "sticker",  x: 37, y: 53, w: 73,  rot: 19,  depth: 0.058, delay: 1.0, dur: 3.3, sticker: "heart" },
];

// ── hand-drawn journal stickers ───────────────────────────────────────────────
// Palette: warm ink on paper — stroke #2a2721, fill #f0ede7 / #dedad3 / #b8b4ac

function StickerStar() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <polygon points="50,7 62,37 95,37 69,57 79,91 50,70 21,91 31,57 5,37 38,37"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <line x1="50" y1="16" x2="46" y2="30" stroke="#c81e1e" strokeWidth="0.9" opacity="0.3" strokeLinecap="round" />
      <line x1="75" y1="46" x2="65" y2="52" stroke="#c81e1e" strokeWidth="0.9" opacity="0.3" strokeLinecap="round" />
      <line x1="69" y1="68" x2="62" y2="62" stroke="#c81e1e" strokeWidth="0.8" opacity="0.25" strokeLinecap="round" />
    </svg>
  );
}

function StickerHeart() {
  return (
    <svg viewBox="0 0 100 90" className="w-full h-full">
      <path d="M50,78 C50,78 8,47 8,27 C8,14 18,6 29,6 C38,6 46,12 50,21 C54,12 62,6 71,6 C82,6 92,14 92,27 C92,47 50,78 50,78Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <line x1="64" y1="35" x2="74" y2="46" stroke="#c81e1e" strokeWidth="0.9" opacity="0.28" strokeLinecap="round" />
      <line x1="68" y1="30" x2="78" y2="41" stroke="#c81e1e" strokeWidth="0.9" opacity="0.22" strokeLinecap="round" />
      <line x1="60" y1="40" x2="70" y2="51" stroke="#c81e1e" strokeWidth="0.9" opacity="0.18" strokeLinecap="round" />
    </svg>
  );
}

function StickerLightning() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <polygon points="62,4 24,53 52,53 38,96 76,47 48,47"
        fill="#dedad3" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <line x1="48" y1="18" x2="43" y2="33" stroke="#c81e1e" strokeWidth="0.9" opacity="0.3" strokeLinecap="round" />
      <line x1="57" y1="58" x2="52" y2="72" stroke="#c81e1e" strokeWidth="0.9" opacity="0.25" strokeLinecap="round" />
    </svg>
  );
}

function StickerRainbow() {
  return (
    <svg viewBox="0 0 120 75" className="w-full h-full">
      <path d="M11,68 Q60,-16 109,68" fill="none" stroke="#c81e1e" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M19,68 Q60,-4 101,68" fill="none" stroke="#c81e1e" strokeWidth="2.2" strokeLinecap="round" opacity="0.62" />
      <path d="M27,68 Q60,7 93,68" fill="none" stroke="#c81e1e" strokeWidth="1.7" strokeLinecap="round" opacity="0.42" />
      <path d="M35,68 Q60,16 85,68" fill="none" stroke="#c81e1e" strokeWidth="1.3" strokeLinecap="round" opacity="0.28" />
    </svg>
  );
}

function StickerFlower() {
  const petals = [0, 60, 120, 180, 240, 300];
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {petals.map((a) => (
        <ellipse key={a}
          cx={50 + 22 * Math.cos((a * Math.PI) / 180)}
          cy={50 + 22 * Math.sin((a * Math.PI) / 180)}
          rx="10" ry="18"
          transform={`rotate(${a} ${50 + 22 * Math.cos((a * Math.PI) / 180)} ${50 + 22 * Math.sin((a * Math.PI) / 180)})`}
          fill="#f0ede7" stroke="#c81e1e" strokeWidth="1.8" />
      ))}
      <circle cx="50" cy="50" r="12" fill="#dedad3" stroke="#c81e1e" strokeWidth="2" />
      <circle cx="50" cy="50" r="5" fill="#2a2721" opacity="0.18" />
    </svg>
  );
}

function StickerGem() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <polygon points="50,8 82,33 82,67 50,92 18,67 18,33"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="50,8 82,33 50,52 18,33" fill="#dedad3" opacity="0.55" />
      <line x1="50" y1="8" x2="50" y2="52" stroke="#c81e1e" strokeWidth="1" opacity="0.22" />
      <line x1="18" y1="33" x2="82" y2="67" stroke="#c81e1e" strokeWidth="0.9" opacity="0.18" />
      <line x1="82" y1="33" x2="18" y2="67" stroke="#c81e1e" strokeWidth="0.9" opacity="0.18" />
    </svg>
  );
}

function StickerFlame() {
  return (
    <svg viewBox="0 0 100 120" className="w-full h-full">
      <path d="M50,10 C50,10 80,35 75,60 C72,76 60,82 60,82 C65,66 55,56 50,51 C44,56 33,67 38,82 C38,82 26,76 23,60 C18,34 50,10 50,10Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M50,36 C50,36 63,50 61,64 C59,73 54,76 54,76 C57,67 51,62 50,57 C48,62 43,67 46,76 C46,76 38,71 37,64 C34,50 50,36 50,36Z"
        fill="#dedad3" stroke="#c81e1e" strokeWidth="1.3" strokeLinejoin="round" opacity="0.75" />
    </svg>
  );
}

function StickerMoon() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <path d="M63,13 C41,13 23,30 23,50 C23,70 41,87 63,87 C47,81 36,67 36,50 C36,33 47,19 63,13Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="73" cy="27" r="3" fill="#2a2721" opacity="0.22" />
      <circle cx="79" cy="42" r="2" fill="#2a2721" opacity="0.16" />
      <circle cx="76" cy="14" r="1.5" fill="#2a2721" opacity="0.18" />
    </svg>
  );
}

function StickerSparkle() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <path d="M50,5 L53,44 L91,50 L53,56 L50,95 L47,56 L9,50 L47,44Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M19,14 L20.5,26 L33,27.5 L20.5,29 L19,41 L17.5,29 L5,27.5 L17.5,26Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M77,62 L78.5,74 L91,75.5 L78.5,77 L77,89 L75.5,77 L63,75.5 L75.5,74Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function StickerCherry() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <line x1="36" y1="72" x2="54" y2="27" stroke="#c81e1e" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="64" y1="72" x2="54" y2="27" stroke="#c81e1e" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M54,27 C54,27 44,13 60,8 C71,5 76,18 65,25" fill="none" stroke="#c81e1e" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="36" cy="78" r="17" fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" />
      <circle cx="64" cy="78" r="17" fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" />
      <circle cx="31" cy="72" r="4" fill="#2a2721" opacity="0.18" />
      <circle cx="60" cy="72" r="4" fill="#2a2721" opacity="0.18" />
    </svg>
  );
}

function StickerCrown() {
  return (
    <svg viewBox="0 0 120 82" className="w-full h-full">
      <polygon points="10,72 10,30 37,56 60,8 83,56 110,30 110,72"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="10" y="67" width="100" height="11" rx="2" fill="#dedad3" stroke="#c81e1e" strokeWidth="1.8" />
      <circle cx="60" cy="14" r="5" fill="#dedad3" stroke="#c81e1e" strokeWidth="1.6" />
      <circle cx="37" cy="54" r="4" fill="#dedad3" stroke="#c81e1e" strokeWidth="1.5" />
      <circle cx="83" cy="54" r="4" fill="#dedad3" stroke="#c81e1e" strokeWidth="1.5" />
    </svg>
  );
}

function StickerButterfly() {
  return (
    <svg viewBox="0 0 120 100" className="w-full h-full">
      <path d="M60,50 C60,50 18,18 13,40 C8,58 42,72 60,50Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M60,50 C60,50 102,18 107,40 C112,58 78,72 60,50Z"
        fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M60,50 C60,50 23,55 20,71 C17,83 46,87 60,64Z"
        fill="#dedad3" stroke="#c81e1e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M60,50 C60,50 97,55 100,71 C103,83 74,87 60,64Z"
        fill="#dedad3" stroke="#c81e1e" strokeWidth="2" strokeLinejoin="round" />
      <line x1="60" y1="50" x2="26" y2="34" stroke="#c81e1e" strokeWidth="0.8" opacity="0.3" />
      <line x1="60" y1="50" x2="94" y2="34" stroke="#c81e1e" strokeWidth="0.8" opacity="0.3" />
      <ellipse cx="60" cy="55" rx="3" ry="17" fill="#2a2721" opacity="0.2" />
    </svg>
  );
}

function StickerClover() {
  return (
    <svg viewBox="0 0 100 112" className="w-full h-full">
      <circle cx="50" cy="34" r="17" fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" />
      <circle cx="34" cy="50" r="17" fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" />
      <circle cx="66" cy="50" r="17" fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" />
      <circle cx="50" cy="66" r="17" fill="#f0ede7" stroke="#c81e1e" strokeWidth="2" />
      <circle cx="50" cy="50" r="10" fill="#dedad3" stroke="#c81e1e" strokeWidth="1.6" />
      <line x1="50" y1="76" x2="50" y2="106" stroke="#c81e1e" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

const STICKER_MAP: Record<string, React.ReactNode> = {
  star:       <StickerStar />,
  heart:      <StickerHeart />,
  lightning:  <StickerLightning />,
  rainbow:    <StickerRainbow />,
  flower:     <StickerFlower />,
  gem:        <StickerGem />,
  flame:      <StickerFlame />,
  moon:       <StickerMoon />,
  sparkle:    <StickerSparkle />,
  cherry:     <StickerCherry />,
  crown:      <StickerCrown />,
  butterfly:  <StickerButterfly />,
  clover:     <StickerClover />,
};

// ── renderers ─────────────────────────────────────────────────────────────────

// Shared image filter: desaturate to near-monochrome, slight sepia warmth
const IMG_FILTER = "grayscale(88%) contrast(1.06) brightness(1.02) sepia(7%)";

const HERO_CLUSTER_IMAGE_POOLS: Partial<Record<number, string[]>> = {
  0: ARCHITECTURE_PROJECTS.map((project) => project.cover.url),
  1: COMPETITION_PROJECTS.map((project) => project.cover.url),
  2: BRANDING_PROJECTS.map((project) => project.cover.url),
  3: CERTIFICATE_IMAGES.length > 0 ? CERTIFICATE_IMAGES.map((image) => image.url) : undefined,
  4: MARKETING_PROJECTS.map((project) => project.cover.url),
  5: PHOTOGRAPHY_PROJECTS.map((project) =>
    project.cover.title === "IMG_9389" && BEIJING_14_PHOTOGRAPHY_IMAGE
      ? BEIJING_14_PHOTOGRAPHY_IMAGE
      : project.cover.url,
  ),
  6:
    DRAWING_HERO_IMAGES.length > 0
      ? DRAWING_HERO_IMAGES.map((image) => image.url)
      : DRAWING_PROJECTS.map((project) => project.cover.url),
  7: ABOUT_ME_PROFILE_IMAGE ? [ABOUT_ME_PROFILE_IMAGE.url] : undefined,
};

const HERO_CLUSTER_OBJECT_ORDER = new Map(
  Object.entries(
    OBJECTS.filter((obj) => obj.kind !== "sticker").reduce<Record<number, number[]>>(
      (groups, obj) => {
        const clusterId = assignCluster(obj.x, obj.y);
        groups[clusterId] ??= [];
        groups[clusterId].push(obj.id);
        return groups;
      },
      {},
    ),
  ).map(([clusterId, ids]) => [Number(clusterId), ids.sort((a, b) => a - b)]),
);

function getFallbackUnsplashSrc(img: string | undefined, width: number, height: number) {
  return `https://images.unsplash.com/photo-${img?.replace("photo-", "")}?w=${width}&h=${height}&fit=crop&auto=format`;
}

function getClusterImageSrc(obj: Obj, clusterId: number, width: number, height: number) {
  const customProjectTitle = CUSTOM_IMAGE_SOURCE_TARGET[obj.id];
  if (customProjectTitle) {
    const customProjectImage = PHOTOGRAPHY_PROJECTS.find(
      (project) => project.title === customProjectTitle,
    )?.cover.url;

    if (customProjectImage) {
      return customProjectImage;
    }
  }

  const localPool = HERO_CLUSTER_IMAGE_POOLS[clusterId];
  if (localPool && localPool.length > 0) {
    const orderedIds = HERO_CLUSTER_OBJECT_ORDER.get(clusterId) ?? [];
    const objectIndex = Math.max(0, orderedIds.indexOf(obj.id));
    return localPool[objectIndex % localPool.length];
  }

  return getFallbackUnsplashSrc(obj.img, width, height);
}

function NotebookItem({
  obj,
  clusterId,
}: {
  obj: Obj;
  clusterId: number;
}) {
  const imageSrc = getClusterImageSrc(obj, clusterId, obj.w * 2, Math.round(obj.w * 1.44));
  const loadDelayMs = 80 + ((obj.id * 73) % 700);

  return (
    <div
      className="overflow-hidden rounded-sm bg-stone-200"
      style={{
        width: obj.w,
        height: Math.round(obj.w * 0.72),
        boxShadow: "2px 3px 10px rgba(42,39,33,0.18)",
      }}
    >
      <LazyAssetImage
        src={imageSrc}
        alt="notebook"
        className="w-full h-full object-cover"
        style={{ filter: IMG_FILTER }}
        draggable={false}
        delayMs={loadDelayMs}
        loading="lazy"
      />
    </div>
  );
}

function PolaroidItem({
  obj,
  clusterId,
}: {
  obj: Obj;
  clusterId: number;
}) {
  const imgW = obj.w - 14;
  const imgH = Math.round(imgW * 0.88);
  const imageSrc = getClusterImageSrc(obj, clusterId, imgW * 2, imgH * 2);
  const loadDelayMs = 80 + ((obj.id * 73) % 700);

  return (
    <div
      style={{
        width: obj.w,
        background: "#f5f2ed",
        padding: "7px 7px 26px 7px",
        boxShadow: "2px 4px 14px rgba(42,39,33,0.16)",
      }}
    >
      <div className="overflow-hidden bg-stone-200" style={{ width: imgW, height: imgH }}>
        <LazyAssetImage
          src={imageSrc}
          alt="polaroid"
          className="w-full h-full object-cover"
          style={{ filter: IMG_FILTER }}
          draggable={false}
          delayMs={loadDelayMs}
          loading="lazy"
        />
      </div>
    </div>
  );
}

function StickerItem({ obj }: { obj: Obj }) {
  return (
    <div style={{ width: obj.w, height: obj.w }}>
      {STICKER_MAP[obj.sticker ?? "star"]}
    </div>
  );
}

function FloatingObj({
  obj, mx, my, isHovering, scrollProgress,
}: {
  obj: Obj;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  isHovering: boolean;
  scrollProgress: MotionValue<number>;
}) {
  const sourceClusterId = useMemo(() => assignCluster(obj.x, obj.y), [obj.x, obj.y]);
  const clusterId = CUSTOM_CLUSTER_TARGET[obj.id] ?? sourceClusterId;

  // Per-object seeded float amplitudes
  const yAmp = 7   + prng(obj.id, 0) * 11;
  const xAmp = 2   + prng(obj.id, 1) * 6;
  const rAmp = 0.6 + prng(obj.id, 2) * 2.2;
  const durY = obj.dur;
  const durX = obj.dur * (1.27 + prng(obj.id, 3) * 0.46);
  const durR = obj.dur * (1.54 + prng(obj.id, 4) * 0.38);

  // Slight per-object scatter — use explicit override if defined, else seeded random
  const _cs = CUSTOM_SPREAD[obj.id];
  const spreadX = _cs ? _cs.x : (prng(obj.id, 5) - 0.5) * 72;
  const spreadY = _cs ? _cs.y : (prng(obj.id, 6) - 0.5) * 60;

  // Pixel offset: object home → cluster anchor (recomputed on each render; cheap)
  const W = window.innerWidth;
  const H = window.innerHeight;
  const clusterDX = W / 2 + CLUSTER_OFFSETS[clusterId].x + spreadX - (obj.x / 100) * W;
  const clusterDY = H / 2 + CLUSTER_OFFSETS[clusterId].y + spreadY - (obj.y / 100) * H;

  // Stagger: clusters pull in sequence, objects within a cluster slightly offset
  const stagger = isHovering
    ? clusterId * 0.045 + prng(obj.id, 7) * 0.09
    : 0;

  // Each object settles at a unique tilt when clustered — seeded ±16° around base
  const clusterRot = obj.rot + (prng(obj.id, 8) - 0.5) * 32;

  // Scroll: objects scatter outward from centre and drift upward at unique speeds
  const scrollFactorY = 70 + prng(obj.id, 9) * 160;
  const scrollFactorX = ((obj.x - 50) / 50) * (25 + prng(obj.id, 10) * 90);
  const driftX = useTransform(
    () => (isHovering ? 0 : mx.get() * obj.depth * 90) + scrollProgress.get() * scrollFactorX,
  );
  const driftY = useTransform(
    () => (isHovering ? 0 : my.get() * obj.depth * 90) - scrollProgress.get() * scrollFactorY,
  );
  const driftOpacity = useTransform(() => Math.max(0, 1 - scrollProgress.get() * 2.4));

  const idleY  = [0, -yAmp,  yAmp * 0.28, -yAmp * 0.55,  0] as const;
  const idleX  = [0,  xAmp, -xAmp * 0.35,  xAmp * 0.18,  0] as const;
  const idleR  = [obj.rot, obj.rot + rAmp, obj.rot - rAmp * 0.45, obj.rot + rAmp * 0.22, obj.rot] as const;

  // High stiffness → fast, snappy snap-in; moderate damping → subtle overshoot that reads as weight
  const springIn     = { type: "spring", stiffness: 220, damping: 17 } as const;
  const springOut    = { type: "spring", stiffness: 180, damping: 16 } as const;
  const springSettle = { type: "spring", stiffness: 210, damping: 20 } as const;

  return (
    <div
      className="absolute"
      style={{
        left: `${obj.x}%`,
        top: `${obj.y}%`,
        transform: "translate(-50%, -50%)",
      }}
    >
      <motion.div style={{ x: driftX, y: driftY, opacity: driftOpacity, willChange: "transform, opacity" }}>
        {/* ── cluster pull ── */}
        <motion.div
          animate={{ x: isHovering ? clusterDX : 0, y: isHovering ? clusterDY : 0 }}
          transition={{ ...(isHovering ? springIn : springOut), delay: stagger }}
        >
          {/* ── idle Y bob ── */}
          <motion.div
            animate={{ y: isHovering ? 0 : idleY }}
            transition={isHovering
              ? springSettle
              : { duration: durY, delay: obj.delay, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* ── idle X drift ── */}
            <motion.div
              animate={{ x: isHovering ? 0 : idleX }}
              transition={isHovering
                ? springSettle
                : { duration: durX, delay: obj.delay * 0.7, repeat: Infinity, ease: "easeInOut" }}
            >
              {/* ── rotation: idle sway OR cluster settle tilt ── */}
              <motion.div
                animate={{ rotate: isHovering ? clusterRot : idleR }}
                transition={isHovering
                  ? { ...springIn, delay: stagger + 0.04 }
                  : { duration: durR, delay: obj.delay * 1.3, repeat: Infinity, ease: "easeInOut" }}
              >
                {obj.kind === "notebook" && <NotebookItem obj={obj} clusterId={clusterId} />}
                {obj.kind === "polaroid" && <PolaroidItem obj={obj} clusterId={clusterId} />}
                {obj.kind === "sticker"  && <StickerItem  obj={obj} />}
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

// ── cluster hotspots ──────────────────────────────────────────────────────────

function ClusterHotspots({
  isVisible, hoveredCluster, onHover, onSelect,
}: {
  isVisible: boolean;
  hoveredCluster: number | null;
  onHover: (id: number | null) => void;
  onSelect: (id: number) => void;
}) {
  const W = window.innerWidth;
  const H = window.innerHeight;

  return (
    <AnimatePresence>
      {isVisible && CLUSTER_OFFSETS.map((offset, i) => {
        const cx = W / 2 + offset.x;
        const cy = H / 2 + offset.y;
        const hovered = hoveredCluster === i;
        return (
          <motion.div
            key={i}
            className="absolute z-[36] flex items-center justify-center cursor-pointer select-none"
            style={{ left: cx, top: cy, transform: "translate(-50%,-50%)", width: 110, height: 110 }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ delay: i * 0.03, type: "spring", stiffness: 260, damping: 22 }}
            onMouseEnter={() => onHover(i)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onSelect(i)}
          >
            {/* ring */}
            <motion.div
              className="absolute rounded-full border"
              animate={{
                width:  hovered ? 115 : 82,
                height: hovered ? 115 : 82,
                borderColor: hovered ? "rgba(200,30,30,0.8)" : "rgba(42,39,33,0.22)",
                backgroundColor: hovered ? "rgba(200,30,30,0.07)" : "rgba(247,245,242,0.0)",
              }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
            />
            {/* label */}
            <motion.span
              className="relative z-10 text-center pointer-events-none"
              style={{
                fontFamily: "Impact, sans-serif",
                fontWeight: 250,
                fontSize: 9,
                letterSpacing: "0.18em",
              }}
              animate={{
                scale:   hovered ? 1.5 : 1,
                color:   hovered ? "#c81e1e" : "#2a2721",
                opacity: hovered ? 1 : 0.38,
              }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
            >
              {PORTFOLIO[i].label}
            </motion.span>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}

// ── portfolio page ────────────────────────────────────────────────────────────

const IMG_PORTFOLIO = "grayscale(82%) contrast(1.06) brightness(1.04) sepia(5%)";

const DYNAMIC_PORTFOLIO_CONTENT: Partial<Record<number, PortfolioProjectContent[]>> = {
  0: ARCHITECTURE_PROJECTS,
  1: COMPETITION_PROJECTS,
  2: BRANDING_PROJECTS,
  4: MARKETING_PROJECTS,
  5: PHOTOGRAPHY_PROJECTS,
  6: DRAWING_PROJECTS,
};

function getHistoryClusterId(state: unknown): number | null {
  if (
    state &&
    typeof state === "object" &&
    "portfolioClusterId" in state &&
    typeof (state as { portfolioClusterId?: unknown }).portfolioClusterId === "number"
  ) {
    return (state as { portfolioClusterId: number }).portfolioClusterId;
  }

  return null;
}

function getProjectAssetMeta(project: PortfolioProjectContent): string {
  const segments: string[] = [];

  if (project.images.length > 0) {
    segments.push(`${project.images.length} IMAGE${project.images.length > 1 ? "S" : ""}`);
  }

  if (project.pdfs.length > 0) {
    segments.push(`${project.pdfs.length} PDF${project.pdfs.length > 1 ? "S" : ""}`);
  }

  return segments.join(" · ");
}

function PdfCoverPlaceholder({
  title,
  compact = false,
}: {
  title: string;
  compact?: boolean;
}) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center px-4 text-center"
      style={{ background: "#e8e5e0" }}
    >
      <p
        style={{
          fontFamily: "Impact, sans-serif",
          fontWeight: 250,
          fontSize: compact ? 8 : 10,
          letterSpacing: compact ? "0.14em" : "0.18em",
          color: "#8a8680",
        }}
      >
        PDF PREVIEW
      </p>
      <p
        style={{
          fontFamily: "Impact, sans-serif",
          fontWeight: 250,
          fontSize: compact ? 10 : 12,
          letterSpacing: "0.08em",
          color: "#2a2721",
          marginTop: compact ? 6 : 8,
          lineHeight: 1.2,
        }}
      >
        {title.toUpperCase()}
      </p>
    </div>
  );
}

function ProjectCardCover({
  project,
}: {
  project: PortfolioProjectContent;
}) {
  if (project.cover.kind === "image") {
    return (
      <LazyAssetImage
        src={project.cover.url}
        alt={project.title}
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        style={{ filter: IMG_PORTFOLIO }}
        draggable={false}
        loading="lazy"
      />
    );
  }

  return <PdfCoverPlaceholder title={project.title} />;
}

function ProjectContentModal({
  categoryTitle,
  project,
  onClose,
}: {
  categoryTitle: string;
  project: PortfolioProjectContent;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[rgba(26,23,20,0.5)] px-4 py-6 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="relative flex h-full w-full max-w-6xl flex-col overflow-hidden rounded-[32px] bg-[#f7f5f2] shadow-[0_30px_120px_rgba(26,23,20,0.22)]"
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-[rgba(42,39,33,0.08)] px-6 py-5 md:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-20 w-24 overflow-hidden rounded-2xl bg-[#e8e5e0]">
                {project.cover.kind === "image" ? (
                  <LazyAssetImage
                    src={project.cover.url}
                    alt={project.title}
                    className="h-full w-full object-cover"
                    style={{ filter: IMG_PORTFOLIO }}
                    draggable={false}
                    loading="lazy"
                  />
                ) : (
                    <PdfCoverPlaceholder title={project.title} compact />
                )}
              </div>
              <div>
                <p
                  style={{
                    fontFamily: "Impact, sans-serif",
                    fontWeight: 250,
                    fontSize: 9,
                    letterSpacing: "0.22em",
                    color: "#8a8680",
                    marginBottom: 8,
                  }}
                >
                  {categoryTitle.toUpperCase()} PREVIEW
                </p>
                <h3
                  style={{
                    fontFamily: "Impact, sans-serif",
                    fontWeight: 250,
                    fontSize: "clamp(24px, 3vw, 40px)",
                    letterSpacing: "0.08em",
                    color: "#2a2721",
                    lineHeight: 0.95,
                  }}
                >
                  {project.title.toUpperCase()}
                </h3>
                <p
                  style={{
                    fontFamily: "Impact, sans-serif",
                    fontWeight: 250,
                    fontSize: 9,
                    letterSpacing: "0.18em",
                    color: "#8a8680",
                    marginTop: 10,
                  }}
                >
                  {getProjectAssetMeta(project)}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(42,39,33,0.1)]"
              style={{
                fontFamily: "Impact, sans-serif",
                fontWeight: 250,
                fontSize: 16,
                color: "#2a2721",
                background: "rgba(255,255,255,0.6)",
              }}
              aria-label="Close PDF preview"
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 md:px-8 md:py-6">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            {project.images.length > 0 && (
              <section className="rounded-[28px] border border-[rgba(42,39,33,0.08)] bg-[#f3efe9] p-4 md:p-6">
                <div className="mb-5">
                  <h4
                    style={{
                      fontFamily: "Impact, sans-serif",
                      fontWeight: 250,
                      fontSize: 18,
                      letterSpacing: "0.08em",
                      color: "#2a2721",
                    }}
                  >
                    IMAGE GALLERY
                  </h4>
                  <p
                    style={{
                      fontFamily: "Impact, sans-serif",
                      fontWeight: 250,
                      fontSize: 9,
                      letterSpacing: "0.18em",
                      color: "#8a8680",
                      marginTop: 6,
                    }}
                  >
                    {project.images.length} IMAGE
                    {project.images.length > 1 ? "S" : ""}
                  </p>
                </div>
                <div
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns:
                      project.images.length === 1
                        ? "minmax(0, 1fr)"
                        : "repeat(auto-fit, minmax(280px, 1fr))",
                  }}
                >
                  {project.images.map((image) => (
                    <div
                      key={image.id}
                      className="overflow-hidden rounded-[20px] bg-white shadow-[0_14px_40px_rgba(42,39,33,0.08)]"
                      style={{
                        minHeight:
                          project.images.length === 1
                            ? "min(72vh, 980px)"
                            : "clamp(320px, 46vh, 720px)",
                      }}
                    >
                      <img
                        src={image.url}
                        alt={image.title}
                        className="h-full w-full object-cover"
                        style={{ filter: IMG_PORTFOLIO }}
                        draggable={false}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {project.pdfs.map((pdf) => (
              <PdfDocumentPreview
                key={pdf.url}
                title={pdf.title}
                fileUrl={pdf.url}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PortfolioPage({
  clusterId, onClose,
}: {
  clusterId: number;
  onClose: () => void;
}) {
  const [currentId, setCurrentId] = useState(clusterId);
  const [activeDynamicProject, setActiveDynamicProject] =
    useState<PortfolioProjectContent | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const cat = PORTFOLIO[currentId];
  const W = window.innerWidth;
  const H = window.innerHeight;
  const cx = W / 2 + CLUSTER_OFFSETS[clusterId].x;
  const cy = H / 2 + CLUSTER_OFFSETS[clusterId].y;
  const originX = `${((cx / W) * 100).toFixed(1)}%`;
  const originY = `${((cy / H) * 100).toFixed(1)}%`;
  const dynamicProjects = DYNAMIC_PORTFOLIO_CONTENT[currentId] ?? null;
  const usesDynamicProjects = Boolean(dynamicProjects?.length);

  useEffect(() => {
    setActiveDynamicProject(null);
  }, [currentId]);

  useEffect(() => {
    setIsClosing(false);
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [clusterId]);

  const handleBack = () => {
    if (isClosing) {
      return;
    }

    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onClose();
    }, 160);
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] overflow-y-auto"
      style={{
        background: "#f7f5f2",
        transformOrigin: `${originX} ${originY}`,
        pointerEvents: isClosing ? "none" : "auto",
      }}
      initial={{ scale: 0.985, opacity: 0 }}
      animate={isClosing
        ? { opacity: 0 }
        : { scale: 1, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={
        isClosing
          ? { duration: 0.16, ease: [0.4, 0, 0.2, 1] }
          : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
      }
    >
      {/* paper-grain overlay (same as hero) */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='250' height='250'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.72' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='250' height='250' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          opacity: 0.032,
          mixBlendMode: "multiply",
          zIndex: 1,
        }}
      />

      {/* fold crease — fades out as page fully opens */}
      <motion.div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: `linear-gradient(to bottom,
            transparent calc(${((cy / H) * 100).toFixed(1)}% - 1px),
            rgba(42,39,33,0.1) calc(${((cy / H) * 100).toFixed(1)}%),
            transparent calc(${((cy / H) * 100).toFixed(1)}% + 1px))`,
          zIndex: 2,
        }}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: 0.18, duration: 0.24 }}
      />

      {/* content */}
      <motion.div
        className="relative max-w-5xl mx-auto px-10 py-14"
        style={{ zIndex: 3 }}
        initial={{ opacity: 0, y: 28 }}
        animate={isClosing ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }}
        transition={isClosing
          ? { duration: 0.14, ease: [0.4, 0, 0.2, 1] }
          : { delay: 0.22, duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* back button */}
        <button
          onClick={handleBack}
          className="flex items-center gap-2 mb-14 group"
          style={{
            fontFamily: "Impact, sans-serif",
            fontWeight: 250,
            fontSize: 11,
            letterSpacing: "0.22em",
            color: "#2a2721",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
          }}
        >
          <motion.span
            className="inline-block"
            whileHover={{ x: -4 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            ←
          </motion.span>
          <span style={{ opacity: 0.55 }}>BACK</span>
        </button>

        {/* category index — clickable jump tags */}
        <div
          className="mb-14 flex flex-wrap gap-8 border-b border-[rgba(42,39,33,0.08)] pb-6"
          style={{ fontFamily: "Impact, sans-serif", fontWeight: 250, fontSize: 8, letterSpacing: "0.22em" }}
        >
          {PORTFOLIO.map((c) => {
            const active = c.id === currentId;
            return (
              <motion.span
                key={c.id}
                onClick={() => setCurrentId(c.id)}
                whileHover={{ scale: 1.2 }}
                transition={{ type: "spring", stiffness: 350, damping: 22 }}
                style={{
                  color: active ? "#2a2721" : "#c0bbb4",
                  cursor: active ? "default" : "pointer",
                  display: "inline-block",
                  transformOrigin: "left center",
                }}
              >
                {c.label}
              </motion.span>
            );
          })}
        </div>

        {/* header */}
        <div className="mb-14 border-b border-[rgba(42,39,33,0.1)] pb-8">
          <p style={{
            fontFamily: "Impact, sans-serif", fontWeight: 250,
            fontSize: 9, letterSpacing: "0.28em", color: "#8a8680", marginBottom: 8,
          }}>
            {cat.subtitle.toUpperCase()}
          </p>
          <h2 style={{
            fontFamily: "Impact, sans-serif", fontWeight: 250,
            fontSize: "clamp(44px, 9vw, 88px)", letterSpacing: "0.06em",
            color: "#2a2721", lineHeight: 0.95,
          }}>
            {cat.title.toUpperCase()}
          </h2>
        </div>

        {/* project grid */}
        {currentId === 3 ? (
          <section>
            <div className="mb-5">
              <h4
                style={{
                  fontFamily: "Impact, sans-serif",
                  fontWeight: 250,
                  fontSize: 18,
                  letterSpacing: "0.08em",
                  color: "#2a2721",
                }}
              >
                CERTIFICATES
              </h4>
              <p
                style={{
                  fontFamily: "Impact, sans-serif",
                  fontWeight: 250,
                  fontSize: 9,
                  letterSpacing: "0.18em",
                  color: "#8a8680",
                  marginTop: 6,
                }}
              >
                {CERTIFICATE_IMAGES.length} IMAGES
              </p>
            </div>
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              }}
            >
              {CERTIFICATE_IMAGES.map((image) => (
                <div
                  key={image.id}
                  className="overflow-hidden rounded-[20px] bg-white shadow-[0_14px_40px_rgba(42,39,33,0.08)]"
                >
                  <img
                    src={image.url}
                    alt={image.title}
                    className="h-auto w-full object-cover"
                    style={{ filter: IMG_PORTFOLIO }}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </section>
        ) : currentId === 7 ? (
          <section>
            <div className="mb-5">
              <h4
                style={{
                  fontFamily: "Impact, sans-serif",
                  fontWeight: 250,
                  fontSize: 18,
                  letterSpacing: "0.08em",
                  color: "#2a2721",
                }}
              >
                CURRICULUM VITAE
              </h4>
              <p
                style={{
                  fontFamily: "Impact, sans-serif",
                  fontWeight: 250,
                  fontSize: 9,
                  letterSpacing: "0.18em",
                  color: "#8a8680",
                  marginTop: 6,
                }}
              >
                {ABOUT_ME_CV_IMAGES.length} IMAGES
              </p>
            </div>
            <div className="flex flex-col gap-4">
              {ABOUT_ME_CV_IMAGES.map((image) => (
                <div
                  key={image.id}
                  className="overflow-hidden bg-white"
                >
                  <img
                    src={image.url}
                    alt={image.title}
                    className="h-auto w-full object-contain"
                    style={{ filter: IMG_PORTFOLIO }}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </section>
        ) : usesDynamicProjects ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "2.5rem 2rem",
            }}
          >
            {dynamicProjects?.map((project, i) => (
              <motion.button
                key={project.id}
                type="button"
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                className="group cursor-pointer text-left"
                style={{ background: "none", border: "none", padding: 0 }}
                onClick={() => setActiveDynamicProject(project)}
              >
                <div
                  className="mb-3 overflow-hidden rounded-[24px]"
                  style={{ aspectRatio: "4/3", background: "#e8e5e0" }}
                >
                  <ProjectCardCover project={project} />
                </div>

                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
                  <span style={{
                    fontFamily: "Impact, sans-serif", fontWeight: 250,
                    fontSize: 13, letterSpacing: "0.1em", color: "#2a2721",
                  }}>
                    {project.title.toUpperCase()}
                  </span>
                  <span style={{
                    fontFamily: "Impact, sans-serif", fontWeight: 250,
                    fontSize: 8, letterSpacing: "0.18em", color: "#8a8680", whiteSpace: "nowrap",
                  }}>
                    {getProjectAssetMeta(project)}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "2.5rem 2rem" }}>
            {cat.projects.map((proj, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                className="group cursor-pointer"
              >
                {/* image */}
                <div
                  className="overflow-hidden mb-3"
                  style={{ aspectRatio: "4/3", background: "#e8e5e0" }}
                >
                  <img
                    src={`https://images.unsplash.com/photo-${proj.img}?w=700&h=525&fit=crop&auto=format`}
                    alt={proj.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    style={{ filter: IMG_PORTFOLIO }}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                {/* meta */}
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
                  <span style={{
                    fontFamily: "Impact, sans-serif", fontWeight: 250,
                    fontSize: 13, letterSpacing: "0.1em", color: "#2a2721",
                  }}>
                    {proj.title.toUpperCase()}
                  </span>
                  <span style={{
                    fontFamily: "Impact, sans-serif", fontWeight: 250,
                    fontSize: 8, letterSpacing: "0.18em", color: "#8a8680", whiteSpace: "nowrap",
                  }}>
                    {proj.tag.toUpperCase()} · {proj.year}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

      </motion.div>

      <AnimatePresence>
        {activeDynamicProject && (
          <ProjectContentModal
            categoryTitle={cat.title}
            project={activeDynamicProject}
            onClose={() => setActiveDynamicProject(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [isHovering, setIsHovering] = useState(false);
  const hoverRef = useRef(false);
  const [hoveredCluster, setHoveredCluster] = useState<number | null>(null);
  const [activeCluster, setActiveCluster] = useState<number | null>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothMouseX = useSpring(mouseX, { stiffness: 90, damping: 20, mass: 0.35 });
  const smoothMouseY = useSpring(mouseY, { stiffness: 90, damping: 20, mass: 0.35 });
  const scrollProgress = useMotionValue(0);
  const titleY = useTransform(scrollProgress, (value) => -value * 60);
  const titleOpacity = useTransform(scrollProgress, (value) => Math.max(0, 1 - value * 2.8));

  useEffect(() => {
    const onScroll = () => {
      scrollProgress.set(Math.min(1, window.scrollY / window.innerHeight));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrollProgress]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseX.set((e.clientX / window.innerWidth - 0.5) * 2);
      mouseY.set((e.clientY / window.innerHeight - 0.5) * 2);

      // Hysteresis: enter at 300 px, exit at 350 px — prevents boundary flicker
      const dx = e.clientX - window.innerWidth  / 2;
      const dy = e.clientY - window.innerHeight / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (!hoverRef.current && dist < 130) {
        hoverRef.current = true;
        setIsHovering(true);
      } else if (hoverRef.current && dist > 460) {
        hoverRef.current = false;
        setIsHovering(false);
      }
    };
    window.addEventListener("mousemove", onMove);

    return () => {
      window.removeEventListener("mousemove", onMove);
    };
  }, [mouseX, mouseY]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      setActiveCluster(getHistoryClusterId(event.state));
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openClusterPage = (clusterId: number) => {
    window.history.pushState(
      { ...(window.history.state ?? {}), portfolioClusterId: clusterId },
      "",
      window.location.href,
    );
    setActiveCluster(clusterId);
  };

  const closeClusterPage = () => {
    if (getHistoryClusterId(window.history.state) !== null) {
      window.history.back();
      return;
    }

    setActiveCluster(null);
  };

  return (
    <>
      <style>{`body { overflow: hidden; }`}</style>

      <div style={{ background: "#f7f5f2" }}>
      <div
        className="relative w-screen h-screen overflow-hidden"
        style={{ background: "#f7f5f2" }}
      >
        {/* paper grain overlay — SVG fractal noise at low opacity */}
        <div
          className="absolute inset-0 pointer-events-none z-50"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='250' height='250'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.72' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='250' height='250' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
            opacity: 0.032,
            mixBlendMode: "multiply",
          }}
        />

        {/* floating objects — behind pass first (renders under images), then everything else */}
        {OBJECTS.filter(o => o.behind).map((obj) => (
          <FloatingObj
            key={obj.id}
            obj={obj}
            mx={smoothMouseX}
            my={smoothMouseY}
            isHovering={isHovering}
            scrollProgress={scrollProgress}
          />
        ))}
        {OBJECTS.filter(o => !o.behind).map((obj) => (
          <FloatingObj
            key={obj.id}
            obj={obj}
            mx={smoothMouseX}
            my={smoothMouseY}
            isHovering={isHovering}
            scrollProgress={scrollProgress}
          />
        ))}

        {/* cluster hotspots — appear once objects have clustered */}
        <ClusterHotspots
          isVisible={isHovering}
          hoveredCluster={hoveredCluster}
          onHover={setHoveredCluster}
          onSelect={openClusterPage}
        />

        {/* title */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-40"
          style={{ y: titleY, opacity: titleOpacity }}
        >
          <motion.h1
            className="select-none tracking-[0.18em] leading-none"
            style={{
              fontFamily: "Impact, 'Arial Narrow', sans-serif",
              fontWeight: 250,
              fontSize: "clamp(48px, 13.3vw, 14.7vh)",
              textShadow: "none",
            }}
            animate={isHovering ? {
              color: "#1a1714",
              x: 0,
              rotate: 0,
            } : {
              color: ["#c81e1e", "#c81e1e", "#c81e1e", "#c81e1e"],
              x: [0, -3, 3, -2, 2, -1, 1, 0],
              rotate: [0, -0.6, 0.6, -0.4, 0.4, 0],
            }}
            transition={isHovering ? {
              color:  { duration: 0.4 },
              x:      { duration: 0.3 },
              rotate: { duration: 0.3 },
            } : {
              color:  { duration: 0 },
              x:      { duration: 0.55, repeat: Infinity, repeatDelay: 2.8, ease: "easeInOut" },
              rotate: { duration: 0.55, repeat: Infinity, repeatDelay: 2.8, ease: "easeInOut" },
            }}
          >
            JAY
          </motion.h1>
        </motion.div>
      </div>
      </div>

      {/* portfolio overlay */}
      <AnimatePresence>
        {activeCluster !== null && (
          <PortfolioPage
            key={activeCluster}
            clusterId={activeCluster}
            onClose={closeClusterPage}
          />
        )}
      </AnimatePresence>
    </>
  );
}
