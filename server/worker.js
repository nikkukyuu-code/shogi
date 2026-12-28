// 7GET将棋 online ranking — same rules as the local ranking: per difficulty, a player's best (shortest)
// own-turn time to WIN vs COM, ascending, top 100. Medals = current 1〜3位 per difficulty.
const ORIGINS = ['https://nikkukyuu-code.github.io'];
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const DIFFS = ['beginner', 'intermediate', 'advanced', 'serious', 'shinken'];
// 2026-12-29 神剣勝負 ranking reset — NON-DESTRUCTIVE: nothing is deleted or updated in D1.
// Public difficulty 'shinken' is stored under the internal key 'shinken_v2' from the reset on, so the
// 神剣勝負 board starts empty while every pre-reset row stays in D1 untouched (history / backup).
// Games started (token issued) or finished before the reset are not recorded on the new board, so
// pre-reset records resent later (saved results, old tokens, local-best migration) cannot refill it.
const SHINKEN_DB = 'shinken_v2';
const SHINKEN_RESET_AT = Date.UTC(2026, 11, 28, 18, 0, 0); // 2026-12-29 03:00:00 JST
const dbDiff = (d) => (d === 'shinken' ? SHINKEN_DB : d);
const pubDiff = (d) => (d === SHINKEN_DB ? 'shinken' : d);
const MEDAL_DIFFS = ['beginner', 'intermediate', 'advanced', 'serious', SHINKEN_DB];
const MIN_WALL_SEC = 10, MAX_AGE_SEC = 6 * 3600, MIN_MS = 2000, MS_PER_MOVE = 150, MIN_MOVES = 3;
const SEAL_SECRET = 'SET_AT_DEPLOY'; // real value only in the deployed Worker (also embedded obfuscated in the client)
const TOK_PLAYER_H = 40, TOK_IP_H = 80, REG_IP_H = 10, TOP = 100;
const cors = (q) => { const o = q.headers.get('Origin') || ''; return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) || LOCAL.test(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }; };
const J = (q, d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(q) } });
const E = (q, c, m, s = 400) => J(q, { ok: false, error: c, message: m }, s);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rnd = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const nick = (s) => { let n = String(s == null ? '' : s).normalize('NFKC').replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim(); n = [...n].slice(0, 12).join(''); return n || '名無し'; };
async function auth(env, id, secret) {
  if (typeof id !== 'string' || typeof secret !== 'string' || id.length > 64 || secret.length > 128) return null;
  const r = await env.DB.prepare('SELECT id, nickname, secret_hash FROM players WHERE id = ?').bind(id).first();
  return r && r.secret_hash === await sha(secret) ? r : null;
}
// Nickname claiming: ONE read of the existing names that could collide (the base itself, or the base
// truncated to make room for a numeric suffix), then pick the smallest free number in memory and write once.
// Only if a concurrent registration won the race (UNIQUE) do we re-read and retry, a few times at most.
// (The old version tried 名無し, 名無し2, 名無し3 ... one D1 write at a time; once ~35 names were taken each
// attempt cost a round trip and new registrations exceeded the client's 6 s timeout.)
function nickCandidate(base, i) {
  if (i <= 1) return base;
  const s = String(i);
  return [...base].slice(0, 12 - s.length).join('') + s;
}
async function claim(env, base, write) {
  const pre = [...base].slice(0, 9).join(''); // every candidate starts with this (suffix is at most 3 digits: 12 - 3 = 9)
  for (let attempt = 0; attempt < 5; attempt++) {
    const { results } = await env.DB.prepare('SELECT nickname FROM players WHERE nickname = ?1 OR substr(nickname, 1, ?2) = ?3').bind(base, [...pre].length, pre).all();
    const taken = new Set(results.map((r) => r.nickname));
    let chosen = null, idx = 0;
    for (let i = 1; i <= 500; i++) { const n = nickCandidate(base, i); if (!taken.has(n)) { chosen = n; idx = i; break; } }
    if (chosen == null) throw new Error('nickname exhausted');
    try { await write(chosen); return { nickname: chosen, adjusted: idx > 1 }; }
    catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; }
  }
  throw new Error('nickname busy');
}

// Score sealing: AES-GCM + HMAC-SHA256, keys derived from SEAL_SECRET and the single-use match token.
const b64d = (s) => Uint8Array.from(atob(String(s)), (c) => c.charCodeAt(0));
async function sealKeys(token) {
  const enc = new TextEncoder();
  const a = await crypto.subtle.digest('SHA-256', enc.encode('enc|' + SEAL_SECRET + '|' + token));
  const m = await crypto.subtle.digest('SHA-256', enc.encode('mac|' + SEAL_SECRET + '|' + token));
  return {
    aes: await crypto.subtle.importKey('raw', a, 'AES-GCM', false, ['decrypt']),
    mac: await crypto.subtle.importKey('raw', m, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']),
  };
}
async function openSeal(token, b) {
  if (typeof b.iv !== 'string' || typeof b.ct !== 'string' || typeof b.mac !== 'string' || b.ct.length > 4000) return null;
  try {
    const k = await sealKeys(token);
    const ok = await crypto.subtle.verify('HMAC', k.mac, b64d(b.mac), new TextEncoder().encode(b.iv + '.' + b.ct));
    if (!ok) return null;
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(b.iv) }, k.aes, b64d(b.ct));
    const o = JSON.parse(new TextDecoder().decode(pt));
    return o && o.t === token && typeof o.n === 'string' && o.n.length >= 8 ? o : null;
  } catch (_) { return null; }
}

// Late re-registration markers (additive table; rows are never deleted). A lid is one finished game.
let lateReady = false;
async function ensureLate(env) {
  if (lateReady) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS late_ids (lid TEXT PRIMARY KEY, player_id TEXT NOT NULL, difficulty TEXT NOT NULL, ms INTEGER NOT NULL, ended_at INTEGER NOT NULL, created_at INTEGER NOT NULL, ip TEXT)').run();
  lateReady = true;
}
const LATE_MAX_AGE_MS = 7 * 86400e3, LATE_SKEW_MS = 10 * 60e3, LATE_MAX_DUR_MS = 6 * 3600e3;
const lidOk = (s) => typeof s === 'string' && /^[0-9a-f]{16,40}$/.test(s);
async function rankOf(env, d, id) {
  const best = await env.DB.prepare('SELECT ms FROM bests WHERE player_id = ? AND difficulty = ?').bind(id, d).first();
  if (!best) return { best: null, rank: null };
  const r = await env.DB.prepare('SELECT COUNT(*) c FROM bests WHERE difficulty = ? AND (ms < ? OR (ms = ? AND at < (SELECT at FROM bests WHERE player_id = ? AND difficulty = ?)))').bind(d, best.ms, best.ms, id, d).first();
  return { best: best.ms, rank: r.c + 1 };
}
async function recordBest(env, id, d, ms, at) {
  const prev = await env.DB.prepare('SELECT ms FROM bests WHERE player_id = ? AND difficulty = ?').bind(id, d).first();
  const updated = !prev || ms < prev.ms;
  if (updated) await env.DB.prepare('INSERT INTO bests (player_id, difficulty, ms, at) VALUES (?,?,?,?) ON CONFLICT(player_id, difficulty) DO UPDATE SET ms = excluded.ms, at = excluded.at').bind(id, d, ms, at).run();
  const rr = await rankOf(env, d, id);
  return { updated, best: updated ? ms : prev.ms, rank: rr.rank };
}

const body = async (q) => { try { return await q.json(); } catch (_) { return {}; } };
const BOARD = 'SELECT b.player_id, b.ms, b.at, p.nickname FROM bests b JOIN players p ON p.id = b.player_id WHERE b.difficulty = ? ORDER BY b.ms ASC, b.at ASC, b.player_id ASC';
export default {
  async fetch(q, env) {
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(q) });
    const url = new URL(q.url), path = url.pathname.replace(/\/+$/, '') || '/', ip = q.headers.get('CF-Connecting-IP') || '0', now = Date.now();
    try {
      if (path === '/' || path === '/health') return J(q, { ok: true, service: 'shogi-ranking', now });
      if (path === '/register' && q.method === 'POST') {
        const b = await body(q);
        const c = await env.DB.prepare('SELECT COUNT(*) c FROM players WHERE ip = ? AND created_at > ?').bind(ip, now - 3600e3).first();
        if (c.c >= REG_IP_H) return E(q, 'rate', '登録が多すぎます。しばらく待ってください', 429);
        const id = 'g' + rnd(12), secret = rnd(24), h = await sha(secret);
        const r = await claim(env, nick(b.nickname), (n) => env.DB.prepare('INSERT INTO players (id, secret_hash, nickname, ip, created_at) VALUES (?,?,?,?,?)').bind(id, h, n, ip, now).run());
        return J(q, { ok: true, id, secret, ...r });
      }
      if (path === '/nickname' && q.method === 'POST') {
        const b = await body(q), p = await auth(env, b.id, b.secret);
        if (!p) return E(q, 'auth', '認証に失敗しました', 401);
        const want = nick(b.nickname);
        if (want === p.nickname) return J(q, { ok: true, nickname: want, adjusted: false });
        return J(q, { ok: true, ...await claim(env, want, (n) => env.DB.prepare('UPDATE players SET nickname = ? WHERE id = ?').bind(n, p.id).run()) });
      }
      if (path === '/match/start' && q.method === 'POST') {
        const b = await body(q), p = await auth(env, b.id, b.secret);
        if (!p) return E(q, 'auth', '認証に失敗しました', 401);
        if (!DIFFS.includes(b.difficulty)) return E(q, 'diff', '難易度が不正です');
        const h = now - 3600e3;
        const [x, y] = await env.DB.batch([
          env.DB.prepare('SELECT COUNT(*) c FROM tokens WHERE player_id = ? AND issued_at > ?').bind(p.id, h),
          env.DB.prepare('SELECT COUNT(*) c FROM tokens WHERE ip = ? AND issued_at > ?').bind(ip, h)]);
        if (x.results[0].c >= TOK_PLAYER_H || y.results[0].c >= TOK_IP_H) return E(q, 'rate', '対局回数が多すぎます（1時間あたりの上限）', 429);
        const token = rnd(16);
        await env.DB.batch([
          env.DB.prepare('INSERT INTO tokens (token, player_id, ip, difficulty, issued_at) VALUES (?,?,?,?,?)').bind(token, p.id, ip, dbDiff(b.difficulty), now),
          env.DB.prepare("DELETE FROM tokens WHERE issued_at < ? AND token NOT LIKE 'late:%'").bind(now - 2 * 86400e3)]);
        return J(q, { ok: true, token });
      }
      if (path === '/match/submit' && q.method === 'POST') {
        const b = await body(q), p = await auth(env, b.id, b.secret);
        if (!p) return E(q, 'auth', '認証に失敗しました', 401);
        const hasToken = typeof b.token === 'string' && b.token.length > 0 && b.token.length <= 64 && !b.token.startsWith('late:');
        if (!hasToken) {
          // Tokenless late path: the game never got a match token (registration / start failed).
          // Duration and end time are client-sealed (weaker than server timing), so we still require the HMAC seal,
          // the same value checks as the token path, a unique lid per game, a 7-day window and rate limits.
          if (!lidOk(b.lid)) return E(q, 'token', 'トークンがありません');
          if (!DIFFS.includes(b.difficulty)) return E(q, 'diff', '難易度が不正です');
          await ensureLate(env);
          const o = await openSeal('late:' + b.lid, b);
          if (!o || o.k !== b.lid) return E(q, 'seal', '記録の署名が不正です（改ざん）', 422);
          const ms = Number(o.s), moves = Number(o.m), dur = Number(o.d), ended = Number(o.e);
          if (o.f !== b.difficulty) return E(q, 'diff', '難易度が一致しません', 422);
          if (![ms, moves, dur, ended].every(Number.isSafeInteger) || ms < 0 || moves < 0) return E(q, 'value', '記録が不正です');
          const prevLid = await env.DB.prepare('SELECT player_id, difficulty, ms FROM late_ids WHERE lid = ?').bind(b.lid).first();
          if (prevLid) {
            if (prevLid.player_id !== p.id) return E(q, 'id', 'この記録は既に登録されています', 409);
            const rr = await rankOf(env, prevLid.difficulty, p.id);
            rr.rank = prevLid.difficulty === 'shinken' ? null : rr.rank;
            return J(q, { ok: true, difficulty: pubDiff(prevLid.difficulty), updated: false, ms: prevLid.ms, best: rr.best, rank: rr.rank, duplicate: true });
          }
          if (dur < MIN_WALL_SEC * 1000 || dur > LATE_MAX_DUR_MS) return E(q, 'time', '対局時間が不正です', 422);
          if (b.difficulty === 'shinken' && ended < SHINKEN_RESET_AT) return E(q, 'expired', '初期化前の神剣勝負の記録は登録されません', 422);
          if (ended > now + LATE_SKEW_MS || now - ended > (b.difficulty === 'shinken' ? 30 * 86400e3 : LATE_MAX_AGE_MS)) return E(q, 'expired', '登録の期限切れです', 422);
          if (moves < MIN_MOVES) return E(q, 'moves', '手数が少なすぎます', 422);
          if (ms < MIN_MS || ms < moves * MS_PER_MOVE) return E(q, 'cap', '記録が速すぎます', 422);
          if (ms > dur + 2000) return E(q, 'time', '対局時間と記録が一致しません', 422);
          const hr = now - 3600e3;
          const [la, lc] = await env.DB.batch([
            env.DB.prepare('SELECT COUNT(*) c FROM late_ids WHERE player_id = ? AND created_at > ?').bind(p.id, hr),
            env.DB.prepare('SELECT COUNT(*) c FROM late_ids WHERE ip = ? AND created_at > ?').bind(ip, hr)]);
          if (la.results[0].c >= TOK_PLAYER_H || lc.results[0].c >= TOK_IP_H) return E(q, 'rate', '対局回数が多すぎます（1時間あたりの上限）', 429);
          try {
            await env.DB.prepare('INSERT INTO late_ids (lid, player_id, difficulty, ms, ended_at, created_at, ip) VALUES (?,?,?,?,?,?,?)').bind(b.lid, p.id, dbDiff(b.difficulty), ms, Math.min(ended, now), now, ip).run();
          } catch (e) {
            if (/UNIQUE/i.test(String(e && e.message))) { const rr = await rankOf(env, dbDiff(b.difficulty), p.id); return J(q, { ok: true, difficulty: b.difficulty, updated: false, ms, best: rr.best, rank: rr.rank, duplicate: true }); }
            throw e;
          }
          const dl = dbDiff(b.difficulty);
          const rec = await recordBest(env, p.id, dl, ms, Math.min(ended, now));
          return J(q, { ok: true, difficulty: b.difficulty, updated: rec.updated, ms, best: rec.best, rank: rec.rank, late: true });
        }
        const o = await openSeal(b.token, b);
        if (!o) return E(q, 'seal', '記録の署名が不正です（改ざん）', 422);
        const ms = Number(o.s), moves = Number(o.m);
        if (!Number.isSafeInteger(ms) || !Number.isSafeInteger(moves) || ms < 0 || moves < 0) return E(q, 'value', '記録が不正です');
        const t = await env.DB.prepare('UPDATE tokens SET used_at = ?1 WHERE token = ?2 AND player_id = ?3 AND used_at IS NULL RETURNING issued_at, difficulty').bind(now, b.token, p.id).first();
        if (!t) {
          // Late resend: if this very game was already registered late (tokenless path), answer ok without recording twice.
          if (lidOk(b.lid)) {
            await ensureLate(env);
            const pl = await env.DB.prepare('SELECT player_id, difficulty, ms FROM late_ids WHERE lid = ?').bind(b.lid).first();
            if (pl && pl.player_id === p.id) { const rr = await rankOf(env, pl.difficulty, p.id); return J(q, { ok: true, difficulty: pubDiff(pl.difficulty), updated: false, ms: pl.ms, best: rr.best, rank: pl.difficulty === 'shinken' ? null : rr.rank, duplicate: true }); }
          }
          return E(q, 'token', 'トークンが無効か使用済みです', 409);
        }
        const wall = now - t.issued_at;
        if (wall < MIN_WALL_SEC * 1000) return E(q, 'fast', '対局時間が短すぎます', 422);
        // Normal submits: 6 h. A saved result resent later (late: true) is accepted for 7 days; the token stays single-use.
        if (wall > (b.late === true ? LATE_MAX_AGE_MS : MAX_AGE_SEC * 1000)) return E(q, 'expired', 'トークンの期限切れです', 422);
        if (moves < MIN_MOVES) return E(q, 'moves', '手数が少なすぎます', 422);
        if (ms < MIN_MS || ms < moves * MS_PER_MOVE) return E(q, 'cap', '記録が速すぎます', 422);
        if (ms > wall + 2000) return E(q, 'time', '対局時間と記録が一致しません', 422);
        // Pre-reset 神剣勝負 games: tokens issued by the old code carry 'shinken' (new code issues 'shinken_v2').
        if (t.difficulty === 'shinken') return E(q, 'expired', '初期化前の神剣勝負の記録は登録されません', 422);
        const d = t.difficulty;
        if (lidOk(b.lid)) {
          // Remember this game's lid so a later tokenless resend of the same game cannot record it a second time.
          try { await ensureLate(env); await env.DB.prepare('INSERT OR IGNORE INTO late_ids (lid, player_id, difficulty, ms, ended_at, created_at, ip) VALUES (?,?,?,?,?,?,?)').bind(b.lid, p.id, d, ms, now, 0, ip).run(); } catch (_) { /* marker only */ }
        }
        const prev = await env.DB.prepare('SELECT ms FROM bests WHERE player_id = ? AND difficulty = ?').bind(p.id, d).first();
        const updated = !prev || ms < prev.ms;
        if (updated) await env.DB.prepare('INSERT INTO bests (player_id, difficulty, ms, at) VALUES (?,?,?,?) ON CONFLICT(player_id, difficulty) DO UPDATE SET ms = excluded.ms, at = excluded.at').bind(p.id, d, ms, now).run();
        const best = updated ? ms : prev.ms;
        const r = await env.DB.prepare('SELECT COUNT(*) c FROM bests WHERE difficulty = ? AND (ms < ? OR (ms = ? AND at < (SELECT at FROM bests WHERE player_id = ? AND difficulty = ?)))').bind(d, best, best, p.id, d).first();
        return J(q, { ok: true, difficulty: pubDiff(d), updated, ms, best, rank: r.c + 1 });
      }
      if (path === '/ranking' && q.method === 'GET') {
        const pub = DIFFS.includes(url.searchParams.get('difficulty')) ? url.searchParams.get('difficulty') : 'serious';
        const d = dbDiff(pub);
        const me = url.searchParams.get('id') || '';
        const { results } = await env.DB.prepare(BOARD + ' LIMIT 5000').bind(d).all();
        const top = results.slice(0, TOP).map((r, i) => ({ rank: i + 1, id: r.player_id, nickname: r.nickname, ms: r.ms, at: r.at }));
        let mine = null;
        if (me) { const i = results.findIndex((r) => r.player_id === me); if (i >= 0) mine = { rank: i + 1, ms: results[i].ms, at: results[i].at }; }
        return J(q, { ok: true, difficulty: pub, total: results.length, top, me: mine });
      }
      if (path === '/medals' && q.method === 'GET') {
        const ids = (url.searchParams.get('ids') || '').split(',').map((s) => s.trim()).filter((s) => /^g[0-9a-f]{24}$/.test(s)).slice(0, 4);
        const out = {}; for (const id of ids) out[id] = { medals: [] };
        if (ids.length) {
          const ph = ids.map(() => '?').join(',');
          const { results } = await env.DB.prepare(`WITH r AS (SELECT player_id, difficulty, ms, ROW_NUMBER() OVER (PARTITION BY difficulty ORDER BY ms ASC, at ASC, player_id ASC) rn FROM bests WHERE difficulty IN (${MEDAL_DIFFS.map((x) => `'${x}'`).join(',')})) SELECT * FROM r WHERE rn <= 3 AND player_id IN (${ph})`).bind(...ids).all();
          for (const r of results) out[r.player_id].medals.push({ difficulty: pubDiff(r.difficulty), rank: r.rn, ms: r.ms });
          const n = await env.DB.prepare(`SELECT id, nickname FROM players WHERE id IN (${ph})`).bind(...ids).all();
          for (const r of n.results) out[r.id].nickname = r.nickname;
        }
        return J(q, { ok: true, medals: out });
      }
      return E(q, 'notfound', 'not found', 404);
    } catch (e) { return E(q, 'server', 'サーバーエラー: ' + String(e && e.message || e).slice(0, 120), 500); }
  },
};
