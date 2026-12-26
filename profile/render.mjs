import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const cardsDir = path.join(__dirname, "cards");
const readmePath = path.join(rootDir, "README.md");

const FONT_REGULAR_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2"
);
const FONT_BOLD_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2"
);
const FONT_EXT_REGULAR_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-ext-400-normal.woff2"
);
const FONT_EXT_BOLD_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-ext-700-normal.woff2"
);

// 5x7 crisp bitmap font for header name (uppercase A-Z, 0-9, -, _)
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  0: ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
  ".": ["000", "000", "000", "000", "000", "010", "010"],
};

// Crisp fallback line icons (24x24 viewBox) for logos absent from simple-icons or link buttons
const CUSTOM_ICONS = {
  csharp: {
    hex: "512BD4",
    svg: `<path d="M12 2.2 20.5 7v10L12 21.8 3.5 17V7L12 2.2Z" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linejoin="round"/><path d="M11.6 9.3a3.2 3.2 0 1 0 0 5.4" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round"/><path d="M14.3 9.2v5.6M16.7 9.2v5.6M13.2 10.9h4.6M13.2 13.1h4.6" stroke="CURRENT" stroke-width="1.4" stroke-linecap="round"/>`,
  },
  linkedin: {
    hex: "0A66C2",
    svg: `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="CURRENT" stroke-width="1.9"/><circle cx="7.8" cy="8" r="1.2" fill="CURRENT"/><path d="M7.8 10.7v6M11.5 16.7v-6m0 2.3a2.4 2.4 0 0 1 4.8 0v3.7" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  mail: {
    hex: "E1141A",
    svg: `<rect x="2.8" y="5" width="18.4" height="14" rx="2.4" fill="none" stroke="CURRENT" stroke-width="1.9"/><path d="m3.5 6.2 8.5 6.4 8.5-6.4" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  code: {
    hex: "E1141A",
    svg: `<path d="m8.5 8-4.5 4 4.5 4M15.5 8l4.5 4-4.5 4M13.2 5.5l-2.4 13" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  globe: {
    hex: "E1141A",
    svg: `<circle cx="12" cy="12" r="9" fill="none" stroke="CURRENT" stroke-width="1.9"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" fill="none" stroke="CURRENT" stroke-width="1.7"/>`,
  },
  generic: {
    hex: "E1141A",
    svg: `<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="CURRENT" stroke-width="1.9"/><path d="M9 9h6v6H9z" fill="CURRENT"/>`,
  },
};

const iconIndex = new Map();
for (const entry of Object.values(simpleIcons)) {
  if (entry && typeof entry === "object" && entry.slug && entry.path) {
    iconIndex.set(entry.slug.toLowerCase(), entry);
  }
}

function escapeXml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function shortHash(text) {
  return createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex({ r, g, b }) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("")
  );
}

function mixHex(a, b, t) {
  const c1 = hexToRgb(a);
  const c2 = hexToRgb(b);
  return rgbToHex({
    r: c1.r + (c2.r - c1.r) * t,
    g: c1.g + (c2.g - c1.g) * t,
    b: c1.b + (c2.b - c1.b) * t,
  });
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLin = (v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function readableIconColor(brandHex, mode, palette) {
  const lum = luminance(brandHex);
  if (mode === "dark" && lum < 0.09) return palette.text;
  if (mode === "light" && lum > 0.78) return palette.text;
  return brandHex;
}

function buildPortraitShades(palette, mode) {
  const sq = palette.squares;
  if (mode === "dark") {
    // Index 0 = empty background; 1..7 = shadow -> brightest highlight
    return [
      sq[0],
      mixHex(sq[0], sq[1], 0.65),
      sq[1],
      mixHex(sq[1], sq[2], 0.6),
      sq[2],
      mixHex(sq[2], sq[3], 0.65),
      sq[3],
      sq[4],
    ];
  }
  // Light mode: index 0 = empty background; 1..7 = lightest blush -> deepest red
  return [
    sq[0],
    mixHex(sq[0], sq[1], 0.65),
    sq[1],
    mixHex(sq[1], sq[2], 0.55),
    sq[2],
    mixHex(sq[2], sq[3], 0.6),
    sq[3],
    sq[4],
  ];
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function formatShortDate(iso) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatMonthDayYear(iso) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  let i = 0;
  for (; i < words.length; i++) {
    const word = words[i];
    if (!line) {
      line = word;
    } else if (line.length + 1 + word.length <= maxChars) {
      line += " " + word;
    } else {
      lines.push(line);
      if (lines.length === maxLines) {
        // Overflow: ellipsis on last line
        const last = lines[lines.length - 1];
        lines[lines.length - 1] =
          last.length >= maxChars ? last.slice(0, maxChars - 1) + "…" : last + "…";
        return lines;
      }
      line = word;
    }
  }
  if (line) {
    lines.push(line);
  }
  return lines;
}

function truncateText(text, maxChars) {
  const s = String(text || "");
  if (s.length <= maxChars) return s;
  return s.slice(0, maxChars - 1) + "…";
}

function buildFontSubsetData(fontBufs, text) {
  const uniqueChars = [...new Set((text + " ").split(""))].join("");
  const hasLatinExt = [...uniqueChars].some((c) => {
    const cp = c.codePointAt(0);
    return cp > 0x00ff && cp <= 0x024f;
  });

  const makeFace = async (buf, extBuf, weight, chars) => {
    const latin = await subsetFont(buf, chars, { targetFormat: "woff2" });
    let css = `@font-face{font-family:'JBMono';font-style:normal;font-weight:${weight};font-display:block;src:url('data:font/woff2;base64,${Buffer.from(latin).toString("base64")}') format('woff2');}`;
    if (hasLatinExt && extBuf) {
      const extChars = [...chars]
        .filter((c) => {
          const cp = c.codePointAt(0);
          return cp > 0x00ff && cp <= 0x024f;
        })
        .join("");
      if (extChars) {
        const ext = await subsetFont(extBuf, extChars, { targetFormat: "woff2" });
        css += `@font-face{font-family:'JBMono';font-style:normal;font-weight:${weight};font-display:block;unicode-range:U+0100-024F;src:url('data:font/woff2;base64,${Buffer.from(ext).toString("base64")}') format('woff2');}`;
      }
    }
    return css;
  };

  return Promise.all([
    makeFace(fontBufs.reg, fontBufs.extReg, 400, uniqueChars),
    makeFace(fontBufs.bold, fontBufs.extBold, 700, uniqueChars),
  ]).then((parts) => parts.join(""));
}

// Compute 100 rounded integer percentages summing strictly to 100
function allocate100Squares(languages) {
  if (!languages.length) return [];
  const total = languages.reduce((s, l) => s + l.size, 0);
  if (total <= 0) return [];
  const top = languages.slice(0, 6);
  const restSize = languages.slice(6).reduce((s, l) => s + l.size, 0);
  const items = restSize > 0 ? [...top, { name: "Other", color: "#8B7470", size: restSize }] : top;

  const exact = items.map((item) => ({
    ...item,
    exact: (item.size / total) * 100,
    floor: Math.floor((item.size / total) * 100),
  }));
  let remainder = 100 - exact.reduce((s, x) => s + x.floor, 0);
  exact
    .map((x, idx) => ({ idx, frac: x.exact - x.floor }))
    .sort((a, b) => b.frac - a.frac)
    .slice(0, remainder)
    .forEach(({ idx }) => {
      exact[idx].floor += 1;
    });

  return exact
    .filter((x) => x.floor > 0)
    .map((x) => ({
      name: x.name,
      color: x.color || "#8B7470",
      squares: x.floor,
      percent: x.floor,
    }));
}

function buildSampleData(config) {
  const rng = seededRand(20261226);
  const weeks = [];
  const end = new Date("2026-12-26T00:00:00Z");
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - 364);
  // Align to Sunday start of week
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const cur = new Date(start);
  let total = 0;
  while (cur <= end) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      if (cur > end) {
        cur.setUTCDate(cur.getUTCDate() + 1);
        continue;
      }
      const iso = cur.toISOString().slice(0, 10);
      const dayOfYear = Math.floor((cur - start) / 86400000);
      // Natural-looking sample waves with a clear 14-day streak window
      let count = 0;
      if (dayOfYear >= 220 && dayOfYear <= 233) {
        count = 2 + Math.floor(rng() * 7);
      } else if (dayOfYear >= 358 && dayOfYear <= 368) {
        count = 1 + Math.floor(rng() * 5);
      } else {
        const r = rng();
        if (r > 0.72) count = 1 + Math.floor(rng() * 3);
        if (r > 0.9) count = 4 + Math.floor(rng() * 6);
      }
      total += count;
      week.push({ date: iso, count, weekday: d });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    if (week.length) weeks.push(week);
  }

  return {
    source: "sample",
    username: config.username,
    fetchedAt: null,
    stats: {
      commits: Math.max(120, Math.round(total * 0.78)),
      prs: 18,
      issues: 9,
      stars: 24,
      repos: 10,
      followers: 2,
    },
    contributions: {
      total,
      weeks,
    },
    languages: [
      { name: "TypeScript", color: "#3178C6", size: 58000, percent: 58 },
      { name: "JavaScript", color: "#F1E05A", size: 17000, percent: 17 },
      { name: "CSS", color: "#663399", size: 11000, percent: 11 },
      { name: "Python", color: "#3572A5", size: 9000, percent: 9 },
      { name: "C#", color: "#178600", size: 5000, percent: 5 },
    ],
  };
}

function computeStreaks(weeks) {
  const days = weeks.flat().sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let curLen = 0;
  let curStart = null;

  for (const day of days) {
    if (day.count > 0) {
      if (curLen === 0) curStart = day.date;
      curLen += 1;
      if (curLen > longest) {
        longest = curLen;
        longestStart = curStart;
        longestEnd = day.date;
      }
    } else {
      curLen = 0;
      curStart = null;
    }
  }

  // Current streak: allow today = 0 if yesterday > 0
  let current = 0;
  let currentStart = null;
  let currentEnd = null;
  for (let i = days.length - 1; i >= 0; i--) {
    const day = days[i];
    if (day.count > 0) {
      if (current === 0) currentEnd = day.date;
      current += 1;
      currentStart = day.date;
    } else if (i === days.length - 1 && day.count === 0) {
      continue;
    } else {
      break;
    }
  }

  const longestDates = new Set();
  if (longestStart && longestEnd) {
    for (const d of days) {
      if (d.date >= longestStart && d.date <= longestEnd) {
        longestDates.add(d.date);
      }
    }
  }

  return {
    days,
    longest,
    longestStart,
    longestEnd,
    longestDates,
    current,
    currentStart,
    currentEnd,
  };
}

function getIconMarkup(slug, colorHex) {
  const normalized = String(slug || "").toLowerCase();
  const si = iconIndex.get(normalized);
  if (si) {
    return {
      markup: `<path d="${si.path}" fill="${colorHex}"/>`,
      brandHex: "#" + si.hex,
    };
  }
  const custom = CUSTOM_ICONS[normalized] || CUSTOM_ICONS.generic;
  return {
    markup: custom.svg.replaceAll("CURRENT", colorHex),
    brandHex: "#" + custom.hex,
  };
}

function svgShell({ width, height, title, palette, fontCss, styles, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
<title>${escapeXml(title)}</title>
<style>
${fontCss}
.card{fill:${palette.card};stroke:${palette.border};stroke-width:1.25}
.t-main{font-family:'JBMono',ui-monospace,SFMono-Regular,Menlo,monospace;fill:${palette.text}}
.t-sec{font-family:'JBMono',ui-monospace,SFMono-Regular,Menlo,monospace;fill:${palette.secondary}}
.t-acc{font-family:'JBMono',ui-monospace,SFMono-Regular,Menlo,monospace;fill:${palette.squares[3]}}
.badge-bg{fill:${palette.squares[0]};stroke:${palette.border};stroke-width:1}
${styles}
</style>
<rect class="card" x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16"/>
${body}
</svg>
`;
}

function cardHeader(x, y, width, title, subtitle, palette, sampleLabel = false) {
  const parts = [
    `<rect x="${x}" y="${y - 9}" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>`,
    `<text x="${x + 18}" y="${y}" class="t-main" font-size="14.5" font-weight="700">${escapeXml(title)}</text>`,
  ];
  if (subtitle) {
    const offset = x + 28 + title.length * 9.2;
    parts.push(
      `<text x="${offset}" y="${y}" class="t-sec" font-size="13" font-weight="400">${escapeXml(subtitle)}</text>`
    );
  }
  if (sampleLabel) {
    const label = "Sample data";
    const bw = 96;
    const bx = x + width - bw;
    parts.push(
      `<rect class="badge-bg" x="${bx}" y="${y - 14}" width="${bw}" height="20" rx="10"/>`,
      `<text x="${bx + bw / 2}" y="${y - 0.5}" text-anchor="middle" class="t-sec" font-size="10.5" font-weight="700">${label}</text>`
    );
  }
  return parts.join("\n");
}

function sampleBadgeText(sampleLabel) {
  return sampleLabel ? "Sample data" : "";
}

async function loadAvatarGrid(avatarPath, avatarMode = "portrait") {
  const size = 40;
  const fullPath = path.resolve(rootDir, avatarPath);
  const img = sharp(fullPath)
    .resize(size, size, { fit: "cover", position: "center" })
    .grayscale();

  if (avatarMode === "logo") {
    // Preserve clean white background & crisp contrast for dark emblems with soft drop shadow
    const { data } = await img.raw().toBuffer({ resolveWithObject: true });
    const corners = [
      data[0],
      data[size - 1],
      data[(size - 1) * size],
      data[size * size - 1],
      data[1],
      data[size - 2],
    ];
    const bgLum = corners.reduce((a, b) => a + b, 0) / corners.length;

    const levels = new Uint8Array(size * size);
    for (let i = 0; i < size * size; i++) {
      const v = data[i];
      // Calculate ink darkness relative to background (0 = bg, 1 = solid black logo)
      const darkness = Math.max(0, Math.min(1, (bgLum - v) / Math.max(120, bgLum - 20)));
      if (darkness < 0.08) {
        levels[i] = 0; // empty background square
      } else if (darkness < 0.28) {
        levels[i] = 1; // subtle 3D drop shadow
      } else if (darkness < 0.45) {
        levels[i] = 2;
      } else if (darkness < 0.62) {
        levels[i] = 3;
      } else if (darkness < 0.74) {
        levels[i] = 4;
      } else if (darkness < 0.84) {
        levels[i] = 5;
      } else if (darkness < 0.92) {
        levels[i] = 6;
      } else {
        levels[i] = 7; // deepest solid emblem core
      }
    }
    return { size, levels, mode: "logo" };
  }

  const { data } = await img.normalise({ lower: 2, upper: 98 }).raw().toBuffer({ resolveWithObject: true });

  // Sample corner brightness to detect plain light studio background
  const corners = [
    data[0],
    data[size - 1],
    data[(size - 1) * size],
    data[size * size - 1],
    data[1],
    data[size - 2],
  ];
  const bgLum = corners.reduce((a, b) => a + b, 0) / corners.length;

  const levels = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const v = data[i];
    if (bgLum > 195 && v > bgLum - 18) {
      levels[i] = 0; // empty background cell
      continue;
    }
    const norm = Math.max(0, Math.min(1, v / Math.max(180, bgLum - 12)));
    // Store brightness 1..7 (1=darkest, 7=lightest); dark/light mode maps direction cleanly
    const level = 1 + Math.min(6, Math.floor(norm * 7));
    levels[i] = level;
  }
  return { size, levels, mode: "portrait" };
}

function buildHeaderCard({ config, avatarGrid, palette, mode, fontCss }) {
  const width = 1280;
  const height = 420;
  const shades = buildPortraitShades(palette, mode);

  // Portrait grid (40x40) on left
  const pSize = avatarGrid.size;
  const pCell = 7.2;
  const pGap = 1.6;
  const pStep = pCell + pGap;
  const pStartX = 36;
  const pStartY = 34;

  const portraitBuckets = 24;
  const portraitRects = [];
  for (let r = 0; r < pSize; r++) {
    for (let c = 0; c < pSize; c++) {
      const raw = avatarGrid.levels[r * pSize + c];
      let fill = shades[0];
      let opacity = 1;
      if (raw > 0) {
        // Logo mode: ink darkness (1..7) always maps low=shadow -> high=strong emblem in BOTH modes!
        // Portrait mode: light mode inverts brightness so dark features stay deep red.
        const shadeIdx = avatarGrid.mode === "logo" ? raw : mode === "dark" ? raw : 8 - raw;
        fill = shades[shadeIdx];
      } else {
        opacity = mode === "dark" ? 0.5 : 0.72;
      }
      const x = (pStartX + c * pStep).toFixed(1);
      const y = (pStartY + r * pStep).toFixed(1);
      const b = Math.min(portraitBuckets - 1, Math.floor(((r + c) / (2 * (pSize - 1))) * portraitBuckets));
      const cls = raw > 0 ? ` class="pb${b}"` : ` opacity="${opacity}"`;
      portraitRects.push(
        `<rect x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.8" fill="${fill}"${cls}/>`
      );
    }
  }

  // Right side: pixel font name on contribution grid
  const shortName = (config.shortName || config.username).toUpperCase().slice(0, 8);
  const glyphs = [...shortName].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[" "]);
  const textCols = glyphs.reduce((sum, g, i) => sum + g[0].length + (i > 0 ? 1 : 0), 0);
  const padX = Math.max(2, Math.floor((35 - textCols) / 2));
  const totalCols = textCols + padX * 2;
  const totalRows = 9; // 7 tall + 1 top/bottom row

  const gridAreaX = 434;
  const gridAreaW = 810;
  const gGap = 4;
  const gCell = Math.min(20, Math.floor((gridAreaW - (totalCols - 1) * gGap) / totalCols));
  const gStep = gCell + gGap;
  const gStartX = gridAreaX + Math.round((gridAreaW - (totalCols * gStep - gGap)) / 2);
  const gStartY = 58 + Math.round((204 - (totalRows * gStep - gGap)) / 2);

  const litSet = new Set();
  let colCursor = padX;
  for (const g of glyphs) {
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === "1") {
          litSet.add(`${r + 1},${colCursor + c}`);
        }
      }
    }
    colCursor += g[0].length + 1;
  }

  const rng = seededRand(1337);
  const nameRects = [];
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const x = gStartX + c * gStep;
      const y = gStartY + r * gStep;
      const isLit = litSet.has(`${r},${c}`);
      if (isLit) {
        nameRects.push(
          `<rect class="nm nm${c}" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${palette.squares[3]}"/>`
        );
      } else {
        const randLvl = rng() > 0.78 ? (rng() > 0.85 ? 2 : 1) : 0;
        nameRects.push(
          `<rect class="bgc bg${c % 8}" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${palette.squares[0]}" data-r="${palette.squares[randLvl]}"/>`
        );
      }
    }
  }

  // Generate pure-CSS @keyframes for portrait ripple + left-to-right name reveal + shimmer sweep
  const pStyles = [];
  for (let b = 0; b < portraitBuckets; b++) {
    const start = (b * 0.52).toFixed(2);
    const peak = (Number(start) + 2.8).toFixed(2);
    const clearStart = (88 + b * 0.2).toFixed(2);
    const clearEnd = Math.min(97.5, Number(clearStart) + 3.2).toFixed(2);
    pStyles.push(
      `@keyframes pbk${b}{0%,${start}%{opacity:0.08} ${peak}%,${clearStart}%{opacity:1} ${clearEnd}%,100%{opacity:0.08}}.pb${b}{animation:pbk${b} 12s ease-in-out infinite}`
    );
  }

  const nStyles = [];
  for (let c = 0; c < totalCols; c++) {
    const t0 = (2.5 + (c / totalCols) * 14).toFixed(2);
    const t1 = (Number(t0) + 2.2).toFixed(2);
    const sh0 = (32 + (c / totalCols) * 16).toFixed(2);
    const sh1 = (Number(sh0) + 3.5).toFixed(2);
    const sh2 = (Number(sh0) + 7).toFixed(2);
    const clr = (88 + (c / totalCols) * 5).toFixed(2);
    const clrEnd = Math.min(97.5, Number(clr) + 3).toFixed(2);
    nStyles.push(
      `@keyframes nmk${c}{0%,${t0}%{fill:${palette.squares[1]};opacity:0.35}${t1}%,${sh0}%{fill:${palette.squares[3]};opacity:1}${sh1}%{fill:${palette.squares[4]};opacity:1}${sh2}%,${clr}%{fill:${palette.squares[3]};opacity:1}${clrEnd}%,100%{fill:${palette.squares[1]};opacity:0.2}}.nm${c}{animation:nmk${c} 12s ease-in-out infinite}`
    );
  }

  // Subtle background graph shimmer that fades back down once the name forms
  const bgNoiseColors = [palette.squares[1], palette.squares[2], palette.squares[1], palette.squares[0], palette.squares[2], palette.squares[1], palette.squares[0], palette.squares[1]];
  const bgStyles = bgNoiseColors.map(
    (col, i) =>
      `@keyframes bgk${i}{0%,4%{fill:${col};opacity:0.85}18%,86%{fill:${palette.squares[0]};opacity:${mode === "dark" ? 0.55 : 0.72}}95%,100%{fill:${col};opacity:0.75}}.bg${i}{animation:bgk${i} 12s ease-in-out infinite}`
  );

  const styles = `@media (prefers-reduced-motion: no-preference){
${pStyles.join("\n")}
${nStyles.join("\n")}
${bgStyles.join("\n")}
}`;

  const roleY = 304;
  const locY = 344;
  const body = `
<g>${portraitRects.join("")}</g>
<g>${nameRects.join("")}</g>
<text x="${gStartX}" y="${roleY}" class="t-main" font-size="22.5" font-weight="700">${escapeXml(config.role)}</text>
<rect x="${gStartX}" y="${locY - 11}" width="10" height="10" rx="2" fill="${palette.squares[3]}"/>
<text x="${gStartX + 20}" y="${locY}" class="t-sec" font-size="16" font-weight="400">${escapeXml(config.location)}</text>
`;

  return svgShell({
    width,
    height,
    title: `${shortName} — ${config.role}`,
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildAboutCard({ config, palette, fontCss }) {
  const width = 1280;
  const rows = config.about || [];
  const rowH = 42;
  const topY = 92;
  const height = topY + rows.length * rowH + 28;
  const lineX = 56;
  const lineTop = topY - 8;
  const lineBottom = topY + (rows.length - 1) * rowH - 8;
  const lineLen = Math.max(1, lineBottom - lineTop);

  const items = [];
  const animRules = [
    `@keyframes drawLine{0%{stroke-dashoffset:${lineLen}}18%,88%{stroke-dashoffset:0}95%,100%{stroke-dashoffset:${lineLen}}}.branch-line{stroke-dasharray:${lineLen};stroke-dashoffset:0;animation:drawLine 12s cubic-bezier(.4,0,.2,1) infinite}`,
  ];

  rows.forEach((row, i) => {
    const y = topY + i * rowH;
    const hash = shortHash(`${row.message}|${row.date}|${config.username}`);
    const isHead = i === 0;
    const msgX = isHead ? 298 : 162;

    const t0 = (i * 2.4).toFixed(2);
    const t1 = (Number(t0) + 3.2).toFixed(2);
    const clr = (88 + i * 0.9).toFixed(2);
    const clrEnd = Math.min(97.5, Number(clr) + 3).toFixed(2);
    animRules.push(
      `@keyframes rowk${i}{0%,${t0}%{opacity:0;transform:translateX(-10px)}${t1}%,${clr}%{opacity:1;transform:translateX(0)}${clrEnd}%,100%{opacity:0;transform:translateX(-6px)}}.ar${i}{animation:rowk${i} 12s ease-out infinite}`
    );

    const node = isHead
      ? `<rect x="${lineX - 6}" y="${y - 12}" width="12" height="12" rx="3" fill="${palette.card}" stroke="${palette.squares[4]}" stroke-width="2.4"/>`
      : `<rect x="${lineX - 4.5}" y="${y - 10.5}" width="9" height="9" rx="2" fill="${palette.squares[3]}"/>`;

    const headTag = isHead
      ? `<text x="162" y="${y}" class="t-acc" font-size="14" font-weight="700">(HEAD -&gt; main)</text>`
      : "";

    items.push(
      `<g class="ar${i}">
        ${node}
        <text x="82" y="${y}" class="t-sec" font-size="14" font-weight="400">${hash}</text>
        ${headTag}
        <text x="${msgX}" y="${y}" class="t-main" font-size="14.5" font-weight="400">${escapeXml(row.message)}</text>
        <text x="${width - 38}" y="${y}" text-anchor="end" class="t-sec" font-size="13.5" font-weight="400">${escapeXml(row.date)}</text>
      </g>`
    );
  });

  const body = `
${cardHeader(36, 42, width - 72, "about", "git log --graph", palette)}
<line class="branch-line" x1="${lineX}" y1="${lineTop}" x2="${lineX}" y2="${lineBottom}" stroke="${palette.squares[3]}" stroke-width="2.6" stroke-linecap="round"/>
${items.join("\n")}
`;

  const styles = `@media (prefers-reduced-motion: no-preference){
${animRules.join("\n")}
}`;

  return svgShell({
    width,
    height,
    title: "About — git log",
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildStackCard({ config, palette, mode, fontCss }) {
  const width = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileW = 136;
  const tileH = 104;
  const gapX = 17;
  const gapY = 16;
  const gridW = cols * tileW + (cols - 1) * gapX;
  const startX = Math.round((width - gridW) / 2);
  const startY = 74;
  const height = startY + rows * tileH + (rows - 1) * gapY + 30;

  const animRules = [];
  const tiles = tools.map((tool, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = startX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const rawIcon = getIconMarkup(tool.slug, "#000000");
    const color = readableIconColor(tool.color || rawIcon.brandHex, mode, palette);
    const icon = getIconMarkup(tool.slug, color);

    const t0 = (i * 1.15).toFixed(2);
    const t1 = (Number(t0) + 3.2).toFixed(2);
    const clr = (88 + (i / Math.max(1, tools.length)) * 5).toFixed(2);
    const clrEnd = Math.min(97.5, Number(clr) + 3).toFixed(2);
    animRules.push(
      `@keyframes stk${i}{0%,${t0}%{opacity:0;transform:scaleX(0.08)}${t1}%,${clr}%{opacity:1;transform:scaleX(1)}${clrEnd}%,100%{opacity:0;transform:scaleX(0.08)}}.st${i}{transform-box:fill-box;transform-origin:center;animation:stk${i} 12s cubic-bezier(.22,1,.36,1) infinite}`
    );

    const label = truncateText(tool.name, 14);
    const tileBg = mode === "dark" ? mixHex(palette.card, "#2A1517", 0.55) : mixHex(palette.card, "#F1E2DD", 0.45);
    return `<g class="st${i}">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${tileBg}" stroke="${palette.border}" stroke-width="1"/>
      <g transform="translate(${x + tileW / 2 - 20}, ${y + 19}) scale(1.6667)">${icon.markup}</g>
      <text x="${x + tileW / 2}" y="${y + tileH - 18}" text-anchor="middle" class="t-main" font-size="12.5" font-weight="400">${escapeXml(label)}</text>
    </g>`;
  });

  const body = `
${cardHeader(36, 42, width - 72, "stack", `ls ~/stack | wc -l  ${tools.length}`, palette)}
${tiles.join("\n")}
`;

  const styles = `@media (prefers-reduced-motion: no-preference){
${animRules.join("\n")}
}`;

  return svgShell({
    width,
    height,
    title: "Tech stack",
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildStatsCard({ data, isSample, palette, fontCss }) {
  const width = 630;
  const height = 360;
  const stats = data.stats;
  const items = [
    { label: "Commits", value: stats.commits || 0 },
    { label: "PRs", value: stats.prs || 0 },
    { label: "Issues", value: stats.issues || 0 },
    { label: "Stars", value: stats.stars || 0 },
    { label: "Repos", value: stats.repos || 0 },
  ];

  const maxVal = Math.max(10, ...items.map((x) => x.value));
  const maxBlocks = 10;
  const baseLineY = 278;
  const colW = 112;
  const blockW = 50;
  const blockH = 14;
  const blockGap = 4;
  const startX = Math.round((width - ((items.length - 1) * colW + blockW)) / 2);

  const animRules = [];
  const towers = [];

  items.forEach((item, colIdx) => {
    const bx = startX + colIdx * colW;
    const cx = bx + blockW / 2;
    // Log scale so small counts remain clearly visible
    const filled =
      item.value === 0
        ? 0
        : Math.max(
            1,
            Math.min(
              maxBlocks,
              Math.round((Math.log10(item.value + 1) / Math.log10(maxVal + 1)) * maxBlocks)
            )
          );

    // Subtle faint outline slot at base even when 0
    towers.push(
      `<rect x="${bx}" y="${baseLineY - blockH}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[0]}" opacity="0.65"/>`
    );

    for (let b = 0; b < filled; b++) {
      const by = baseLineY - blockH - b * (blockH + blockGap);
      const shadeIdx = Math.min(4, 1 + Math.floor(((b + 1) / Math.max(1, filled)) * 3.4));
      const delayPct = colIdx * 2.2 + b * 0.9;
      const t0 = delayPct.toFixed(2);
      const t1 = (delayPct + 3.2).toFixed(2);
      const clr = (88 + colIdx * 0.8 + b * 0.3).toFixed(2);
      const clrEnd = Math.min(97.5, Number(clr) + 3).toFixed(2);
      const kName = `sb${colIdx}_${b}`;
      animRules.push(
        `@keyframes ${kName}{0%,${t0}%{opacity:0;transform:translateY(-22px)}${t1}%,${clr}%{opacity:1;transform:translateY(0)}${clrEnd}%,100%{opacity:0;transform:translateY(10px)}}.${kName}{animation:${kName} 12s cubic-bezier(.22,1,.36,1) infinite}`
      );
      towers.push(
        `<rect class="${kName}" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[shadeIdx]}"/>`
      );
    }

    const numY =
      filled > 0
        ? baseLineY - filled * (blockH + blockGap) - 8
        : baseLineY - blockH - 10;
    const nt0 = (colIdx * 2.2 + filled * 0.9 + 1).toFixed(2);
    const nt1 = (Number(nt0) + 3).toFixed(2);
    animRules.push(
      `@keyframes sn${colIdx}{0%,${nt0}%{opacity:0}${nt1}%,88%{opacity:1}95%,100%{opacity:0}}.sn${colIdx}{animation:sn${colIdx} 12s ease-out infinite}`
    );

    towers.push(
      `<text class="t-main sn${colIdx}" x="${cx}" y="${numY}" text-anchor="middle" font-size="17" font-weight="700">${formatNumber(item.value)}</text>`,
      `<text class="t-sec" x="${cx}" y="${baseLineY + 26}" text-anchor="middle" font-size="13" font-weight="400">${item.label}</text>`
    );
  });

  const body = `
${cardHeader(30, 40, width - 60, "stats", "gh api user", palette, isSample)}
<line x1="34" y1="${baseLineY + 4}" x2="${width - 34}" y2="${baseLineY + 4}" stroke="${palette.border}" stroke-width="1"/>
${towers.join("\n")}
<text x="34" y="${height - 22}" class="t-sec" font-size="12" font-weight="400">${formatNumber(stats.followers || 0)} followers · public profile metrics</text>
`;

  const styles = `@media (prefers-reduced-motion: no-preference){
${animRules.join("\n")}
}`;

  return svgShell({
    width,
    height,
    title: "GitHub stats",
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildLanguagesCard({ data, isSample, palette, fontCss }) {
  const width = 630;
  const height = 360;
  const shares = allocate100Squares(data.languages || []);

  const gridX = 36;
  const gridY = 78;
  const cell = 20;
  const gap = 4;

  const squareColors = [];
  for (const s of shares) {
    for (let k = 0; k < s.squares; k++) {
      squareColors.push(s.color);
    }
  }
  while (squareColors.length < 100) {
    squareColors.push(palette.squares[0]);
  }

  const buckets = 25;
  const rects = [];
  const animRules = [];
  for (let b = 0; b < buckets; b++) {
    const t0 = (b * 0.72).toFixed(2);
    const t1 = (Number(t0) + 2.4).toFixed(2);
    const clr = (88 + b * 0.25).toFixed(2);
    const clrEnd = Math.min(97.5, Number(clr) + 2.8).toFixed(2);
    animRules.push(
      `@keyframes lk${b}{0%,${t0}%{opacity:0.1;transform:scale(0.5)}${t1}%,${clr}%{opacity:1;transform:scale(1)}${clrEnd}%,100%{opacity:0.1;transform:scale(0.5)}}.l${b}{transform-box:fill-box;transform-origin:center;animation:lk${b} 12s cubic-bezier(.22,1,.36,1) infinite}`
    );
  }

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * (cell + gap);
    const y = gridY + r * (cell + gap);
    const b = Math.min(buckets - 1, Math.floor((i / 100) * buckets));
    rects.push(
      `<rect class="l${b}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${squareColors[i]}"/>`
    );
  }

  const legendX = 312;
  const legendStartY = 100;
  const legend = shares.length
    ? shares.map((s, idx) => {
        const y = legendStartY + idx * 34;
        return `<g>
          <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="3.5" fill="${s.color}"/>
          <text x="${legendX + 24}" y="${y}" class="t-main" font-size="14" font-weight="400">${escapeXml(truncateText(s.name, 16))}</text>
          <text x="${width - 36}" y="${y}" text-anchor="end" class="t-sec" font-size="14" font-weight="700">${s.percent}%</text>
        </g>`;
      })
    : [
        `<text x="${legendX}" y="${legendStartY + 20}" class="t-sec" font-size="13.5">No language data yet</text>`,
      ];

  const body = `
${cardHeader(30, 40, width - 60, "languages", "1 sq = 1%", palette, isSample)}
<g>${rects.join("")}</g>
<g>${legend.join("\n")}</g>
<text x="${gridX}" y="${height - 22}" class="t-sec" font-size="12" font-weight="400">${shares.length ? `${shares.length} languages across public repos` : "Waiting for GitHub data"}</text>
`;

  const styles = `@media (prefers-reduced-motion: no-preference){
${animRules.join("\n")}
}`;

  return svgShell({
    width,
    height,
    title: "Top languages",
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildStreakCard({ data, isSample, palette, fontCss }) {
  const width = 1280;
  const height = 318;
  const weeks = (data.contributions?.weeks || []).slice(-53);
  const streak = computeStreaks(weeks);
  const total = data.contributions?.total ?? streak.days.reduce((s, d) => s + d.count, 0);

  const cell = 12;
  const gap = 3;
  const step = cell + gap;
  const gridX = 42;
  const gridY = 104;
  const maxCount = Math.max(4, ...streak.days.map((d) => d.count));

  const monthStarts = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const first = week[0];
    if (!first) return;
    const m = new Date(first.date + "T00:00:00Z").getUTCMonth();
    if (m !== lastMonth) {
      lastMonth = m;
      const label = new Date(first.date + "T00:00:00Z").toLocaleDateString("en-US", {
        month: "short",
        timeZone: "UTC",
      });
      monthStarts.push({ wi, label });
    }
  });
  const monthLabels = monthStarts
    .filter((entry, idx) => {
      if (idx === 0 && monthStarts[1] && monthStarts[1].wi - entry.wi < 3) return false;
      return true;
    })
    .map(
      (entry) =>
        `<text x="${gridX + entry.wi * step}" y="${gridY - 12}" class="t-sec" font-size="11.5">${entry.label}</text>`
    );

  const sortedLongest = [...streak.longestDates].sort();
  const longestIndexMap = new Map(sortedLongest.map((d, i) => [d, i]));

  const squares = [];
  const animRules = [];
  const buildBuckets = 24;
  for (let b = 0; b < buildBuckets; b++) {
    const t0 = (b * 0.55).toFixed(2);
    const t1 = (Number(t0) + 2.2).toFixed(2);
    const clr = (88 + b * 0.25).toFixed(2);
    const clrEnd = Math.min(97.5, Number(clr) + 2.8).toFixed(2);
    animRules.push(
      `@keyframes gk${b}{0%,${t0}%{opacity:0.15}${t1}%,${clr}%{opacity:1}${clrEnd}%,100%{opacity:0.15}}.g${b}{animation:gk${b} 13s ease-out infinite}`
    );
  }

  // Highlight longest streak day-by-day after base grid finishes building
  const streakLen = Math.max(1, sortedLongest.length);
  sortedLongest.forEach((_, idx) => {
    const t0 = (19 + (idx / streakLen) * 18).toFixed(2);
    const t1 = (Number(t0) + 2.2).toFixed(2);
    const clr = 91;
    animRules.push(
      `@keyframes stkday${idx}{0%,${t0}%{fill:${palette.squares[2]};opacity:0.75}${t1}%,${clr}%{fill:${palette.squares[4]};opacity:1}96%,100%{fill:${palette.squares[1]};opacity:0.2}}.sd${idx}{animation:stkday${idx} 13s ease-in-out infinite}`
    );
  });

  weeks.forEach((week, wi) => {
    for (const day of week) {
      const x = gridX + wi * step;
      const y = gridY + (day.weekday ?? 0) * step;
      let lvl = 0;
      if (day.count > 0) {
        lvl = Math.min(4, 1 + Math.floor((day.count / maxCount) * 3.4));
      }
      const inLongest = longestIndexMap.has(day.date);
      const cls = inLongest
        ? `sd${longestIndexMap.get(day.date)}`
        : `g${Math.min(buildBuckets - 1, Math.floor((wi / Math.max(1, weeks.length)) * buildBuckets))}`;
      squares.push(
        `<rect class="${cls}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${palette.squares[inLongest ? 4 : lvl]}"/>`
      );
    }
  });

  // Less -> More legend
  const legendY = gridY + 7 * step + 22;
  const legendItems = [
    `<text x="${gridX}" y="${legendY + 10}" class="t-sec" font-size="11.5">Less</text>`,
    ...palette.squares.map(
      (col, i) =>
        `<rect x="${gridX + 38 + i * 16}" y="${legendY - 1}" width="12" height="12" rx="2.5" fill="${col}"/>`
    ),
    `<text x="${gridX + 38 + 5 * 16 + 4}" y="${legendY + 10}" class="t-sec" font-size="11.5">More</text>`,
    `<rect x="${gridX + 220}" y="${legendY - 1}" width="12" height="12" rx="2.5" fill="${palette.squares[4]}"/>`,
    `<text x="${gridX + 239}" y="${legendY + 10}" class="t-sec" font-size="11.5">Longest streak</text>`,
  ];

  const firstDay = streak.days[0]?.date;
  const lastDay = streak.days[streak.days.length - 1]?.date;
  const totalRange = firstDay && lastDay ? `${formatMonthDayYear(firstDay)} – ${formatMonthDayYear(lastDay)}` : "past year";
  const currentRange =
    streak.current > 0 && streak.currentStart && streak.currentEnd
      ? `${formatShortDate(streak.currentStart)} – ${formatShortDate(streak.currentEnd)}`
      : "no active streak";
  const longestRange =
    streak.longest > 0 && streak.longestStart && streak.longestEnd
      ? `${formatShortDate(streak.longestStart)} – ${formatShortDate(streak.longestEnd)}`
      : "no streak yet";

  const panelX = 876;
  const metrics = [
    { label: "Total contributions", value: formatNumber(total), sub: totalRange, accent: false },
    { label: "Current streak", value: `${streak.current}d`, sub: currentRange, accent: false },
    { label: "Longest streak", value: `${streak.longest}d`, sub: longestRange, accent: true },
  ];

  const metricMarkup = metrics.map((m, i) => {
    const my = 104 + i * 70;
    return `<g>
      <text x="${panelX}" y="${my}" class="${m.accent ? "t-acc" : "t-main"}" font-size="28" font-weight="700">${escapeXml(m.value)}</text>
      <text x="${panelX + 116}" y="${my - 9}" class="t-main" font-size="13.5" font-weight="700">${escapeXml(m.label)}</text>
      <text x="${panelX + 116}" y="${my + 9}" class="t-sec" font-size="12" font-weight="400">${escapeXml(m.sub)}</text>
    </g>`;
  });

  const body = `
${cardHeader(36, 42, width - 72, "streak", "last 365 days", palette, isSample)}
<g>${monthLabels.join("")}</g>
<g>${squares.join("")}</g>
<g>${legendItems.join("")}</g>
<line x1="850" y1="78" x2="850" y2="${height - 34}" stroke="${palette.border}" stroke-width="1"/>
<g>${metricMarkup.join("\n")}</g>
`;

  const styles = `@media (prefers-reduced-motion: no-preference){
${animRules.join("\n")}
}`;

  return svgShell({
    width,
    height,
    title: "Contribution streak",
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildProjectsHeaderCard({ config, palette, fontCss }) {
  const width = 1280;
  const height = 66;
  const count = (config.projects || []).length;
  const barSquares = Array.from({ length: 8 }, (_, i) => {
    const x = width - 38 - (8 - i) * 14;
    return `<rect class="ph${i}" x="${x}" y="27" width="10" height="10" rx="2.5" fill="${palette.squares[Math.min(4, 1 + (i % 4))]}"/>`;
  }).join("");

  const animRules = Array.from({ length: 8 }, (_, i) => {
    const t0 = (i * 2.1).toFixed(2);
    const t1 = (Number(t0) + 3).toFixed(2);
    return `@keyframes phk${i}{0%,${t0}%{opacity:0.2}${t1}%,88%{opacity:1}95%,100%{opacity:0.2}}.ph${i}{animation:phk${i} 12s ease-in-out infinite}`;
  });

  const body = `
${cardHeader(36, 38, width - 72, "projects", `${count} selected repositories`, palette)}
<g>${barSquares}</g>
`;
  const styles = `@media (prefers-reduced-motion: no-preference){${animRules.join("\n")}}`;

  return svgShell({
    width,
    height,
    title: "Selected projects",
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildProjectCard({ project, idx, palette, mode, fontCss }) {
  const width = 630;
  const height = 186;
  const descLines = wrapText(project.description, 56, 2);

  // Corner pixel bar that ripples softly
  const pips = Array.from({ length: 4 }, (_, i) => {
    const col = i === 3 ? palette.squares[4] : palette.squares[i + 1];
    return `<rect class="pp${i}" x="${width - 30 - (4 - i) * 13}" y="30" width="9" height="9" rx="2" fill="${col}"/>`;
  }).join("");

  const animRules = Array.from({ length: 4 }, (_, i) => {
    const t0 = (idx * 2.5 + i * 1.8).toFixed(2);
    const t1 = (Number(t0) + 3).toFixed(2);
    return `@keyframes ppk${i}{0%,${t0}%{opacity:0.25}${t1}%,88%{opacity:1}95%,100%{opacity:0.25}}.pp${i}{animation:ppk${i} 12s ease-in-out infinite}`;
  });
  animRules.push(
    `@keyframes pcard{0%,${(idx * 2).toFixed(1)}%{opacity:0.15;transform:translateY(8px)}${(idx * 2 + 5).toFixed(1)}%,89%{opacity:1;transform:translateY(0)}96%,100%{opacity:0.15;transform:translateY(4px)}}.pbody{animation:pcard 12s cubic-bezier(.22,1,.36,1) infinite}`
  );

  let tagX = width - 30;
  const tagBg = mode === "dark" ? mixHex(palette.card, "#2A1517", 0.7) : palette.squares[0];
  const tagsMarkup = [...(project.tags || [])]
    .slice(0, 3)
    .reverse()
    .map((tag) => {
      const tw = Math.max(52, Math.round(tag.length * 7.6 + 20));
      tagX -= tw;
      const out = `<g>
        <rect x="${tagX}" y="${height - 44}" width="${tw}" height="24" rx="12" fill="${tagBg}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${tagX + tw / 2}" y="${height - 28}" text-anchor="middle" class="t-sec" font-size="11.5" font-weight="400">${escapeXml(tag)}</text>
      </g>`;
      tagX -= 8;
      return out;
    })
    .join("");

  const body = `
<g class="pbody">
  <rect x="30" y="30" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
  <text x="48" y="40" class="t-main" font-size="17" font-weight="700">${escapeXml(truncateText(project.name, 30))}</text>
  <g>${pips}</g>
  ${descLines
    .map(
      (line, li) =>
        `<text x="30" y="${78 + li * 23}" class="t-sec" font-size="13.5" font-weight="400">${escapeXml(line)}</text>`
    )
    .join("\n  ")}
  <line x1="30" y1="${height - 56}" x2="${width - 30}" y2="${height - 56}" stroke="${palette.border}" stroke-width="1"/>
  <rect x="30" y="${height - 37}" width="10" height="10" rx="5" fill="${project.languageColor || palette.squares[3]}"/>
  <text x="48" y="${height - 27.5}" class="t-main" font-size="13" font-weight="400">${escapeXml(project.language || "Code")}</text>
  <g>${tagsMarkup}</g>
</g>
`;

  const styles = `@media (prefers-reduced-motion: no-preference){${animRules.join("\n")}}`;

  return svgShell({
    width,
    height,
    title: `${project.name} — ${project.description}`,
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildLinkCard({ link, idx, palette, mode, fontCss }) {
  const width = 308;
  const height = 94;
  const iconRaw = getIconMarkup(link.icon, palette.text);
  const badgeBg = mode === "dark" ? mixHex(palette.card, "#2A1517", 0.75) : palette.squares[0];
  const animRules = [
    `@keyframes lcard${idx}{0%,${(idx * 2.2).toFixed(1)}%{opacity:0.2;transform:translateY(6px)}${(idx * 2.2 + 5).toFixed(1)}%,89%{opacity:1;transform:translateY(0)}96%,100%{opacity:0.2;transform:translateY(4px)}}.lc${idx}{animation:lcard${idx} 12s cubic-bezier(.22,1,.36,1) infinite}`,
    `@keyframes ldot${idx}{0%,${(idx * 2.5 + 3).toFixed(1)}%{fill:${palette.squares[1]}} ${(idx * 2.5 + 7).toFixed(1)}%,88%{fill:${palette.squares[4]}}96%,100%{fill:${palette.squares[1]}}}.ld${idx}{animation:ldot${idx} 12s ease-in-out infinite}`,
  ];

  const sub = truncateText(link.sublabel || "", 26);
  const subFontSize = sub.length > 18 ? 10.6 : 12;
  const body = `
<g class="lc${idx}">
  <rect x="20" y="21" width="52" height="52" rx="12" fill="${badgeBg}" stroke="${palette.border}" stroke-width="1"/>
  <g transform="translate(34, 35) scale(1)">${iconRaw.markup}</g>
  <text x="84" y="44" class="t-main" font-size="16" font-weight="700">${escapeXml(link.label)}</text>
  <text x="84" y="64" class="t-sec" font-size="${subFontSize}" font-weight="400">${escapeXml(sub)}</text>
  <rect class="ld${idx}" x="${width - 26}" y="18" width="9" height="9" rx="2" fill="${palette.squares[3]}"/>
</g>
`;

  const styles = `@media (prefers-reduced-motion: no-preference){${animRules.join("\n")}}`;

  return svgShell({
    width,
    height,
    title: `${link.label} (${link.sublabel || link.url})`,
    palette,
    fontCss,
    styles,
    body,
  });
}

function buildFooterCard({ palette, fontCss }) {
  const width = 1280;
  const height = 132;
  const squaresCount = 34;
  const sqW = 28;
  const sqH = 16;
  const sqGap = 7;
  const barX = 38;
  const barY = 58;

  const rects = [];
  const animRules = [];
  for (let i = 0; i < squaresCount; i++) {
    const x = barX + i * (sqW + sqGap);
    const t0 = (4 + (i / squaresCount) * 20).toFixed(2);
    const t1 = (Number(t0) + 1.8).toFixed(2);
    const shade = i === squaresCount - 1 ? palette.squares[4] : palette.squares[Math.min(3, 1 + Math.floor((i / squaresCount) * 2.6))];
    animRules.push(
      `@keyframes fp${i}{0%,${t0}%{fill:${palette.squares[0]};opacity:0.55}${t1}%,88%{fill:${shade};opacity:1}95%,100%{fill:${palette.squares[0]};opacity:0.45}}.fp${i}{animation:fp${i} 11s ease-out infinite}`
    );
    rects.push(
      `<rect class="fp${i}" x="${x}" y="${barY}" width="${sqW}" height="${sqH}" rx="4" fill="${shade}"/>`
    );
  }

  animRules.push(
    `@keyframes fdone{0%,25%{opacity:0;transform:translateY(4px)}30%,88%{opacity:1;transform:translateY(0)}95%,100%{opacity:0;transform:translateY(2px)}}.fdone{animation:fdone 11s ease-out infinite}`
  );

  const body = `
<text x="${barX}" y="40" class="t-acc" font-size="15" font-weight="700">$</text>
<text x="${barX + 18}" y="40" class="t-main" font-size="15" font-weight="700">git push origin main</text>
<text x="${width - 38}" y="40" text-anchor="end" class="t-sec" font-size="12.5" font-weight="400">built out of squares</text>
<g>${rects.join("")}</g>
<g class="fdone">
  <rect x="${barX}" y="94" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
  <text x="${barX + 18}" y="104" class="t-main" font-size="14" font-weight="700">Everything up-to-date</text>
</g>
`;

  const styles = `@media (prefers-reduced-motion: no-preference){${animRules.join("\n")}}`;

  return svgShell({
    width,
    height,
    title: "git push origin main — Everything up-to-date",
    palette,
    fontCss,
    styles,
    body,
  });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg"><img alt="${escapeXml(alt)}" src="./profile/cards/${name}-dark.svg" width="${widthAttr}"></picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const row = projects
      .slice(i, i + 2)
      .map(
        (p, j) =>
          `<a href="${escapeXml(p.url)}">${pictureTag(`project-${i + j + 1}`, `${p.name}: ${p.description}`, "49%")}</a>`
      )
      .join("&nbsp;");
    projectRows.push(`<p align="center">${row}</p>`);
  }

  const linkRow = links
    .map(
      (l, i) =>
        `<a href="${escapeXml(l.url)}">${pictureTag(`link-${i + 1}`, `${l.label} — ${l.sublabel || l.url}`, "23%")}</a>`
    )
    .join("&nbsp;");

  return `<p align="center">
  ${pictureTag("header", `${config.shortName || config.username} — ${config.role}, ${config.location}`, "100%")}
</p>

<p align="center">
  ${pictureTag("about", "About — git log timeline", "100%")}
</p>

<p align="center">
  ${pictureTag("stack", `Tech stack (${(config.stack || []).map((s) => s.name).join(", ")})`, "100%")}
</p>

<p align="center">
  ${pictureTag("stats", "GitHub statistics", "49%")}&nbsp;${pictureTag("languages", "Programming languages breakdown", "49%")}
</p>

<p align="center">
  ${pictureTag("streak", "GitHub contribution streak calendar", "100%")}
</p>

<p align="center">
  ${pictureTag("projects-header", "Selected projects", "100%")}
</p>

${projectRows.join("\n\n")}

<p align="center">
  ${linkRow}
</p>

<p align="center">
  ${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}
</p>
`;
}

async function main() {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  const hasRealData = existsSync(dataPath);
  const data = hasRealData ? JSON.parse(await readFile(dataPath, "utf8")) : buildSampleData(config);
  const isSample = !hasRealData || data.source !== "github-graphql";

  const fontBufs = {
    reg: await readFile(FONT_REGULAR_PATH),
    bold: await readFile(FONT_BOLD_PATH),
    extReg: existsSync(FONT_EXT_REGULAR_PATH) ? await readFile(FONT_EXT_REGULAR_PATH) : null,
    extBold: existsSync(FONT_EXT_BOLD_PATH) ? await readFile(FONT_EXT_BOLD_PATH) : null,
  };

  const avatarGrid = await loadAvatarGrid(
    config.avatar || "profile/avatar.jpg",
    config.avatarMode || "portrait"
  );
  await mkdir(cardsDir, { recursive: true });

  const specs = [
    {
      name: "header",
      chars: `${config.shortName}${config.username}${config.role}${config.location}`,
      render: (palette, mode, fontCss) =>
        buildHeaderCard({ config, avatarGrid, palette, mode, fontCss }),
    },
    {
      name: "about",
      chars: `about git log --graph (HEAD -> main) 0123456789abcdef ${(config.about || []).map((a) => a.message + a.date).join("")}`,
      render: (palette, mode, fontCss) => buildAboutCard({ config, palette, fontCss }),
    },
    {
      name: "stack",
      chars: `stack ls ~/stack | wc -l 0123456789…${(config.stack || []).map((s) => s.name).join("")}`,
      render: (palette, mode, fontCss) => buildStackCard({ config, palette, mode, fontCss }),
    },
    {
      name: "stats",
      chars: `stats gh api user Commits PRs Issues Stars Repos followers · public profile metrics 0123456789,${sampleBadgeText(isSample)}`,
      render: (palette, mode, fontCss) => buildStatsCard({ data, isSample, palette, fontCss }),
    },
    {
      name: "languages",
      chars: `languages 1 sq = 1% 0123456789% Other across public repos Waiting for GitHub data No language data yet…${sampleBadgeText(isSample)}${(data.languages || []).map((l) => l.name).join("")}`,
      render: (palette, mode, fontCss) =>
        buildLanguagesCard({ data, isSample, palette, fontCss }),
    },
    {
      name: "streak",
      chars: `streak last 365 days JanFebMarAprMayJunJulAugSepOctNovDec Less More Longest streak Total contributions Current streak no active streak yet past year 0123456789,d–${sampleBadgeText(isSample)}`,
      render: (palette, mode, fontCss) => buildStreakCard({ data, isSample, palette, fontCss }),
    },
    {
      name: "projects-header",
      chars: `projects ${(config.projects || []).length} selected repositories`,
      render: (palette, mode, fontCss) => buildProjectsHeaderCard({ config, palette, fontCss }),
    },
    ...(config.projects || []).slice(0, 4).map((project, idx) => ({
      name: `project-${idx + 1}`,
      chars: `${project.name}${project.description}${project.language || "Code"}${(project.tags || []).join("")}…`,
      render: (palette, mode, fontCss) =>
        buildProjectCard({ project, idx, palette, mode, fontCss }),
    })),
    ...(config.links || []).slice(0, 4).map((link, idx) => ({
      name: `link-${idx + 1}`,
      chars: `${link.label}${link.sublabel || ""}…`,
      render: (palette, mode, fontCss) => buildLinkCard({ link, idx, palette, mode, fontCss }),
    })),
    {
      name: "footer",
      chars: `$ git push origin main built out of squares Everything up-to-date`,
      render: (palette, mode, fontCss) => buildFooterCard({ palette, fontCss }),
    },
  ];

  let written = 0;
  for (const spec of specs) {
    const fontCss = await buildFontSubsetData(fontBufs, spec.chars);
    for (const mode of ["light", "dark"]) {
      const palette = config.colors[mode];
      const svg = spec.render(palette, mode, fontCss);
      await writeFile(path.join(cardsDir, `${spec.name}-${mode}.svg`), svg, "utf8");
      written += 1;
    }
  }

  await writeFile(readmePath, buildReadme(config), "utf8");
  console.log(
    `Rendered ${written} SVG cards (${isSample ? "sample data" : "real GitHub data"}) and updated README.md`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
