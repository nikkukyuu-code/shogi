#!/usr/bin/env node
/**
 * Multi-threaded offline precomputation generator for 7GET Shogi "神剣勝負" (ShinkenEngine).
 * Generates 12,000+ deeply-searched opening, 7GET anti-loss ("投了パターン"), and 5-6 trophy reach patterns,
 * keyed by ShinkenEngine's exact 64-bit Zobrist hash (hHi, hLo) and packed move format.
 *
 * Output binary format (shinken-book.bin, little-endian):
 *   Header (16 bytes):
 *     0..3   : magic "SHBK" (0x4B424853)
 *     4..5   : version = 1 (uint16)
 *     6..7   : entrySize = 16 (uint16)
 *     8..11  : count N (uint32)
 *     12..15 : flags / reserved (uint32)
 *   Entries (N * 16 bytes, sorted ascending by (hHi, hLo)):
 *     0..3   : hHi (uint32)
 *     4..7   : hLo (uint32)
 *     8..11  : packedMove (int32)
 *     12..13 : score (int16, clamped [-30000, 30000])
 *     14     : depth (uint8)
 *     15     : flags (uint8: bit0=critical/forced, bits1..3=category 1:opening,2:anti-loss,3:reach,4:pv)
 */
import fs from "fs";
import path from "path";
import os from "os";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { performance } from "perf_hooks";

const HTML_PATH = "/workspace/shogi/game/index.html";
const OUT_PATH = "/workspace/shogi/game/shinken-book.bin";

function extractWorkerCode() {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  const lines = html.split("\n");
  const workerLine = lines.find((l) => l.includes("new Worker(URL.createObjectURL(new Blob(["));
  if (!workerLine) throw new Error("Worker Blob line not found in game/index.html");
  const m = workerLine.match(/new Blob\(\[("(?:\\.|[^"\\])*")\]/);
  if (!m) throw new Error("Could not extract Blob string");
  let code = JSON.parse(m[1]);

  // Apply the exact same null-move tenseTrophy guard we will ship in game/index.html
  code = code.replace(
    "if (allowNull && !isPV && !inChk && depth >= 3 && ply > 0 && Math.abs(beta) < MATE_BOUND)",
    "if (allowNull && !isPV && !inChk && !tenseTrophy && depth >= 3 && ply > 0 && Math.abs(beta) < MATE_BOUND)"
  );

  // Expose internal ShinkenEngine helpers (exact hLo, hHi, packMove, search, etc.)
  const shinkenReturn = "return {\n    search,\n    clearTables\n  };";
  if (!code.includes(shinkenReturn)) throw new Error("Could not find ShinkenEngine return block");
  code = code.replace(
    shinkenReturn,
    `return {
    search,
    clearTables,
    loadPosition,
    getHash: () => ({ lo: hLo >>> 0, hi: hHi >>> 0 }),
    getPackedBest: (pos, budgetMs, maxDepth) => {
      loadPosition(pos);
      const lo = hLo >>> 0, hi = hHi >>> 0;
      const rootSide = stm;
      const rStart = 0;
      const rEnd = genPseudoMoves(rStart, false);
      const legal = [];
      for (let i = rStart; i < rEnd; i++) {
        const mv = moveBuf[i];
        if (isMoveLegal(mv, MAX_MOVES_PLY)) {
          if (isInstantWinPacked(mv)) {
            return { lo, hi, mv, score: MATE_SCORE, depth: 1, legalCount: 1, instant: true };
          }
          legal.push(mv);
        }
      }
      if (legal.length === 0) return null;
      if (legal.length === 1) {
        return { lo, hi, mv: legal[0], score: evaluate(), depth: 1, legalCount: 1, instant: false };
      }
      // Run full search with custom budget/depth cap
      const res = searchDepthCap(pos, budgetMs, maxDepth);
      if (!res) return null;
      return { lo, hi, mv: res.mv, score: res.score, depth: res.depth, legalCount: legal.length, topMoves: res.topMoves, instant: false };
    },
    unpackMove,
    packObjectMove: (pos, obj) => {
      loadPosition(pos);
      const rEnd = genPseudoMoves(0, false);
      return matchObjectMove(obj, 0, rEnd);
    },
    hasInstantWin: () => hasInstantWinFast(),
    evaluatePos: (pos) => { loadPosition(pos); return evaluate(); }
  };`
  );

  // Inject searchDepthCap right before ShinkenEngine return
  const searchCapFn = `
  function searchDepthCap(pos, budgetMs, maxDepth) {
    stopCtrl = null;
    nodes = 0;
    startTime = performance.now();
    hardLimit = budgetMs || 250;
    timedOut = false;
    allowTimeout = false;
    searchGen = (searchGen + 1) & 0xff;
    if (searchGen === 0) searchGen = 1;
    for (let i = 0; i < history.length; i++) history[i] >>= 1;
    killer0.fill(0);
    killer1.fill(0);

    loadPosition(pos);
    const rStart = 0;
    const rEnd = genPseudoMoves(rStart, false);
    const legalMoves = [];
    for (let i = rStart; i < rEnd; i++) {
      const mv = moveBuf[i];
      if (isMoveLegal(mv, MAX_MOVES_PLY)) {
        if (isInstantWinPacked(mv)) return { mv, score: MATE_SCORE, depth: 1, topMoves: [{ mv, score: MATE_SCORE }] };
        legalMoves.push(mv);
      }
    }
    if (legalMoves.length === 0) return null;
    if (legalMoves.length === 1) return { mv: legalMoves[0], score: evaluate(), depth: 1, topMoves: [{ mv: legalMoves[0], score: evaluate() }] };

    const safeMoves = [];
    for (const mv of legalMoves) {
      makeMove(mv);
      const oppWinsNow = hasInstantWinFast();
      unmakeMove();
      if (!oppWinsNow) safeMoves.push(mv);
    }
    const rootMoves = safeMoves.length > 0 ? safeMoves : legalMoves;
    let bestMove = rootMoves[0];
    let bestScore = -MATE_SCORE;
    let maxDepthReached = 0;
    const rootScores = new Map();
    const softLimit = Math.round(hardLimit * 0.78);
    const dCap = maxDepth || 8;

    for (let depth = 1; depth <= dCap; depth++) {
      allowTimeout = depth > 1;
      if (depth > 1 && (timedOut || performance.now() - startTime >= softLimit)) break;
      let alpha = -MATE_SCORE, beta = MATE_SCORE, delta = 45;
      if (depth >= 4 && Math.abs(bestScore) < MATE_BOUND) { alpha = bestScore - delta; beta = bestScore + delta; }
      rootMoves.sort((a, b) => {
        if (a === bestMove) return -1;
        if (b === bestMove) return 1;
        return (rootScores.get(b) ?? -99999) - (rootScores.get(a) ?? -99999);
      });
      let iterBest = bestMove, iterScore = -MATE_SCORE - 1;
      while (true) {
        let a = alpha, b = beta;
        iterScore = -MATE_SCORE - 1;
        let completed = true;
        for (let idx = 0; idx < rootMoves.length; idx++) {
          const mv = rootMoves[idx];
          makeMove(mv);
          const givesChk = inCheckSide(stm);
          const newDepth = depth - 1 + (givesChk ? 1 : 0);
          let sc;
          if (idx === 0) {
            sc = -negamax(newDepth, -b, -a, 1, true);
          } else {
            sc = -negamax(newDepth, -a - 1, -a, 1, true);
            if (!timedOut && sc > a && sc < b) sc = -negamax(newDepth, -b, -a, 1, true);
          }
          unmakeMove();
          if (timedOut) { completed = false; break; }
          rootScores.set(mv, sc);
          if (sc > iterScore) {
            iterScore = sc;
            iterBest = mv;
            if (sc > a) { a = sc; if (a >= b) break; }
          }
        }
        if (!completed) break;
        if (iterScore <= alpha) { alpha = Math.max(-MATE_SCORE, alpha - delta); delta *= 3; }
        else if (iterScore >= beta) { beta = Math.min(MATE_SCORE, beta + delta); delta *= 3; }
        else {
          bestMove = iterBest; bestScore = iterScore; maxDepthReached = depth;
          storeTT(hLo, hHi, depth, bestScore, TT_EXACT, bestMove, 0);
          break;
        }
      }
      if (timedOut || bestScore > MATE_BOUND || bestScore < -MATE_BOUND) break;
    }
    const topMoves = rootMoves
      .map((mv) => ({ mv, score: rootScores.get(mv) ?? -99999 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
    return { mv: bestMove, score: bestScore, depth: maxDepthReached, topMoves };
  }
  `;
  code = code.replace("  function search(pos, ctrl, budgetMs) {", searchCapFn + "\n  function search(pos, ctrl, budgetMs) {");

  const hook = `
  globalThis.__SHOGI_EXPORTS__ = {
    ShinkenEngine,
    generateLegalMoves,
    applyMoveRaw,
    isInstantWinMove,
    inCheck,
    computeHash,
    countsAsTrophy,
  };
`;
  code = code.replace(/\n\}\)\(\);\s*$/, "\n" + hook + "\n})();\n");
  return code;
}

function createInitialPos() {
  const board = new Array(81).fill(null);
  const put = (f, r, kind, side) => { board[f * 9 + r] = { kind, side, promoted: false }; };
  const back = ["L", "N", "S", "G", "K", "G", "S", "N", "L"];
  for (let f = 0; f < 9; f++) {
    put(f, 0, back[f], 0);
    put(f, 2, "P", 0);
    put(f, 8, back[f], 1);
    put(f, 6, "P", 1);
  }
  put(1, 1, "B", 0); put(7, 1, "R", 0);
  put(7, 7, "B", 1); put(1, 7, "R", 1);
  return {
    board,
    hands: [
      { K:0,R:0,B:0,G:0,S:0,N:0,L:0,P:0 },
      { K:0,R:0,B:0,G:0,S:0,N:0,L:0,P:0 }
    ],
    trophies: [0, 0],
    trophyPieces: [[], []],
    sideToMove: 0,
    ply: 0,
    historyKeys: []
  };
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 1831565813) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function keyStr(hi, lo) { return hi + ":" + lo; }

// ================= WORKER THREAD =================
if (!isMainThread) {
  globalThis.self = { onmessage: null, postMessage: () => {} };
  if (!globalThis.performance) globalThis.performance = performance;
  eval(workerData.code);
  const E = globalThis.__SHOGI_EXPORTS__;
  const S = E.ShinkenEngine;
  const rng = mulberry32(workerData.seed);

  function clonePos(p) {
    return {
      board: p.board.map((x) => (x ? { ...x } : null)),
      hands: [{ ...p.hands[0] }, { ...p.hands[1] }],
      trophies: [p.trophies[0], p.trophies[1]],
      sideToMove: p.sideToMove,
      ply: p.ply,
      historyKeys: p.historyKeys.slice(-8)
    };
  }

  function applyPacked(pos, mv) {
    const obj = S.unpackMove(mv, pos.sideToMove);
    return E.applyMoveRaw(pos, obj);
  }

  function isGameOver(pos) {
    if (pos.trophies[0] >= 7 || pos.trophies[1] >= 7) return true;
    let sk = false, gk = false;
    for (let i = 0; i < 81; i++) {
      const p = pos.board[i];
      if (p && p.kind === "K") { if (p.side === 0) sk = true; else gk = true; }
    }
    if (!sk || !gk) return true;
    return false;
  }

  // Adversarial move picker: greedy trophy hunter, fork dropper, or noisy top-K
  function pickAdversarialMove(pos, style) {
    const legal = E.generateLegalMoves(pos);
    if (legal.length === 0) return null;
    for (const m of legal) {
      if (E.isInstantWinMove(pos, m)) return m;
    }
    if (style === "greedy_trophy") {
      // Strongly prefers capturing non-pawn pieces, promotions, and drops
      const scored = legal.map((m) => {
        let s = rng() * 40;
        if (m.captured && E.countsAsTrophy(m.captured)) s += 300;
        if (m.promote) s += 120;
        if (m.drop && (m.piece === "B" || m.piece === "R" || m.piece === "G" || m.piece === "S")) s += 110;
        // Avoid walking into instant 1-move loss
        const nx = E.applyMoveRaw(pos, m);
        S.loadPosition(nx);
        if (S.hasInstantWin()) s -= 2000;
        return { m, s };
      });
      scored.sort((a, b) => b.s - a.s);
      const topN = Math.min(4, scored.length);
      return scored[Math.floor(rng() * topN)].m;
    }
    // Style "tactical_mix": depth-3 search, pick among top 3-5 moves with weighted randomness
    const res = S.getPackedBest(pos, 35, 3);
    if (!res || !res.topMoves || res.topMoves.length === 0) return legal[Math.floor(rng() * legal.length)];
    const pool = res.topMoves.filter((x) => x.score >= res.score - (style === "sharp" ? 140 : 260));
    const pick = pool[Math.floor(rng() * Math.min(pool.length, style === "sharp" ? 3 : 5))] || res.topMoves[0];
    return S.unpackMove(pick.mv, pos.sideToMove);
  }

  const entries = new Map(); // key -> { hi, lo, mv, score, depth, flags }
  function record(hi, lo, mv, score, depth, flags) {
    if (depth < 5 && Math.abs(score) < 28000) return;
    const k = keyStr(hi, lo);
    const prev = entries.get(k);
    if (!prev || depth > prev.depth || (depth === prev.depth && (flags & 1) > (prev.flags & 1))) {
      entries.set(k, { hi, lo, mv, score: Math.max(-30000, Math.min(30000, score | 0)), depth: Math.min(255, depth), flags });
    }
  }

  const { mode, target, seeds, budgetMs, maxDepth } = workerData;

  if (mode === "opening_tree") {
    // Expand opening & early-midgame tree from assigned root branches
    const queue = [];
    for (const item of seeds) {
      queue.push(item); // { pos, ply }
    }
    let idx = 0;
    while (entries.size < target && idx < queue.length) {
      const { pos, ply } = queue[idx++];
      if (isGameOver(pos)) continue;
      S.loadPosition(pos);
      const h = S.getHash();
      if (entries.has(keyStr(h.hi, h.lo))) continue;

      // Deeper search at earlier plies
      const bMs = ply <= 2 ? Math.round(budgetMs * 1.8) : ply <= 5 ? Math.round(budgetMs * 1.2) : budgetMs;
      const dCap = ply <= 2 ? Math.min(maxDepth + 1, 9) : maxDepth;
      const res = S.getPackedBest(pos, bMs, dCap);
      if (!res || res.instant) continue;
      const isCrit = Math.abs(res.score) >= 28000 ? 1 : 0;
      record(res.hi, res.lo, res.mv, res.score, res.depth, (1 << 1) | isCrit);

      // Branching factor decreases with ply so we cover wide early openings + deep tactical lines
      if (ply < 13 && queue.length < target * 2.5) {
        const branchN = ply <= 1 ? 14 : ply <= 3 ? 6 : ply <= 5 ? 4 : ply <= 8 ? 3 : 2;
        const cands = res.topMoves ? res.topMoves.slice(0, branchN) : [{ mv: res.mv }];
        for (const c of cands) {
          const nx = applyPacked(pos, c.mv);
          queue.push({ pos: nx, ply: ply + 1 });
        }
      }
    }
  } else {
    // mode === "adversarial_games":
    // Play adversarial + tactical games, mine shallow-vs-deep anti-loss patterns ("投了パターン")
    // and 4-6 trophy reach patterns!
    const styles = ["tactical_mix", "sharp", "greedy_trophy"];
    let gamesPlayed = 0;
    while (entries.size < target) {
      gamesPlayed++;
      let pos = createInitialPos();
      const style = styles[gamesPlayed % styles.length];
      const deepSide = gamesPlayed % 2;

      // Randomize 1-4 opening moves to ensure broad coverage across games
      const randPlies = 1 + Math.floor(rng() * 4);
      for (let p = 0; p < randPlies && !isGameOver(pos); p++) {
        const mvObj = pickAdversarialMove(pos, p === 0 ? "sharp" : "tactical_mix");
        if (!mvObj) break;
        pos = E.applyMoveRaw(pos, mvObj);
      }

      for (let step = 0; step < 90 && entries.size < target && !isGameOver(pos); step++) {
        const t0 = pos.trophies[0], t1 = pos.trophies[1];
        const isReach = t0 >= 4 || t1 >= 4;
        const isCriticalReach = t0 >= 5 || t1 >= 5;

        // Check if we should deeply analyze this position
        const shouldAnalyze =
          isCriticalReach ||
          (isReach && rng() < 0.75) ||
          (pos.sideToMove === deepSide && rng() < 0.55) ||
          (step <= 18 && rng() < 0.45);

        if (shouldAnalyze) {
          S.loadPosition(pos);
          const h = S.getHash();
          if (!entries.has(keyStr(h.hi, h.lo))) {
            // 1. Quick shallow probe (depth 2) to detect "投了パターン" (blunders a shallow search makes!)
            const shallow = S.getPackedBest(pos, 18, 2);
            // 2. Deep search (depth 6-8)
            const bMs = isCriticalReach ? Math.round(budgetMs * 1.35) : budgetMs;
            const dCap = isCriticalReach ? Math.min(maxDepth + 1, 9) : maxDepth;
            const deep = S.getPackedBest(pos, bMs, dCap);

            if (deep && !deep.instant && deep.legalCount > 1) {
              let isBlunderTrap = false;
              if (shallow && shallow.mv !== deep.mv) {
                // Check how bad the shallow move actually was (if it wasn't even near deep's top score)
                const shInTop = deep.topMoves?.find((x) => x.mv === shallow.mv);
                if (!shInTop || deep.score - shInTop.score >= 180) isBlunderTrap = true;
              }
              const cat = isReach ? 3 : isBlunderTrap ? 2 : 4;
              const crit = (isBlunderTrap || isCriticalReach || Math.abs(deep.score) >= 28000) ? 1 : 0;
              record(deep.hi, deep.lo, deep.mv, deep.score, deep.depth, (cat << 1) | crit);

              // If critical anti-loss or reach pattern, also solve the top 1-2 opponent replies
              // so COM knows the full multi-move refutation / survival sequence!
              if ((isBlunderTrap || isCriticalReach) && entries.size < target) {
                const afterBest = applyPacked(pos, deep.mv);
                if (!isGameOver(afterBest)) {
                  const oppProbe = S.getPackedBest(afterBest, 25, 3);
                  if (oppProbe && oppProbe.topMoves) {
                    const oppReplies = oppProbe.topMoves.slice(0, isCriticalReach ? 2 : 1);
                    for (const r of oppReplies) {
                      if (entries.size >= target) break;
                      const afterOpp = applyPacked(afterBest, r.mv);
                      if (isGameOver(afterOpp)) continue;
                      S.loadPosition(afterOpp);
                      const hh = S.getHash();
                      if (entries.has(keyStr(hh.hi, hh.lo))) continue;
                      const follow = S.getPackedBest(afterOpp, budgetMs, maxDepth);
                      if (follow && !follow.instant && follow.legalCount > 1) {
                        record(follow.hi, follow.lo, follow.mv, follow.score, follow.depth, (cat << 1) | crit);
                      }
                    }
                  }
                }
              }

              // Advance game using deep move on deepSide (or adversarial move on opp side)
              if (pos.sideToMove === deepSide) {
                pos = applyPacked(pos, deep.mv);
                continue;
              }
            }
          }
        }

        // Advance game
        const mvObj = pickAdversarialMove(pos, style);
        if (!mvObj) break;
        pos = E.applyMoveRaw(pos, mvObj);
      }

      // Periodically report progress
      if (gamesPlayed % 15 === 0) {
        parentPort.postMessage({ type: "progress", workerId: workerData.workerId, count: entries.size, games: gamesPlayed });
      }
    }
  }

  parentPort.postMessage({ type: "done", workerId: workerData.workerId, entries: Array.from(entries.values()) });
  process.exit(0);
}

// ================= MAIN THREAD =================
const args = process.argv.slice(2);
const targetTotal = Number(args.find((a) => a.startsWith("--target="))?.split("=")[1] || 13500);
const budgetMs = Number(args.find((a) => a.startsWith("--budget="))?.split("=")[1] || 110);
const maxDepth = Number(args.find((a) => a.startsWith("--depth="))?.split("=")[1] || 7);
const numWorkers = Math.min(os.cpus().length, 8);

console.log(`[ShinkenBookGen] target=${targetTotal}, budget=${budgetMs}ms, maxDepth=${maxDepth}, workers=${numWorkers}`);
const tStart = performance.now();
const code = extractWorkerCode();

// Prepare opening seeds (all 30 legal 1st moves from initial position!)
globalThis.self = { onmessage: null, postMessage: () => {} };
if (!globalThis.performance) globalThis.performance = performance;
eval(code);
const E = globalThis.__SHOGI_EXPORTS__;
const S = E.ShinkenEngine;

const initPos = createInitialPos();
const initLegal = E.generateLegalMoves(initPos);
// Solve root position deeply first!
const rootRes = S.getPackedBest(initPos, 800, 9);
const masterMap = new Map();
if (rootRes) {
  masterMap.set(keyStr(rootRes.hi, rootRes.lo), {
    hi: rootRes.hi, lo: rootRes.lo, mv: rootRes.mv,
    score: rootRes.score, depth: rootRes.depth, flags: (1 << 1) | 1
  });
}

// Split all 30 first-move responses across 3 opening-tree workers!
const openingWorkers = Math.min(3, numWorkers);
const gameWorkers = numWorkers - openingWorkers;
const openingTargetEach = Math.ceil((targetTotal * 0.42) / openingWorkers);
const gameTargetEach = Math.ceil((targetTotal * 0.65) / Math.max(1, gameWorkers));

const firstMovePositions = initLegal.map((m) => ({ pos: E.applyMoveRaw(initPos, m), ply: 1 }));
const promises = [];

for (let w = 0; w < openingWorkers; w++) {
  const chunk = firstMovePositions.filter((_, i) => i % openingWorkers === w);
  promises.push(new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { workerId: w, mode: "opening_tree", target: openingTargetEach, seeds: chunk, code, seed: 1001 + w * 97, budgetMs, maxDepth }
    });
    worker.on("message", (msg) => {
      if (msg.type === "done") {
        console.log(`  Worker #${w} (opening_tree) finished: ${msg.entries.length} entries`);
        resolve(msg.entries);
      }
    });
    worker.on("error", reject);
  }));
}

for (let w = 0; w < gameWorkers; w++) {
  const wid = openingWorkers + w;
  promises.push(new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { workerId: wid, mode: "adversarial_games", target: gameTargetEach, seeds: [], code, seed: 5003 + w * 131, budgetMs, maxDepth }
    });
    worker.on("message", (msg) => {
      if (msg.type === "progress") {
        if (msg.count % 400 < 40) console.log(`    [W#${msg.workerId}] ${msg.count} entries (${msg.games} games)`);
      } else if (msg.type === "done") {
        console.log(`  Worker #${wid} (adversarial_games) finished: ${msg.entries.length} entries`);
        resolve(msg.entries);
      }
    });
    worker.on("error", reject);
  }));
}

const results = await Promise.all(promises);
for (const list of results) {
  for (const e of list) {
    const k = keyStr(e.hi, e.lo);
    const prev = masterMap.get(k);
    if (!prev || e.depth > prev.depth || (e.depth === prev.depth && (e.flags & 1) > (prev.flags & 1))) {
      masterMap.set(k, e);
    }
  }
}

const all = Array.from(masterMap.values());
// Sort ascending by unsigned (hi, lo) for O(log N) binary search
all.sort((a, b) => (a.hi !== b.hi ? (a.hi >>> 0) - (b.hi >>> 0) : (a.lo >>> 0) - (b.lo >>> 0)));

// Serialize to compact 16-byte binary format
const buf = Buffer.alloc(16 + all.length * 16);
buf.writeUInt32LE(0x4B424853, 0); // "SHBK"
buf.writeUInt16LE(1, 4);          // version 1
buf.writeUInt16LE(16, 6);         // entrySize 16
buf.writeUInt32LE(all.length, 8); // count
buf.writeUInt32LE(0, 12);         // reserved

let off = 16;
const catCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
let critCount = 0;
const depthHist = {};
for (const e of all) {
  buf.writeUInt32LE(e.hi >>> 0, off);
  buf.writeUInt32LE(e.lo >>> 0, off + 4);
  buf.writeInt32LE(e.mv | 0, off + 8);
  buf.writeInt16LE(Math.max(-30000, Math.min(30000, e.score | 0)), off + 12);
  buf.writeUInt8(e.depth & 0xff, off + 14);
  buf.writeUInt8(e.flags & 0xff, off + 15);
  off += 16;
  const cat = (e.flags >>> 1) & 7;
  catCounts[cat] = (catCounts[cat] || 0) + 1;
  if (e.flags & 1) critCount++;
  depthHist[e.depth] = (depthHist[e.depth] || 0) + 1;
}

fs.writeFileSync(OUT_PATH, buf);
const elapsed = ((performance.now() - tStart) / 1000).toFixed(1);
console.log(`[ShinkenBookGen] DONE in ${elapsed}s!`);
console.log(`  Unique entries : ${all.length}`);
console.log(`  File size      : ${buf.length} bytes (${(buf.length / 1024).toFixed(1)} KB)`);
console.log(`  Categories     : opening=${catCounts[1]||0}, anti-loss=${catCounts[2]||0}, reach(4-6)=${catCounts[3]||0}, tactical=${catCounts[4]||0}`);
console.log(`  Critical/forced: ${critCount}`);
console.log(`  Depth histogram: ${JSON.stringify(depthHist)}`);
