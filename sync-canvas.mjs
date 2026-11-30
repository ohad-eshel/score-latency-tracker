#!/usr/bin/env node
/**
 * Syncs `data/cases.json` <-> Cursor Canvas (`score-latency-tracker.canvas.tsx`)
 * across any team member's machine (Windows or macOS/Linux).
 *
 * Usage:
 *   node sync-canvas.mjs
 *
 * What it does:
 * 1. Automatically computes Cursor's local canvases folder for THIS repo path
 *    (e.g. ~/.cursor/projects/c-Users-ran-Projects-score-latency-tracker/canvases).
 * 2. If the user added or updated cases via the Canvas UI ("Log new case" or
 *    status/owner dropdowns), merges those changes from `.canvas.data.json`
 *    into `data/cases.json` so they can be shared with teammates.
 * 3. Injects the latest `data/cases.json` cases into `canvas/score-latency-tracker.canvas.tsx`
 *    and installs/updates the active Cursor Canvas file (bumping the state key
 *    when case count/content changes so Cursor immediately displays new cases).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_DIR = resolve(dirname(fileURLToPath(import.meta.url)));
const DATA_FILE = join(REPO_DIR, "data", "cases.json");
const REPO_CANVAS_DIR = join(REPO_DIR, "canvas");
const CANVAS_NAME = "score-latency-tracker.canvas.tsx";
const SIDECAR_NAME = "score-latency-tracker.canvas.data.json";
const REPO_CANVAS_FILE = join(REPO_CANVAS_DIR, CANVAS_NAME);

function workspaceSlugFromPath(absPath) {
  // Cursor maps workspace path to slug by replacing drive colon/slashes/dots with '-'
  // e.g. C:\Users\ohad\Projects\score-latency-tracker -> c-Users-ohad-Projects-score-latency-tracker
  const normalized = absPath.replace(/\\/g, "/");
  const withLowerDrive = normalized.replace(/^([A-Za-z]):/, (_, d) => d.toLowerCase());
  return withLowerDrive
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const SLUG = workspaceSlugFromPath(REPO_DIR);
const CURSOR_CANVASES_DIR = join(homedir(), ".cursor", "projects", SLUG, "canvases");
const ACTIVE_CANVAS_FILE = join(CURSOR_CANVASES_DIR, CANVAS_NAME);
const ACTIVE_SIDECAR_FILE = join(CURSOR_CANVASES_DIR, SIDECAR_NAME);

const BEGIN = "/* CASES-DATA:BEGIN */";
const END = "/* CASES-DATA:END */";

function fail(msg) {
  console.error(`sync-canvas failed: ${msg}`);
  process.exit(1);
}

if (!existsSync(DATA_FILE)) {
  fail(`Missing ${DATA_FILE}`);
}

const store = JSON.parse(readFileSync(DATA_FILE, "utf8"));
if (!Array.isArray(store.cases)) {
  fail(`data/cases.json does not contain a "cases" array.`);
}

// Step 1: Check if local Canvas UI sidecar has new/updated cases entered via the form
let uiMergedCount = 0;
let uiUpdatedCount = 0;
if (existsSync(ACTIVE_SIDECAR_FILE)) {
  try {
    const sidecar = JSON.parse(readFileSync(ACTIVE_SIDECAR_FILE, "utf8"));
    // Find the latest cases_v* key in sidecar
    const caseKeys = Object.keys(sidecar).filter((k) => /^cases_v\d+/.test(k));
    if (caseKeys.length > 0) {
      // Pick the highest version key
      caseKeys.sort((a, b) => {
        const na = Number(a.replace(/\D+/g, "")) || 0;
        const nb = Number(b.replace(/\D+/g, "")) || 0;
        return nb - na;
      });
      const uiCases = sidecar[caseKeys[0]];
      if (Array.isArray(uiCases)) {
        const byId = new Map(store.cases.map((c) => [c.id, c]));
        for (const uc of uiCases) {
          if (!uc || !uc.id) continue;
          if (!byId.has(uc.id)) {
            store.cases.push(uc);
            byId.set(uc.id, uc);
            uiMergedCount++;
          } else {
            const existing = byId.get(uc.id);
            // Sync status or owner updates made in the Canvas UI
            let changed = false;
            if (uc.status && uc.status !== existing.status) {
              existing.status = uc.status;
              changed = true;
            }
            if (uc.owner && uc.owner !== existing.owner) {
              existing.owner = uc.owner;
              changed = true;
            }
            if (changed) uiUpdatedCount++;
          }
        }
      }
    }
  } catch (err) {
    console.warn(`Warning: could not parse sidecar (${err.message})`);
  }
}

if (uiMergedCount > 0 || uiUpdatedCount > 0) {
  writeFileSync(DATA_FILE, JSON.stringify(store, null, 2) + "\n", "utf8");
}

// Step 2: Read canvas template (prefer active canvas if present, else repo copy)
const templatePath = existsSync(REPO_CANVAS_FILE)
  ? REPO_CANVAS_FILE
  : existsSync(ACTIVE_CANVAS_FILE)
  ? ACTIVE_CANVAS_FILE
  : null;

if (!templatePath) {
  fail(`Canvas source not found in ${REPO_CANVAS_FILE} or ${ACTIVE_CANVAS_FILE}`);
}

const source = readFileSync(templatePath, "utf8");
const beginIdx = source.indexOf(BEGIN);
const endIdx = source.indexOf(END);
if (beginIdx === -1 || endIdx === -1 || endIdx < beginIdx) {
  fail(`Markers ${BEGIN} ... ${END} not found in ${templatePath}`);
}

// Compute a deterministic state key hash from cases so new cases from teammates always load fresh
const casesJson = JSON.stringify(store.cases, null, 2);
let hash = 0;
for (let i = 0; i < casesJson.length; i++) {
  hash = (hash * 31 + casesJson.charCodeAt(i)) >>> 0;
}
const stateKey = `cases_v${store.cases.length}_${(hash % 10000).toString().padStart(4, "0")}`;

const eol = source.includes("\r\n") ? "\r\n" : "\n";
const dataBlock = `const SEED_CASES: LatencyCase[] = ${casesJson};`.replace(/\n/g, eol);

let updatedCanvas =
  source.slice(0, beginIdx) +
  BEGIN +
  eol +
  dataBlock +
  eol +
  source.slice(endIdx);

updatedCanvas = updatedCanvas.replace(
  /useCanvasState<LatencyCase\[\]>\("cases_v[^"]*"/,
  `useCanvasState<LatencyCase[]>("${stateKey}"`
);

// Step 3: Save both to repo `./canvas/` (for Git sharing) and to Cursor's active `canvases/` dir
mkdirSync(REPO_CANVAS_DIR, { recursive: true });
writeFileSync(REPO_CANVAS_FILE, updatedCanvas, "utf8");

mkdirSync(CURSOR_CANVASES_DIR, { recursive: true });
writeFileSync(ACTIVE_CANVAS_FILE, updatedCanvas, "utf8");

console.log(
  `Synced ${store.cases.length} cases` +
    (uiMergedCount ? ` (+${uiMergedCount} new from Canvas UI)` : "") +
    (uiUpdatedCount ? ` (${uiUpdatedCount} updated from Canvas UI)` : "") +
    ` ->\n  1) ${DATA_FILE}\n  2) ${REPO_CANVAS_FILE}\n  3) ${ACTIVE_CANVAS_FILE}`
);
