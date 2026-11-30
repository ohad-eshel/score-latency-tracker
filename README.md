# Score Update Latency — Evidence & Case Tracker

Investigation workspace for live score update latency (5–15s vs competitor apps), splitting **provider-side delays** (`LSports`, `SportRadar`) from **our-side pipeline / scanner confirmation delays**.

- **Interactive Dashboard (Cursor Canvas):** open `score-latency-tracker` in the Canvas panel (synced via `node sync-canvas.mjs`)
- **Detailed Evidence & Ticket Copy:** [`docs/evidence-package.md`](docs/evidence-package.md)
- **Structured Case Data:** [`data/cases.json`](data/cases.json)
- **Active LSports Ticket (PL Cases #1, #2, #4):** [LSports #229416](https://support.lsports.eu/hc/en-us/requests/229416)
- **Active LSports Ticket (Barcelona Case #6):** [LSports #229587](https://support.lsports.eu/hc/en-us/requests/229587)
- **Active SportRadar Ticket:** `CSTCS0014861` (Case #2)

## Team Workflow (How to Add & Sync Cases in Cursor)

1. **First time opening this folder in Cursor:** ask the Cursor Agent `"תתקין ותסנכרן לי את הדשבורד"` (or run `node sync-canvas.mjs`), then open `score-latency-tracker` in the Canvas panel.
2. **Adding a new case you investigated — two options:**
   - **Option A (in Cursor Chat — easiest):** paste the match, score, `365 ID`, `MsgGuid` / timestamps, and CMS link into chat and ask the Agent to add the case. The Agent automatically updates `data/cases.json`, `docs/evidence-package.md`, `README.md`, and refreshes the Canvas.
   - **Option B (inside the Canvas UI):** click **`Log new case`** at the top right of the Canvas, fill out the fields, and run `node sync-canvas.mjs` (or tell the Agent `"סנכרן ושמור את המקרים החדשים"`) so your UI entry is saved into `data/cases.json` for the rest of the team.
3. **Syncing with teammates:** run `git pull` -> `node sync-canvas.mjs` to receive new cases, and commit + `git push` (or ask the Agent `"תשמור ותעלה לצוות"`) to share yours.

## Mitigations Applied (2026-11-29)

Interim priority changes applied to reduce live score delay while provider tickets (`LS #229416`, `LS #229587`, `SR CSTCS0014861`) and internal RCAs are open:

| Competitions | Sources set to Priority `6` | Notes |
|--------------|-----------------------------|-------|
| **Serie A, Bundesliga, Ligue 1 (France), Eredivisie (Netherlands), La Liga** | `OPTA_RB`, `SportRadar_Push` (`SR PUSH`) | Prioritizes fast RunningBall + SR push feeds |
| **Premier League** | `SportRadar_Push` (`SR PUSH`), `LSpush` | `OPTA_RB` is not available in Premier League |

## Locked Cases Snapshot (2026-11-29)

| # | Match | Score | 365 ID | LS GameID | Fault owner | Issue (1-line) | Gap | Routing |
|---|-------|-------|--------|-----------|-------------|----------------|-----|---------|
| 1 | Liverpool vs Everton | 1:0 | `4741988` | `20813475` | LSports | LS lines moved ~10s before LS score push on same MsgGuid. | ~10s | [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) |
| 2 | Liverpool vs Everton | 1:1 | `4741988` | `20813475` | LS + SR | LS & SR both ~4–8s late; SR `event.time` precedes update fields by 7–8s. | ~8s | [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) + SR `CSTCS0014861` |
| 3 | Udinese vs Fiorentina | 2:0* | `4732612` | `20823183` | Our side | ~10s internal lag between LS message timestamp and our receive/apply. | ~10s | Internal RCA only |
| 4 | Fulham vs Bournemouth | 2:1 (min 61)* | `4741987` | `20813470` | LSports | LSpush arrived ~9s after goal was already received from other sources. | ~9s | [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) |
| 5 | Crystal Palace vs Hull City | 2:3 | `4741989` | — | Our side | LS held for 2nd scanner on `CurrResult` + 5s internal handling lag on SRpush. | ~7s | Internal RCA only |
| 6 | Deportivo A Coruña vs FC Barcelona | All goals (FT 1:5) | `4750779` | `20827475` | LSports | LS delayed on every goal in match (6s–25s slower across all 8 score updates). | ~14s avg | [LS #229587](https://support.lsports.eu/hc/en-us/requests/229587) · [Trade360 Logs](https://platform.lsports.eu/trade360/logs/inplay?sportId=6046&search=20827475&curtainPropertyId=20827475&curtain-messageTypeText=2&curtain-sportId=6046) |
| 7 | Arsenal vs Manchester City | 1:1 (min 40) | `4741992` | — | TBD | 1-1 equalizer arrived very late from `SRPUSH` — need to investigate SR payload vs our receive. | TBD | [CMS Full Report](https://new-cms.365scores.com/entities/games/4741992?tab=full-report&repScore=%5B%221-1%22%5D&repSize=500) |
