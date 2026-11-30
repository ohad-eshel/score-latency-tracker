# Score update latency — evidence package
**Date context:** 2026-11-29  
**Purpose:** Clear split — provider issues (LS / SR) vs our-side issues  
**Active LSports Tickets:** [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) (Cases #1, #2, #4) · [LS #229587](https://support.lsports.eu/hc/en-us/requests/229587) (Case #6 — Barcelona)  
**Active SportRadar Ticket:** `CSTCS0014861` (Case #2)

---

## Mitigations & Actions Taken So Far (2026-11-29)

To overcome the live score delay in the meantime, source priority was raised to **`6`** in top leagues:

| Competitions | Priority `6` Assigned To | Reason / Constraint |
|--------------|--------------------------|---------------------|
| **Serie A** (Italy), **Bundesliga** (Germany), **Ligue 1** (France), **Eredivisie** (Netherlands), **La Liga** (Spain) | `OPTA_RB` + `SportRadar_Push` (`SR PUSH`) | Fast primary feeds where RunningBall is available |
| **Premier League** (England) | `SportRadar_Push` (`SR PUSH`) + `LSpush` | No `OPTA_RB` coverage in Premier League |

### Where We Stand
1. **Mitigation live:** Priority `6` active across the 6 top leagues above — monitor next live matchdays to verify whether `CurrResult` updates faster without waiting on slower secondary scanners.
2. **LSports score latency (`#229416` & `#229587`):** Waiting on LSports responses for Cases #1, #2, #4 (`#229416`) and Case #6 — Barcelona full-match goal-by-goal delay (`#229587`).
3. **SportRadar timestamps (`CSTCS0014861`):** Waiting on SR explanation of `event.time` vs `updated_time` / `match_situation.updated_at` (Case #2), plus investigating Case #7 (Arsenal 1–1).
4. **Internal RCA:** Still need to check our-side ~10s ingestion lag (Case #3) and ~5s `SportRadar_Push` handling lag (Case #5).

---

## Summary — Fault owner breakdown

| Case | Match | Score | 365 Game ID | LS GameID | Fault owner | Issue (1-line) | Gap | Forward to |
|------|--------|-------|-------------|-----------|-------------|----------------|-----|------------|
| **1** | Liverpool–Everton | 1:0 | **`4741988`** | `20813475` | **LSports** | LS lines moved ~10s before LS score push on same MsgGuid. | ~10s | [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) |
| **2** | Liverpool–Everton | 1:1 | **`4741988`** | `20813475` | **LS + SR** | LS & SR both ~4–8s late; SR `event.time` precedes update fields by 7–8s. | ~8s | [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) + SR `CSTCS0014861` |
| **3** | Udinese–Fiorentina | 2:0 | **`4732612`** | `20823183` | **Our side** | ~10s internal lag between LS message timestamp and our receive/apply. | ~10s | Internal — not LS |
| **4** | Fulham–Bournemouth | 2:1 (min 61) | **`4741987`** | `20813470` | **LSports** | LSpush arrived ~9s after goal was already received from other sources. | ~9s | [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) |
| **5** | Crystal Palace–Hull City | 2:3 (min ~90+/94) | **`4741989`** | — | **Our side** | LS held for 2nd scanner on `CurrResult` + 5s internal handling lag on SRpush. | ~7s | Internal |
| **6** | Deportivo A Coruña–FC Barcelona | All goals (FT 1:5) | **`4750779`** | `20827475` | **LSports** | LS delayed on every goal in match (6s–25s slower across all 8 score updates). | ~14s avg | [LS #229587](https://support.lsports.eu/hc/en-us/requests/229587) · [Trade360 Logs](https://platform.lsports.eu/trade360/logs/inplay?sportId=6046&search=20827475&curtainPropertyId=20827475&curtain-messageTypeText=2&curtain-sportId=6046) |
| **7** | Arsenal–Manchester City | 1:1 (min 40) | **`4741992`** | — | **TBD** | 1-1 equalizer arrived very late from `SRPUSH` — need to investigate SR payload vs our receive. | TBD | [CMS Report](https://new-cms.365scores.com/entities/games/4741992?tab=full-report&repScore=%5B%221-1%22%5D&repSize=500) |

---

## PROVIDER ISSUES (send to LS / SR)

### Case 1 — Liverpool vs Everton — 1:0 Liverpool  
**Fault owner: LSports** · **Ticket:** [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416)  
**365 Game ID:** `4741988` · **LS GameID:** `20813475`

| # | Event | Time | Ref | Details |
|---|--------|------|-----|---------|
| 1 | Lines update | **12:05:38** | MsgGuid `70d9e987-334c-4093-afe1-fd1171099b41` | Rates: 9 → 5.5 → 1.3 |
| 2 | Score push (1–0) received & applied | **12:05:48** | MsgGuid `70d9e987-334c-4093-afe1-fd1171099b41` | Score updated on our side |

**Issue:** Lines moved ~10s before the score push for the same goal — late score on LS feed.  
**Soft only:** Sofa phone ~12s earlier (not official Sofa API time).

---

### Case 2 — Liverpool vs Everton — 1:1  
**Fault owner: LSports + SportRadar** · **Tickets:** [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416) + SR `CSTCS0014861`  
**365 Game ID:** `4741988` · **LS GameID:** `20813475` · **SR Event ID / Tag:** `3016771540`

| Partner | Event | Time | Ref |
|---------|--------|------|-----|
| LSports | Score push received & applied | **12:25:31** | MsgGuid `851d1edb-e56a-4bf7-998a-078779eacde2` |
| SportRadar | `score_change` | **12:25:22** → **12:25:29/30** | Event ID `3016771540` · 2026-11-29 |

#### SR Soccer Push — timestamp fields
- `event.time`: `2026-11-29T12:25:22+00:00`
- `event.updated_time`: `2026-11-29T12:25:29+00:00`
- `match_situation.updated_at`: `2026-11-29T12:25:30+00:00`

**Implication:** ~7–8s gap between `event.time` and update fields. If `event.time` is actionable, we could potentially surface the score ~7–8s earlier. Ran sent an inquiry to SportRadar Support to clarify field semantics.

---

### Case 4 — Fulham vs Bournemouth — 2:1 (minute 61)  
**Fault owner: LSports** · **Ticket:** [LS #229416](https://support.lsports.eu/hc/en-us/requests/229416)  
**365 Game ID:** `4741987` · **LS GameID:** `20813470` · **MsgGuid:** `15dd23fb-6829-48ef-8f84-5858a2998a3f`

| Event | Time |
|--------|------|
| Received from other sources | **15:28:03** |
| LSpush arrived | **15:28:12** |

**Gap:** ~9 seconds after we already received the goal from other sources.

---

## OUR-SIDE / INTERNAL ISSUES

### Case 3 — Udinese vs Fiorentina — 2:0  
**Fault owner: Our pipeline / receive path**  
**365 Game ID:** `4732612` · **LS GameID:** `20823183` · **MsgGuid:** `e7f6dde4-da8b-4968-9912-5345dd49d6a1`

| Side | Time |
|------|------|
| LSports message timestamp | **13:04:16.726** |
| Our side (received / applied) | **13:04:26** |

**Issue:** ~10s delay between LS message timestamp and our receive/apply. Do **not** include on LS ticket.

---

### Case 5 — Crystal Palace vs Hull City — 2:3  
**Fault owner: Our side (CurrResult gate + SR handling)**  
**365 Game ID:** `4741989` · **Competitors:** Crystal Palace (`10`), Hull City (`11`) · **SR external ID:** `2090048402`

| # | Source | Arrive | Handle / note | Minute | Score |
|---|--------|--------|---------------|--------|-------|
| 495 | `LSportScanner.PushService.Games` | **15:59:17** | **15:59:17** — held, waiting for 2nd scanner on `CurrResult` | 94 | 2-3 |
| 494 | `SportRadar_Push` | **15:59:19** | **15:59:24** (red clock — ~5s handling delay) | 90 | 2-3 |

---

### Case 6 — Deportivo A Coruña vs FC Barcelona — All goals (FT 1:5)  
**Fault owner: LSports** · **Ticket:** [LS #229587](https://support.lsports.eu/hc/en-us/requests/229587)  
**365 Game ID:** `4750779` · **LS GameID:** `20827475` · **Trade360 InPlay Logs:** [Open logs](https://platform.lsports.eu/trade360/logs/inplay?sportId=6046&search=20827475&curtainPropertyId=20827475&curtain-messageTypeText=2&curtain-sportId=6046)

*(Note: LSports logs issue `#229433` is no longer relevant; full match comparison confirms consistent LSports delay on every goal vs `OPTA_RB`.)*

| Seq | Score | `OPTA_RB` (internal ref) | `LSportScanner` (final delivery) | Delay (LS vs ref) |
|-----|-------|--------------------------|----------------------------------|-------------------|
| 2 | `0-1` | **15:18:07** | **15:18:18** *(col 1: 15:18:11)* | **+11s** |
| 3 | `1-1` | **15:25:24** | **15:25:30** | **+6s** |
| 4 | `1-2` | **15:36:35** | **15:36:47** *(col 1: 15:36:39)* | **+12s** |
| 5 | `1-3` | **16:27:26** | **16:27:38** *(col 1: 16:27:28)* | **+12s** |
| 6 | `1-4` (initial) | **16:35:25** | **16:35:50** | **+25s** |
| 7 | `1-3` (correction) | **16:35:52** | **16:35:59** | **+7s** |
| 8 | `1-4` | **17:00:17** | **17:00:42** | **+25s** |
| 9 | `1-5` | **17:08:23** | **17:08:40** *(MsgGuid `07e02e84-8a25-423b-a45d-1aadef6920fe`)* | **+17s** |

---

## UNDER INVESTIGATION

---

### Case 7 — Arsenal vs Manchester City — 1:1 (minute 40)  
**Fault owner: TBD (investigating SRPUSH delay)**  
**365 Game ID:** `4741992` · **CMS Link:** [Full Report (1-1)](https://new-cms.365scores.com/entities/games/4741992?tab=full-report&repScore=%5B%221-1%22%5D&repSize=500)

**Issue:** Arsenal's `1-1` equalizer (minute 40) arrived very late from `SRPUSH` — notably **after** Premier League already had `SR PUSH` and `LSPUSH` raised to Priority `6`.  
**Next step:** Pull exact timestamps from the CMS report + SportRadar payload (`event.time` vs `updated_time` vs `match_situation.updated_at` vs our handling clock) to determine whether SportRadar published late (add to `CSTCS0014861`) or our side delayed handling.

---

## Pending / not locked
- Liverpool–Everton 0–1 · `365: 4741988` · `LS: 20813475` · MsgGuid `e4944aba-ad13-430a-96c7-84f7c59ce239`
