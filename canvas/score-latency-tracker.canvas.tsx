import {
  BarChart,
  Button,
  Callout,
  Card,
  CardBody,
  CardHeader,
  Code,
  CollapsibleSection,
  Divider,
  Grid,
  H1,
  H2,
  H3,
  Link,
  Pill,
  Row,
  Select,
  Spacer,
  Stack,
  Stat,
  Swatch,
  Table,
  Text,
  TextArea,
  TextInput,
  UsageBar,
  useCanvasState,
  useHostTheme,
  useMemo,
} from "cursor/canvas";

type OwnerBucket = "LS" | "LS_SR" | "US" | "TBD";
type ProviderChannel = "LSpush" | "SRpush" | "LSportScanner" | "Both";
type TicketStatus = "open" | "waiting" | "internal" | "pending" | "closed";

type LatencyCase = {
  id: string;
  caseNum: number | "P";
  date: string;
  match: string;
  score: string;
  gameId365: string;
  lsGameId: string;
  srRef?: string;
  msgGuid?: string;
  owner: OwnerBucket;
  provider: ProviderChannel;
  delaySeconds?: number;
  status: TicketStatus;
  loggedBy: string;
  ticketUrl?: string;
  ticketLabel?: string;
  srTicketId?: string;
  cmsUrl?: string;
  oneLiner: string;
  forwardTo: string;
  summary: string;
  timeline: { step: string; time: string; detail: string }[];
  actionNote: string;
};

const LS_TICKET_URL = "https://support.lsports.eu/hc/en-us/requests/229416";
const LS_TICKET_LABEL = "LS #229416";
const LS_BARCA_TICKET_URL = "https://support.lsports.eu/hc/en-us/requests/229587";
const LS_BARCA_TICKET_LABEL = "LS #229587";
const LS_BARCA_LOGS_URL =
  "https://platform.lsports.eu/trade360/logs/inplay?sportId=6046&search=20827475&curtainPropertyId=20827475&curtain-messageTypeText=2&curtain-sportId=6046";
const SR_TICKET_ID = "CSTCS0014861";

/* CASES-DATA:BEGIN */
const SEED_CASES: LatencyCase[] = [
  {
    "id": "case-1",
    "caseNum": 1,
    "date": "2026-11-29",
    "match": "Liverpool vs Everton",
    "score": "1:0 (min 5)",
    "gameId365": "4741988",
    "lsGameId": "20813475",
    "msgGuid": "70d9e987-334c-4093-afe1-fd1171099b41",
    "owner": "LS",
    "provider": "LSpush",
    "delaySeconds": 10,
    "status": "open",
    "loggedBy": "Ohad",
    "ticketUrl": "https://support.lsports.eu/hc/en-us/requests/229416",
    "ticketLabel": "LS #229416",
    "oneLiner": "LS lines moved ~10s before LS score push on same MsgGuid.",
    "forwardTo": "LSports #229416",
    "summary": "Lines moved ~10s before the score push on the same MsgGuid. Markets priced the goal at 12:05:38 while score arrived at 12:05:48.",
    "timeline": [
      {
        "step": "LS lines update",
        "time": "12:05:38",
        "detail": "Rates moved 9 -> 5.5 -> 1.3 (MsgGuid 70d9e987...)"
      },
      {
        "step": "LS score push (1-0) received & applied",
        "time": "12:05:48",
        "detail": "Same MsgGuid; Soft ref: Sofa phone ~12s earlier"
      }
    ],
    "actionNote": "Tracked on LSports ticket #229416 (Case 1). Ask LS why score lagged lines on GameID 20813475."
  },
  {
    "id": "case-2",
    "caseNum": 2,
    "date": "2026-11-29",
    "match": "Liverpool vs Everton",
    "score": "1:1 (min 25)",
    "gameId365": "4741988",
    "lsGameId": "20813475",
    "srRef": "3016771540",
    "msgGuid": "851d1edb-e56a-4bf7-998a-078779eacde2",
    "owner": "LS_SR",
    "provider": "Both",
    "delaySeconds": 8,
    "status": "waiting",
    "loggedBy": "Ran / Ohad",
    "ticketUrl": "https://support.lsports.eu/hc/en-us/requests/229416",
    "ticketLabel": "LS #229416",
    "srTicketId": "CSTCS0014861",
    "oneLiner": "LS & SR both ~4-8s late; SR event.time precedes update fields by 7-8s.",
    "forwardTo": "LSports #229416 (LS facts) + SR CSTCS0014861",
    "summary": "LS and SR arrived together (~12:25:30-31), no internal merge race. SR payload shows ~7-8s between event.time (12:25:22) and update fields (12:25:29/30); LS observed ~4-5s late.",
    "timeline": [
      {
        "step": "SR event.time",
        "time": "12:25:22 UTC",
        "detail": "Event ID 3016771540 — suspected pitch occurrence"
      },
      {
        "step": "SR event.updated_time",
        "time": "12:25:29 UTC",
        "detail": "Suspected scout log / confirmation"
      },
      {
        "step": "SR match_situation.updated_at",
        "time": "12:25:30 UTC",
        "detail": "Received & applied alongside LS"
      },
      {
        "step": "LS score push received & applied",
        "time": "12:25:31",
        "detail": "MsgGuid 851d1edb-e56a-4bf7-998a-078779eacde2"
      }
    ],
    "actionNote": "Tracked on LSports #229416 (without mentioning SR) + SportRadar ticket CSTCS0014861 (Ran's field-meaning inquiry; if event.time is actionable, potential ~7-8s gain)."
  },
  {
    "id": "case-3",
    "caseNum": 3,
    "date": "2026-11-29",
    "match": "Udinese vs Fiorentina",
    "score": "2:0 logged (FT 1:0)",
    "gameId365": "4732612",
    "lsGameId": "20823183",
    "msgGuid": "e7f6dde4-da8b-4968-9912-5345dd49d6a1",
    "owner": "US",
    "provider": "LSpush",
    "delaySeconds": 10,
    "status": "internal",
    "loggedBy": "Ohad",
    "oneLiner": "~10s internal lag between LS message timestamp and our receive/apply.",
    "forwardTo": "Internal RCA only (do NOT send to LS)",
    "summary": "LSports message timestamp was 13:04:16.726, our side received/applied at 13:04:26 (~9.3s gap). LS already had the message.",
    "timeline": [
      {
        "step": "LSports message timestamp",
        "time": "13:04:16.726",
        "detail": "MsgGuid e7f6dde4-da8b-4968-9912-5345dd49d6a1"
      },
      {
        "step": "Our side received / applied",
        "time": "13:04:26",
        "detail": "~10s delay in our ingestion / queue / apply path"
      }
    ],
    "actionNote": "Internal investigation: measure push arrival -> queue -> parser -> score apply latency."
  },
  {
    "id": "case-4",
    "caseNum": 4,
    "date": "2026-11-29",
    "match": "Fulham vs Bournemouth",
    "score": "2:1 (min 61, FT 1:2)",
    "gameId365": "4741987",
    "lsGameId": "20813470",
    "msgGuid": "15dd23fb-6829-48ef-8f84-5858a2998a3f",
    "owner": "LS",
    "provider": "LSpush",
    "delaySeconds": 9,
    "status": "open",
    "loggedBy": "Ohad",
    "ticketUrl": "https://support.lsports.eu/hc/en-us/requests/229416",
    "ticketLabel": "LS #229416",
    "oneLiner": "LSpush arrived ~9s after goal was already received from other sources.",
    "forwardTo": "LSports #229416",
    "summary": "Goal received from other sources at 15:28:03 while LSpush arrived at 15:28:12 (~9s slower than competitors / other sources).",
    "timeline": [
      {
        "step": "Received from other sources",
        "time": "15:28:03",
        "detail": "Competitor / external reference"
      },
      {
        "step": "LSpush arrived",
        "time": "15:28:12",
        "detail": "MsgGuid 15dd23fb-6829-48ef-8f84-5858a2998a3f · GameID 20813470"
      }
    ],
    "actionNote": "Tracked on LSports ticket #229416 (Case 3 in LS email)."
  },
  {
    "id": "case-5",
    "caseNum": 5,
    "date": "2026-11-29",
    "match": "Crystal Palace vs Hull City",
    "score": "2:3 (min 90+ / 94)",
    "gameId365": "4741989",
    "lsGameId": "—",
    "srRef": "2090048402",
    "owner": "US",
    "provider": "LSportScanner",
    "delaySeconds": 7,
    "status": "internal",
    "loggedBy": "Ohad",
    "oneLiner": "LS held for 2nd scanner on CurrResult + 5s internal handling lag on SRpush.",
    "forwardTo": "Internal RCA only",
    "summary": "LSportScanner sent 2-3 at 15:59:17 (min 94) but CurrResult waited for a 2nd scanner. SportRadar_Push arrived 15:59:19 (min 90) and took 5s on our side to handle (15:59:24, red clock). Total 7s from first feed to applied score.",
    "timeline": [
      {
        "step": "LSportScanner.PushService.Games (#495)",
        "time": "15:59:17",
        "detail": "Score 2-3 (min 94) held — waiting for 2nd scanner on CurrResult"
      },
      {
        "step": "SportRadar_Push (#494) arrived",
        "time": "15:59:19",
        "detail": "External ID 2090048402 · Score 2-3 (min 90)"
      },
      {
        "step": "SportRadar_Push handled",
        "time": "15:59:24",
        "detail": "Red clock alert — 5s internal handling latency"
      }
    ],
    "actionNote": "Internal: (1) review dual-scanner confirmation rule on CurrResult; (2) RCA 5s handling delay on SportRadar_Push."
  },
  {
    "id": "case-6",
    "caseNum": 6,
    "date": "2026-11-29",
    "match": "Deportivo A Coruña vs FC Barcelona",
    "score": "All goals (FT 1:5)",
    "gameId365": "4750779",
    "lsGameId": "20827475",
    "msgGuid": "07e02e84-8a25-423b-a45d-1aadef6920fe",
    "owner": "LS",
    "provider": "LSportScanner",
    "delaySeconds": 14,
    "status": "open",
    "loggedBy": "Ohad",
    "ticketUrl": "https://support.lsports.eu/hc/en-us/requests/229587",
    "ticketLabel": "LS #229587",
    "cmsUrl": "https://platform.lsports.eu/trade360/logs/inplay?sportId=6046&search=20827475&curtainPropertyId=20827475&curtain-messageTypeText=2&curtain-sportId=6046",
    "oneLiner": "LS delayed on every goal in match (6s-25s slower than other feed across all 8 score updates).",
    "forwardTo": "LSports #229587",
    "summary": "Across all score updates in Deportivo vs Barcelona (1-5), LSports arrived behind OPTA_RB on every single goal and VAR correction — ranging from +6s up to +25s (~14s average across the 8 score sequences). Trade360 InPlay logs verified (logs issue resolved).",
    "timeline": [
      {
        "step": "Seq 2 — Goal 0-1",
        "time": "15:18:07 -> 15:18:18",
        "detail": "OPTA_RB 15:18:07 · LS 15:18:11 / 15:18:18 (+11s)"
      },
      {
        "step": "Seq 3 — Goal 1-1",
        "time": "15:25:24 -> 15:25:30",
        "detail": "OPTA_RB 15:25:24 · LS 15:25:30 (+6s)"
      },
      {
        "step": "Seq 4 — Goal 1-2",
        "time": "15:36:35 -> 15:36:47",
        "detail": "OPTA_RB 15:36:35 · LS 15:36:39 / 15:36:47 (+12s)"
      },
      {
        "step": "Seq 5 — Goal 1-3",
        "time": "16:27:26 -> 16:27:38",
        "detail": "OPTA_RB 16:27:26 · LS 16:27:28 / 16:27:38 (+12s)"
      },
      {
        "step": "Seq 6 — Goal 1-4 (initial)",
        "time": "16:35:25 -> 16:35:50",
        "detail": "OPTA_RB 16:35:25 · LS 16:35:50 (+24-25s)"
      },
      {
        "step": "Seq 7 — Correction to 1-3",
        "time": "16:35:52 -> 16:35:59",
        "detail": "OPTA_RB 16:35:52 · LS 16:35:59 (+6-7s)"
      },
      {
        "step": "Seq 8 — Goal 1-4",
        "time": "17:00:17 -> 17:00:42",
        "detail": "OPTA_RB 17:00:17 · LS 17:00:42 (+24-25s)"
      },
      {
        "step": "Seq 9 — Goal 1-5",
        "time": "17:08:23 -> 17:08:40",
        "detail": "OPTA_RB 17:08:23 · LS 17:08:40 (+17s) · MsgGuid 07e02e84..."
      }
    ],
    "actionNote": "Tracked on LSports ticket #229587 (full goal-by-goal breakdown + Trade360 InPlay logs link; OPTA_RB referred to as 'another provider')."
  },
  {
    "id": "case-7",
    "caseNum": 7,
    "date": "2026-11-29",
    "match": "Arsenal vs Manchester City",
    "score": "1:1 (min 40)",
    "gameId365": "4741992",
    "lsGameId": "—",
    "owner": "TBD",
    "provider": "SRpush",
    "status": "pending",
    "loggedBy": "Ohad",
    "cmsUrl": "https://new-cms.365scores.com/entities/games/4741992?tab=full-report&repScore=%5B%221-1%22%5D&repSize=500",
    "oneLiner": "1-1 equalizer arrived very late from SRPUSH — need to investigate SR payload vs our receive.",
    "forwardTo": "Investigate SRPUSH timestamps -> SR ticket CSTCS0014861 or Internal",
    "summary": "Arsenal 1-1 equalizer (min 40) against Man City arrived very late from SRPUSH — even after Premier League had SR PUSH + LSPUSH raised to Priority 6. Need to inspect the CMS Full Report and SR payload timestamps (event.time vs updated_time vs our arrival/handle) to see whether SportRadar sent it late or our side delayed it.",
    "timeline": [
      {
        "step": "Goal on pitch (1-1 Arsenal, min 40)",
        "time": "2026-11-29",
        "detail": "CMS Full Report filtered to repScore=[\"1-1\"]"
      },
      {
        "step": "SRPUSH arrival / handling",
        "time": "TBD (pull from CMS)",
        "detail": "Check SR event.time, updated_time, match_situation.updated_at, and our handling clock"
      }
    ],
    "actionNote": "Pull exact SRPUSH + LSPUSH timestamps from CMS Full Report (4741992). If SR sent late, attach to SportRadar ticket CSTCS0014861 (or open new SR ticket); if handling lagged on our side, move to Our side."
  }
];
/* CASES-DATA:END */

const OWNER_META: Record<
  OwnerBucket,
  { label: string; short: string; color: "orange" | "purple" | "red" | "yellow" }
> = {
  LS: { label: "LSports feed", short: "LSports", color: "orange" },
  LS_SR: { label: "LSports + SportRadar", short: "LS + SR", color: "purple" },
  US: { label: "Our side (pipeline / rules)", short: "Our side", color: "red" },
  TBD: { label: "Investigating (open triage)", short: "TBD", color: "yellow" },
};

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open ticket",
  waiting: "Waiting on provider",
  internal: "Internal RCA",
  pending: "Pending data",
  closed: "Closed",
};

const LS_TICKET_DRAFT = `Subject: Delayed in-play score updates — examples from 2026-11-29 (GameIDs 20813475, 20813470)

Hi LSports Support,

Over the last couple of days we have been seeing in-play score updates land on our product later than on competitor apps we follow. The gap is typically about 5-15 seconds, depending on the match. We checked our side against your messages. The examples below are cases where the delay appears to be on the LSports score feed.

Please confirm your publish timestamps for the MsgGuids below and whether there was known latency on these matches.

Case 1 — Liverpool vs Everton — Goal to 1-0 Liverpool
MsgGuid: 70d9e987-334c-4093-afe1-fd1171099b41 | GameID: 20813475
- Lines update: 12:05:38 (Rates: 9 -> 5.5 -> 1.3)
- Score push (1-0) received & applied: 12:05:48 (same MsgGuid)
Lines moved ~10s before the score message. Please explain why the score update was delayed relative to the lines change.

Case 2 — Liverpool vs Everton — Goal to 1-1
MsgGuid: 851d1edb-e56a-4bf7-998a-078779eacde2 | GameID: 20813475
- Score push received & applied: 12:25:31 (~4-5s delay observed)

Case 3 — Fulham vs Bournemouth — Goal to 2-1 (minute 61)
MsgGuid: 15dd23fb-6829-48ef-8f84-5858a2998a3f | GameID: 20813470
- Received from other sources: 15:28:03
- LSpush arrived: 15:28:12 (~9s later)`;

const LS_BARCA_TICKET_DRAFT = `Subject: Consistent in-play score delays across all goals — Deportivo vs Barcelona (GameID 20827475), 2026-11-29

Hi LSports Support,

Following up on our ongoing investigation into delayed in-play score updates, we reviewed the full goal-by-goal timeline for Deportivo A Coruña vs FC Barcelona on 2026-11-29 (LSports GameID: 20827475).

Trade360 InPlay logs for this match:
https://platform.lsports.eu/trade360/logs/inplay?sportId=6046&search=20827475&curtainPropertyId=20827475&curtain-messageTypeText=2&curtain-sportId=6046

On every single goal (and score correction) in this match, LSports score updates arrived between 6 and 25 seconds later than another feed we receive (all timestamps below in UTC, 2026-11-29):

1) Goal 0-1: Other provider 15:18:07 | LSports 15:18:18 (~11s delay)
2) Goal 1-1: Other provider 15:25:24 | LSports 15:25:30 (~6s delay)
3) Goal 1-2: Other provider 15:36:35 | LSports 15:36:47 (~12s delay)
4) Goal 1-3: Other provider 16:27:26 | LSports 16:27:38 (~12s delay)
5) Goal 1-4 (initial): Other provider 16:35:25 | LSports 16:35:50 (~25s delay)
6) Score correction to 1-3: Other provider 16:35:52 | LSports 16:35:59 (~7s delay)
7) Goal 1-4: Other provider 17:00:17 | LSports 17:00:42 (~25s delay)
8) Goal 1-5: Other provider 17:08:23 | LSports 17:08:40 (~17s delay — MsgGuid: 07e02e84-8a25-423b-a45d-1aadef6920fe)

Could you please check GameID 20827475 on your side and explain why score updates were consistently delayed throughout this match?

Thank you,
[Name]`;

export default function ScoreLatencyTracker() {
  const theme = useHostTheme();

  const [cases, setCases] = useCanvasState<LatencyCase[]>("cases_v7_2477", SEED_CASES);
  const [ownerFilter, setOwnerFilter] = useCanvasState<string>("filter_owner", "ALL");
  const [providerFilter, setProviderFilter] = useCanvasState<string>("filter_provider", "ALL");
  const [matchFilter, setMatchFilter] = useCanvasState<string>("filter_match", "ALL");
  const [statusFilter, setStatusFilter] = useCanvasState<string>("filter_status", "ALL");
  const [searchQuery, setSearchQuery] = useCanvasState<string>("filter_search", "");
  const [selectedId, setSelectedId] = useCanvasState<string>("selected_case", "case-1");
  const [showAddForm, setShowAddForm] = useCanvasState<boolean>("show_add_form", false);

  const [newMatch, setNewMatch] = useCanvasState<string>("new_match", "");
  const [newScore, setNewScore] = useCanvasState<string>("new_score", "");
  const [new365Id, setNew365Id] = useCanvasState<string>("new_365_id", "");
  const [newLsId, setNewLsId] = useCanvasState<string>("new_ls_id", "");
  const [newGuid, setNewGuid] = useCanvasState<string>("new_guid", "");
  const [newOwner, setNewOwner] = useCanvasState<string>("new_owner", "LS");
  const [newProvider, setNewProvider] = useCanvasState<string>("new_provider", "LSpush");
  const [newDelay, setNewDelay] = useCanvasState<string>("new_delay", "");
  const [newLoggedBy, setNewLoggedBy] = useCanvasState<string>("new_logged_by", "");
  const [newOneLiner, setNewOneLiner] = useCanvasState<string>("new_one_liner", "");
  const [newTicketUrl, setNewTicketUrl] = useCanvasState<string>("new_ticket_url", "");
  const [newSummary, setNewSummary] = useCanvasState<string>("new_summary", "");

  const counts = useMemo(() => {
    const ls = cases.filter((c) => c.owner === "LS").length;
    const lsSr = cases.filter((c) => c.owner === "LS_SR").length;
    const us = cases.filter((c) => c.owner === "US").length;
    const tbd = cases.filter((c) => c.owner === "TBD").length;
    const withDelay = cases.filter((c) => typeof c.delaySeconds === "number" && c.delaySeconds > 0);
    const avg =
      withDelay.length > 0
        ? Math.round(
            (withDelay.reduce((s, c) => s + (c.delaySeconds ?? 0), 0) / withDelay.length) * 10
          ) / 10
        : 0;
    return { ls, lsSr, us, tbd, total: cases.length, avg };
  }, [cases]);

  const matchOptions = useMemo(() => {
    const uniq = Array.from(new Set(cases.map((c) => `${c.match} (${c.gameId365})`)));
    return [
      { value: "ALL", label: "All matches" },
      ...uniq.map((m) => ({ value: m, label: m })),
    ];
  }, [cases]);

  const filteredCases: LatencyCase[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (ownerFilter !== "ALL" && c.owner !== ownerFilter) return false;
      if (providerFilter !== "ALL" && c.provider !== providerFilter) return false;
      if (matchFilter !== "ALL" && `${c.match} (${c.gameId365})` !== matchFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (q) {
        const hay = [
          c.match,
          c.score,
          c.gameId365,
          c.lsGameId,
          c.msgGuid ?? "",
          c.srRef ?? "",
          c.loggedBy,
          c.oneLiner,
          c.ticketLabel ?? "",
          c.srTicketId ?? "",
          c.summary,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cases, ownerFilter, providerFilter, matchFilter, statusFilter, searchQuery]);

  const selectedCase: LatencyCase | undefined = useMemo(
    () => cases.find((c) => c.id === selectedId) ?? filteredCases[0] ?? cases[0],
    [cases, filteredCases, selectedId]
  );

  const updateCaseStatus = (id: string, nextStatus: TicketStatus) => {
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, status: nextStatus } : c)));
  };

  const updateCaseOwner = (id: string, nextOwner: OwnerBucket) => {
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, owner: nextOwner } : c)));
  };

  const handleAddCase = () => {
    if (!newMatch.trim() || !newScore.trim()) return;
    const nextNum =
      Math.max(0, ...cases.map((c) => (typeof c.caseNum === "number" ? c.caseNum : 0))) + 1;
    const delayNum = Math.max(0, Number(newDelay) || 0);
    const ownerVal = (newOwner as OwnerBucket) || "LS";
    const provVal = (newProvider as ProviderChannel) || "LSpush";
    const trimmedTicket = newTicketUrl.trim();
    const created: LatencyCase = {
      id: `case-${nextNum}-${Date.now()}`,
      caseNum: nextNum,
      date: "2026-11-29",
      match: newMatch.trim(),
      score: newScore.trim(),
      gameId365: new365Id.trim() || "—",
      lsGameId: newLsId.trim() || "—",
      msgGuid: newGuid.trim() || undefined,
      owner: ownerVal,
      provider: provVal,
      delaySeconds: delayNum,
      status: ownerVal === "US" ? "internal" : "open",
      loggedBy: newLoggedBy.trim() || "Team",
      ticketUrl: trimmedTicket || undefined,
      ticketLabel: trimmedTicket ? "Ticket" : undefined,
      oneLiner:
        newOneLiner.trim() ||
        newSummary.trim().slice(0, 90) ||
        "Logged via team dashboard.",
      forwardTo: ownerVal === "US" ? "Internal RCA only" : trimmedTicket || "Provider ticket",
      summary: newSummary.trim() || newOneLiner.trim() || "Logged via team dashboard.",
      timeline: [
        {
          step: "Incident logged",
          time: "2026-11-29",
          detail: newGuid.trim() ? `Ref ${newGuid.trim()}` : "Manual entry",
        },
      ],
      actionNote: "Verify timestamps and attach to appropriate ticket / internal queue.",
    };
    setCases((prev) => [...prev, created]);
    setSelectedId(created.id);
    setNewMatch("");
    setNewScore("");
    setNew365Id("");
    setNewLsId("");
    setNewGuid("");
    setNewDelay("");
    setNewOneLiner("");
    setNewTicketUrl("");
    setNewSummary("");
    setShowAddForm(false);
  };

  const chartCases = cases.filter((c) => typeof c.delaySeconds === "number" && c.delaySeconds > 0);
  const chartCategories = chartCases.map(
    (c) => `#${c.caseNum} ${c.match.split(" vs ")[0]} ${c.score.split(" ")[0]}`
  );
  const chartProviderData = chartCases.map((c) =>
    c.owner === "LS" || c.owner === "LS_SR" ? c.delaySeconds ?? 0 : 0
  );
  const chartInternalData = chartCases.map((c) => (c.owner === "US" ? c.delaySeconds ?? 0 : 0));
  const chartTbdData = chartCases.map((c) => (c.owner === "TBD" ? c.delaySeconds ?? 0 : 0));

  const activeFiltersCount =
    (ownerFilter !== "ALL" ? 1 : 0) +
    (providerFilter !== "ALL" ? 1 : 0) +
    (matchFilter !== "ALL" ? 1 : 0) +
    (statusFilter !== "ALL" ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  return (
    <Stack gap={20} style={{ padding: 20, maxWidth: 1220 }}>
      <Row justify="space-between" align="start" wrap gap={12}>
        <Stack gap={4}>
          <H1>Score Update Latency — Fault & Case Tracker</H1>
          <Row gap={10} align="center" wrap>
            <Text tone="secondary">
              Triage by fault owner first · 2026-11-29 · Tickets:
            </Text>
            <Link href={LS_TICKET_URL}>LSports #229416 (Cases #1, #2, #4)</Link>
            <Text tone="tertiary">·</Text>
            <Link href={LS_BARCA_TICKET_URL}>LSports #229587 (Case #6)</Link>
            <Text tone="tertiary">·</Text>
            <Code>{`SR ${SR_TICKET_ID} (Case #2)`}</Code>
          </Row>
        </Stack>
        <Row gap={8}>
          <Button variant="primary" onClick={() => setShowAddForm((v) => !v)}>
            {showAddForm ? "Close form" : "Log new case"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setCases(SEED_CASES);
              setSelectedId("case-1");
            }}
          >
            Reset seed data
          </Button>
        </Row>
      </Row>

      {showAddForm && (
        <Card>
          <CardHeader trailing={<Pill>Team log</Pill>}>Log a score latency case</CardHeader>
          <CardBody>
            <Stack gap={12}>
              <Grid columns={4} gap={10}>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Match *
                  </Text>
                  <TextInput
                    value={newMatch}
                    onChange={setNewMatch}
                    placeholder="e.g. Arsenal vs Man City"
                  />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Goal / Score *
                  </Text>
                  <TextInput
                    value={newScore}
                    onChange={setNewScore}
                    placeholder="e.g. 1:0 (min 34)"
                  />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    365 Game ID
                  </Text>
                  <TextInput value={new365Id} onChange={setNew365Id} placeholder="e.g. 4741990" />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    LS GameID
                  </Text>
                  <TextInput value={newLsId} onChange={setNewLsId} placeholder="e.g. 20813475" />
                </Stack>
              </Grid>

              <Grid columns={5} gap={10}>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Fault owner
                  </Text>
                  <Select
                    value={newOwner}
                    onChange={setNewOwner}
                    options={[
                      { value: "LS", label: "LSports" },
                      { value: "LS_SR", label: "LS + SR" },
                      { value: "US", label: "Our side" },
                      { value: "TBD", label: "TBD (Investigating)" },
                    ]}
                  />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Provider / feed
                  </Text>
                  <Select
                    value={newProvider}
                    onChange={setNewProvider}
                    options={[
                      { value: "LSpush", label: "LSpush" },
                      { value: "SRpush", label: "SRpush" },
                      { value: "LSportScanner", label: "LSportScanner" },
                      { value: "Both", label: "Both (LS + SR)" },
                    ]}
                  />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Delay (sec)
                  </Text>
                  <TextInput
                    type="number"
                    value={newDelay}
                    onChange={setNewDelay}
                    placeholder="e.g. 9"
                  />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    MsgGuid / SR Tag
                  </Text>
                  <TextInput value={newGuid} onChange={setNewGuid} placeholder="UUID or Event ID" />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Logged by
                  </Text>
                  <TextInput value={newLoggedBy} onChange={setNewLoggedBy} placeholder="Your name" />
                </Stack>
              </Grid>

              <Grid columns="2fr 1fr" gap={10}>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    One-line issue summary (shown in table)
                  </Text>
                  <TextInput
                    value={newOneLiner}
                    onChange={setNewOneLiner}
                    placeholder="e.g. LS lines moved 10s before score push on same MsgGuid."
                  />
                </Stack>
                <Stack gap={4}>
                  <Text size="small" tone="secondary">
                    Ticket URL (optional)
                  </Text>
                  <TextInput
                    type="url"
                    value={newTicketUrl}
                    onChange={setNewTicketUrl}
                    placeholder={LS_TICKET_URL}
                  />
                </Stack>
              </Grid>

              <Stack gap={4}>
                <Text size="small" tone="secondary">
                  Full details & timestamps
                </Text>
                <TextArea
                  rows={2}
                  value={newSummary}
                  onChange={setNewSummary}
                  placeholder="e.g. Lines moved at 14:12:01, score push landed at 14:12:11..."
                />
              </Stack>

              <Row gap={8}>
                <Button variant="primary" onClick={handleAddCase}>
                  Add case
                </Button>
                <Button variant="ghost" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </Row>
            </Stack>
          </CardBody>
        </Card>
      )}

      <Stack gap={10}>
        <Row justify="space-between" align="center" wrap gap={12}>
          <H2>1. Fault owner breakdown</H2>
          <Row gap={16}>
            <Stat value={`${counts.total}`} label="Locked cases" />
            <Stat value={`${counts.avg}s`} label="Mean gap" tone="warning" />
          </Row>
        </Row>

        <UsageBar
          total={Math.max(1, counts.total)}
          topLeftLabel={`Provider fault: ${counts.ls + counts.lsSr} (${counts.ls} LS · ${counts.lsSr} LS+SR) · TBD/Logs: ${counts.tbd}`}
          topRightLabel={`Our side fault: ${counts.us} cases — keep off provider tickets`}
          segments={[
            { id: "ls", value: counts.ls, color: "orange" },
            { id: "lssr", value: counts.lsSr, color: "purple" },
            { id: "tbd", value: counts.tbd, color: "yellow" },
            { id: "us", value: counts.us, color: "red" },
          ]}
        />

        <Grid columns={4} gap={12}>
          {(["LS", "LS_SR", "TBD", "US"] as OwnerBucket[]).map((bucket) => {
            const meta = OWNER_META[bucket];
            const bucketCases = cases.filter((c) => c.owner === bucket);
            const isActive = ownerFilter === bucket;
            return (
              <div
                key={bucket}
                onClick={() => setOwnerFilter(isActive ? "ALL" : bucket)}
                style={{
                  cursor: "pointer",
                  border: `1px solid ${isActive ? theme.accent.primary : theme.stroke.secondary}`,
                  background: isActive ? theme.fill.secondary : theme.bg.elevated,
                  borderRadius: theme.radius.md,
                  padding: "12px 14px",
                }}
              >
                <Stack gap={6}>
                  <Row justify="space-between" align="center">
                    <Row gap={8} align="center">
                      <Swatch color={meta.color} />
                      <Text weight="semibold">{meta.label}</Text>
                    </Row>
                    <Pill active={isActive}>{`${bucketCases.length} cases`}</Pill>
                  </Row>
                  <Text size="small" tone="secondary">
                    {bucket === "LS" &&
                      "Tracked on LSports #229416 (Cases #1, #4) & #229587 (Case #6)."}
                    {bucket === "LS_SR" &&
                      "Shared provider lag — Case #2 on LSports #229416 + SR CSTCS0014861."}
                    {bucket === "TBD" &&
                      "Open triage — Case #7 (Arsenal 1-1 SRPUSH)."}
                    {bucket === "US" &&
                      "Ingestion, queue, SR handler, or 2nd-scanner CurrResult gate."}
                  </Text>
                </Stack>
              </div>
            );
          })}
        </Grid>
      </Stack>

      <Divider />

      <Stack gap={10}>
        <Row justify="space-between" align="center" wrap gap={8}>
          <H2>2. Mitigations applied & where we stand (2026-11-29)</H2>
          <Pill active>Live config</Pill>
        </Row>
        <Table
          headers={["Competitions", "Sources set to Priority 6", "Why / Notes"]}
          rows={[
            [
              <Text weight="semibold">
                Serie A, Bundesliga, Ligue 1 (France), Eredivisie (Netherlands), La Liga
              </Text>,
              <Row gap={6} wrap>
                <Code>OPTA_RB</Code>
                <Code>SR PUSH</Code>
              </Row>,
              <Text size="small" tone="secondary">
                Boosted fastest feeds so live goals update immediately without waiting on slower scanners.
              </Text>,
            ],
            [
              <Text weight="semibold">Premier League</Text>,
              <Row gap={6} wrap>
                <Code>SR PUSH</Code>
                <Code>LSPUSH</Code>
              </Row>,
              <Text size="small" tone="secondary">
                No OPTA_RB in Premier League — raised SR PUSH and LSPUSH to Priority 6 instead.
              </Text>,
            ],
          ]}
        />
      </Stack>

      <Divider />

      <Stack gap={10}>
        <Row justify="space-between" align="center" wrap gap={8}>
          <H2>3. Filter & inspect cases</H2>
          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              onClick={() => {
                setOwnerFilter("ALL");
                setProviderFilter("ALL");
                setMatchFilter("ALL");
                setStatusFilter("ALL");
                setSearchQuery("");
              }}
            >
              {`Clear filters (${activeFiltersCount})`}
            </Button>
          )}
        </Row>

        <Grid columns="1.2fr 1fr 1fr 1.3fr 1fr" gap={10}>
          <TextInput
            type="search"
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search MsgGuid, 365 ID, team, #229416..."
          />
          <Select
            value={ownerFilter}
            onChange={setOwnerFilter}
            options={[
              { value: "ALL", label: "Fault owner: All" },
              { value: "LS", label: "Fault owner: LSports" },
              { value: "LS_SR", label: "Fault owner: LS + SR" },
              { value: "TBD", label: "Fault owner: TBD (Logs)" },
              { value: "US", label: "Fault owner: Our side" },
            ]}
          />
          <Select
            value={providerFilter}
            onChange={setProviderFilter}
            options={[
              { value: "ALL", label: "Provider: All" },
              { value: "LSpush", label: "Provider: LSpush" },
              { value: "SRpush", label: "Provider: SRpush" },
              { value: "LSportScanner", label: "Provider: LSportScanner" },
              { value: "Both", label: "Provider: Both (LS + SR)" },
            ]}
          />
          <Select value={matchFilter} onChange={setMatchFilter} options={matchOptions} />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: "Status: All" },
              { value: "open", label: "Status: Open ticket" },
              { value: "waiting", label: "Status: Waiting on provider" },
              { value: "pending", label: "Status: Pending data" },
              { value: "internal", label: "Status: Internal RCA" },
              { value: "closed", label: "Status: Closed" },
            ]}
          />
        </Grid>

        <Grid columns="1.55fr 1fr" gap={16} align="start">
          <Stack gap={8}>
            {filteredCases.length > 0 ? (
              <Table
                striped
                headers={[
                  "#",
                  "Match & Goal",
                  "365 ID",
                  "Fault owner",
                  "Issue (1-line)",
                  "Gap",
                  "Status",
                  "Inspect",
                ]}
                columnAlign={["left", "left", "left", "left", "left", "right", "left", "left"]}
                rowTone={filteredCases.map((c) =>
                  c.owner === "US"
                    ? "danger"
                    : c.owner === "LS"
                    ? "warning"
                    : c.owner === "TBD"
                    ? "neutral"
                    : "info"
                )}
                rows={filteredCases.map((c) => [
                  <Text weight="semibold">{`#${c.caseNum}`}</Text>,
                  <Stack gap={2}>
                    <Text weight="semibold">{c.match}</Text>
                    <Text size="small" tone="secondary">
                      {c.score}
                    </Text>
                  </Stack>,
                  <Code>{c.gameId365}</Code>,
                  <Text size="small" weight="semibold">
                    {OWNER_META[c.owner].short}
                  </Text>,
                  <Stack gap={2}>
                    <Text size="small">{c.oneLiner}</Text>
                    {c.ticketUrl || c.srTicketId || c.cmsUrl ? (
                      <Row gap={6} align="center" wrap>
                        {c.ticketUrl ? (
                          <Link href={c.ticketUrl}>{c.ticketLabel ?? "Ticket"}</Link>
                        ) : null}
                        {c.srTicketId ? <Code>{`SR ${c.srTicketId}`}</Code> : null}
                        {c.cmsUrl ? (
                          <Link href={c.cmsUrl}>
                            {c.cmsUrl.includes("platform.lsports.eu") ? "Trade360 Logs" : "CMS Report"}
                          </Link>
                        ) : null}
                      </Row>
                    ) : null}
                  </Stack>,
                  <Text weight="semibold">
                    {typeof c.delaySeconds === "number" && c.delaySeconds > 0
                      ? `~${c.delaySeconds}s`
                      : "TBD"}
                  </Text>,
                  <Pill active={selectedCase?.id === c.id}>{STATUS_LABELS[c.status]}</Pill>,
                  <Button
                    variant={selectedCase?.id === c.id ? "primary" : "secondary"}
                    onClick={() => setSelectedId(c.id)}
                  >
                    View
                  </Button>,
                ])}
              />
            ) : (
              <Callout tone="neutral" title="No matching cases">
                No logged cases match the current filter combination. Clear filters above to see all incidents.
              </Callout>
            )}
            <Text size="small" tone="tertiary">
              Source: 365Scores internal logs & provider feeds · 2026-11-29 · Red dot = our side, Amber = LSports, Blue = LS + SR.
            </Text>
          </Stack>

          {selectedCase && (
            <Card>
              <CardHeader trailing={<Pill active>{`Case #${selectedCase.caseNum}`}</Pill>}>
                {`${selectedCase.match} — ${selectedCase.score}`}
              </CardHeader>
              <CardBody>
                <Stack gap={12}>
                  <Row gap={8} wrap align="center">
                    <Pill>{`365 ID: ${selectedCase.gameId365}`}</Pill>
                    <Pill>{`LS GameID: ${selectedCase.lsGameId}`}</Pill>
                    <Pill>{`Feed: ${selectedCase.provider}`}</Pill>
                    {selectedCase.srRef ? <Pill>{`SR: ${selectedCase.srRef}`}</Pill> : null}
                  </Row>

                  {selectedCase.ticketUrl || selectedCase.srTicketId || selectedCase.cmsUrl ? (
                    <Stack gap={4}>
                      <Text size="small" tone="tertiary">
                        Links & tickets
                      </Text>
                      <Row gap={8} align="center" wrap>
                        {selectedCase.ticketUrl ? (
                          <Link href={selectedCase.ticketUrl}>
                            {`${selectedCase.ticketLabel ?? "Support ticket"} (${selectedCase.ticketUrl})`}
                          </Link>
                        ) : null}
                        {selectedCase.srTicketId ? (
                          <Pill>{`SportRadar: ${selectedCase.srTicketId}`}</Pill>
                        ) : null}
                        {selectedCase.cmsUrl ? (
                          <Link href={selectedCase.cmsUrl}>
                            {selectedCase.cmsUrl.includes("platform.lsports.eu")
                              ? "Open Trade360 InPlay Logs"
                              : "Open CMS Full Report (1-1)"}
                          </Link>
                        ) : null}
                      </Row>
                    </Stack>
                  ) : null}

                  {selectedCase.msgGuid ? (
                    <Stack gap={2}>
                      <Text size="small" tone="tertiary">
                        MsgGuid
                      </Text>
                      <Code>{selectedCase.msgGuid}</Code>
                    </Stack>
                  ) : null}

                  <Stack gap={4}>
                    <H3>Full explanation</H3>
                    <Text size="small">{selectedCase.summary}</Text>
                  </Stack>

                  <Stack gap={6}>
                    <H3>Timestamp trace</H3>
                    {selectedCase.timeline.map((t, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: "8px 10px",
                          background: theme.fill.tertiary,
                          borderRadius: theme.radius.sm,
                          borderLeft: `2px solid ${theme.accent.primary}`,
                        }}
                      >
                        <Row justify="space-between" align="center">
                          <Text size="small" weight="semibold">
                            {t.step}
                          </Text>
                          <Code>{t.time}</Code>
                        </Row>
                        <Text size="small" tone="secondary">
                          {t.detail}
                        </Text>
                      </div>
                    ))}
                  </Stack>

                  <Stack gap={4}>
                    <H3>Routing & next step</H3>
                    <Text size="small" tone="secondary">
                      {selectedCase.actionNote}
                    </Text>
                  </Stack>

                  <Divider />

                  <Grid columns={2} gap={8}>
                    <Stack gap={4}>
                      <Text size="small" tone="tertiary">
                        Update status
                      </Text>
                      <Select
                        value={selectedCase.status}
                        onChange={(v) => updateCaseStatus(selectedCase.id, v as TicketStatus)}
                        options={[
                          { value: "open", label: "Open ticket" },
                          { value: "waiting", label: "Waiting on provider" },
                          { value: "pending", label: "Pending data" },
                          { value: "internal", label: "Internal RCA" },
                          { value: "closed", label: "Closed" },
                        ]}
                      />
                    </Stack>
                    <Stack gap={4}>
                      <Text size="small" tone="tertiary">
                        Reassign fault owner
                      </Text>
                      <Select
                        value={selectedCase.owner}
                        onChange={(v) => updateCaseOwner(selectedCase.id, v as OwnerBucket)}
                        options={[
                          { value: "LS", label: "LSports" },
                          { value: "LS_SR", label: "LS + SR" },
                          { value: "TBD", label: "TBD (Logs)" },
                          { value: "US", label: "Our side" },
                        ]}
                      />
                    </Stack>
                  </Grid>
                  <Text size="small" tone="tertiary">
                    {`Logged by ${selectedCase.loggedBy} · Forward to: ${selectedCase.forwardTo}`}
                  </Text>
                </Stack>
              </CardBody>
            </Card>
          )}
        </Grid>
      </Stack>

      <Divider />

      <Grid columns="1.2fr 1fr" gap={16} align="start">
        <Stack gap={6}>
          <H2>Observed score delay per case (seconds)</H2>
          <Text size="small" tone="secondary">
            Y-axis: Delay (seconds) · X-axis: Case & goal · Dashed reference at 5s target threshold
          </Text>
          <BarChart
            categories={chartCategories}
            series={[
              { name: "Provider fault delay (s)", data: chartProviderData, tone: "warning" },
              { name: "TBD / blocked on logs (s)", data: chartTbdData, tone: "info" },
              { name: "Our-side fault delay (s)", data: chartInternalData, tone: "danger" },
            ]}
            stacked
            height={220}
            valueSuffix="s"
            referenceLines={[{ value: 5, label: "5s threshold", tone: "neutral" }]}
          />
          <Text size="small" tone="tertiary">
            Source: Logged push & scanner timestamps · 2026-11-29 (6 cases; values are observed gap in seconds).
          </Text>
        </Stack>

        <Stack gap={10}>
          <H2>Outbound tickets & pending items</H2>
          <CollapsibleSection
            title="LSports ticket #229416 (Cases #1, #2, #4 — no SR mention)"
            leading={<Swatch color="orange" />}
            count={3}
            trailing={<Link href={LS_TICKET_URL}>Open #229416</Link>}
          >
            <Stack gap={6} style={{ paddingTop: 6 }}>
              <Row gap={8} align="center">
                <Text size="small" tone="secondary">
                  Ticket URL:
                </Text>
                <Link href={LS_TICKET_URL}>{LS_TICKET_URL}</Link>
              </Row>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  fontSize: 11,
                  lineHeight: 1.45,
                  padding: 10,
                  margin: 0,
                  background: theme.fill.tertiary,
                  color: theme.text.primary,
                  borderRadius: theme.radius.sm,
                  border: `1px solid ${theme.stroke.tertiary}`,
                }}
              >
                {LS_TICKET_DRAFT}
              </pre>
            </Stack>
          </CollapsibleSection>

          <CollapsibleSection
            title="LSports ticket #229587 — Barcelona 1-5 all goals (Case #6 — GameID 20827475)"
            leading={<Swatch color="orange" />}
            count={8}
            trailing={<Link href={LS_BARCA_TICKET_URL}>Open #229587</Link>}
          >
            <Stack gap={6} style={{ paddingTop: 6 }}>
              <Row gap={8} align="center" wrap>
                <Text size="small" tone="secondary">
                  Ticket:
                </Text>
                <Link href={LS_BARCA_TICKET_URL}>{LS_BARCA_TICKET_URL}</Link>
                <Text tone="tertiary">·</Text>
                <Link href={LS_BARCA_LOGS_URL}>Open Trade360 InPlay logs</Link>
              </Row>
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  fontSize: 11,
                  lineHeight: 1.45,
                  padding: 10,
                  margin: 0,
                  background: theme.fill.tertiary,
                  color: theme.text.primary,
                  borderRadius: theme.radius.sm,
                  border: `1px solid ${theme.stroke.tertiary}`,
                }}
              >
                {LS_BARCA_TICKET_DRAFT}
              </pre>
            </Stack>
          </CollapsibleSection>

          <CollapsibleSection
            title={`SportRadar ticket ${SR_TICKET_ID} (Case #2 — Event 3016771540)`}
            leading={<Swatch color="purple" />}
            count={1}
            trailing={<Code>{SR_TICKET_ID}</Code>}
          >
            <Stack gap={4} style={{ paddingTop: 6 }}>
              <Text size="small">
                Ticket <Code>{SR_TICKET_ID}</Code> (sent by Ran) — asking SR to define{" "}
                <Code>event.time</Code> (12:25:22), <Code>event.updated_time</Code> (12:25:29), and{" "}
                <Code>match_situation.updated_at</Code> (12:25:30). Potential ~7-8s earlier score if{" "}
                <Code>event.time</Code> is reliable.
              </Text>
            </Stack>
          </CollapsibleSection>

          <CollapsibleSection
            title="Pending / unlocked item (Liverpool-Everton 0-1)"
            leading={<Swatch color="gray" />}
            count={1}
          >
            <Stack gap={4} style={{ paddingTop: 6 }}>
              <Text size="small" tone="secondary">
                365 ID <Code>4741988</Code> · LS GameID <Code>20813475</Code> · MsgGuid{" "}
                <Code>e4944aba-ad13-430a-96c7-84f7c59ce239</Code> — awaiting timestamps to assign fault owner.
              </Text>
            </Stack>
          </CollapsibleSection>
        </Stack>
      </Grid>
      <Spacer />
    </Stack>
  );
}
