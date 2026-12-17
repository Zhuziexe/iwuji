(() => {
  'use strict';

  const BUNDLE = 'com.pineapple.dapai';
  const PREFS_KEY = 'wujios.dapai.prefs';
  const AI_NAMES = ['豆沙包', 'iGenzhao', 'deepsleep'];
  const AI_EMOJI = { '豆沙包': '🥟', 'iGenzhao': '🤖', 'deepsleep': '😴' };

  const DIFFS = {
    easy: { label: '简单', desc: 'AI 随便出牌，轻松上手' },
    medium: { label: '中等', desc: 'AI 会算牌，势均力敌' },
    hard: { label: '困难', desc: 'AI 偷看你的手牌，气死你' },
  };

  const SUITS = ['♠', '♥', '♣', '♦'];
  const RANK_TEXT = {
    3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9',
    10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: '2',
  };
  const TYPE_NAMES = {
    single: '单张', pair: '对子', triple: '三张',
    triple1: '三带一', triple2: '三带二',
    straight: '顺子', cpairs: '三连对', airplane: '飞机',
    bomb: '炸弹', rocket: '王炸',
  };
  const RULES = [
    { name: '单个', ex: '3 / 大王' },
    { name: '对子', ex: '22 / 77' },
    { name: '三张', ex: '666' },
    { name: '三带一', ex: '3334' },
    { name: '三带二', ex: '33355（33356 不行）' },
    { name: '顺子', ex: '56789（5 张起，不含 2 和王）' },
    { name: '三连对', ex: '445566（只限三连对）' },
    { name: '飞机', ex: '666777（连续三张，不带牌）' },
    { name: '炸弹', ex: '6666' },
    { name: '王炸', ex: '小王 + 大王' },
  ];

  /* =========================================================
     牌与牌型
     ========================================================= */
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }

  function makeDeck() {
    const deck = [];
    let id = 0;
    for (let rank = 3; rank <= 15; rank++) {
      for (const suit of SUITS) {
        deck.push({ id: id++, rank, suit, red: suit === '♥' || suit === '♦' });
      }
    }
    deck.push({ id: id++, rank: 16, suit: '★', red: false });
    deck.push({ id: id++, rank: 17, suit: '★', red: true });
    return deck;
  }

  function sortCards(cards) {
    return cards.slice().sort((a, b) => {
      if (b.rank !== a.rank) return b.rank - a.rank;
      return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    });
  }

  function cardLabel(card) {
    if (card.rank >= 16) return card.rank === 16 ? '小王' : '大王';
    return RANK_TEXT[card.rank];
  }

  function cardHTML(card, opts) {
    const o = opts || {};
    const isJoker = card.rank >= 16;
    const cls = ['dp-card'];
    if (o.table) cls.push('dp-card--table');
    if (card.red) cls.push('is-red');
    if (o.selected) cls.push('is-selected');
    const tag = o.button ? 'button' : 'div';
    const attrs = o.button ? ` type="button" data-cid="${card.id}"` : '';
    return `<${tag} class="${cls.join(' ')}"${attrs}>` +
      `<span class="dp-card__rank${isJoker ? ' dp-card__rank--joker' : ''}">${cardLabel(card)}</span>` +
      `<span class="dp-card__suit">${isJoker ? '★' : card.suit}</span>` +
      `</${tag}>`;
  }

  function mkCombo(type, key, len) {
    return { type, key, len, name: TYPE_NAMES[type] };
  }

  function classify(cards) {
    if (!cards || !cards.length) return null;
    const n = cards.length;
    const counts = new Map();
    for (const c of cards) counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
    const entries = [...counts.entries()].sort((a, b) => a[0] - b[0]);
    const ranks = entries.map(e => e[0]);
    const size = entries.length;

    if (n === 1) return mkCombo('single', cards[0].rank, 1);

    if (n === 2 && size === 2 && counts.get(16) === 1 && counts.get(17) === 1) {
      return mkCombo('rocket', 17, 1);
    }
    if (n === 2 && size === 1 && ranks[0] <= 15) {
      return mkCombo('pair', ranks[0], 1);
    }
    if (n === 3 && size === 1 && ranks[0] <= 15) {
      return mkCombo('triple', ranks[0], 1);
    }
    if (n === 4 && size === 1 && ranks[0] <= 15) {
      return mkCombo('bomb', ranks[0], 1);
    }

    if (n === 4 && size === 2) {
      const triple = entries.find(([r, c]) => c === 3 && r <= 15);
      if (triple) return mkCombo('triple1', triple[0], 1);
    }
    if (n === 5 && size === 2) {
      const triple = entries.find(([r, c]) => c === 3 && r <= 15);
      const pair = entries.find(([r, c]) => c === 2 && r <= 15);
      if (triple && pair) return mkCombo('triple2', triple[0], 1);
    }

    if (n >= 5 && n <= 12 && size === n && entries.every(([, c]) => c === 1)) {
      const min = ranks[0];
      const max = ranks[ranks.length - 1];
      if (min >= 3 && max <= 14 && max - min === n - 1) {
        return mkCombo('straight', max, n);
      }
    }

    if (n === 6 && size === 3 && entries.every(([, c]) => c === 2)) {
      const min = ranks[0];
      const max = ranks[2];
      if (min >= 3 && max <= 14 && max - min === 2) {
        return mkCombo('cpairs', max, 3);
      }
    }

    if (n >= 6 && n % 3 === 0 && size === n / 3 && entries.every(([, c]) => c === 3)) {
      const k = n / 3;
      const min = ranks[0];
      const max = ranks[ranks.length - 1];
      if (min >= 3 && max <= 14 && max - min === k - 1) {
        return mkCombo('airplane', max, k);
      }
    }

    return null;
  }

  function canBeat(a, b) {
    if (!a) return false;
    if (!b) return true;
    if (a.type === 'rocket') return b.type !== 'rocket';
    if (b.type === 'rocket') return false;
    if (a.type === 'bomb') return b.type === 'bomb' ? a.key > b.key : true;
    if (b.type === 'bomb') return false;
    if (a.type !== b.type) return false;
    if (a.len !== b.len) return false;
    return a.key > b.key;
  }

  function removeCards(hand, cards) {
    const ids = new Set(cards.map(c => c.id));
    return hand.filter(c => !ids.has(c.id));
  }

  /* =========================================================
     AI 工具
     ========================================================= */
  function createCache() {
    return { moves: new Map(), turns: new Map() };
  }

  function handKey(cards) {
    return cards.map(c => c.id).sort((a, b) => a - b).join(',');
  }

  function rankKey(cards) {
    return cards.map(c => c.rank).sort((a, b) => a - b).join(',');
  }

  function getMoves(hand, cache) {
    const key = handKey(hand);
    if (cache.moves.has(key)) return cache.moves.get(key);

    const groups = new Map();
    for (const c of hand) {
      if (!groups.has(c.rank)) groups.set(c.rank, []);
      groups.get(c.rank).push(c);
    }
    const ranks = [...groups.keys()].sort((a, b) => a - b);
    const out = [];
    const seen = new Set();

    function push(cards) {
      const combo = classify(cards);
      if (!combo) return;
      const ids = cards.map(c => c.id).sort((a, b) => a - b);
      const k = ids.join(',');
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ cards, combo });
    }

    // 单、对、三、炸
    for (const r of ranks) {
      const g = groups.get(r);
      push([g[0]]);
      if (r <= 15 && g.length >= 2) push(g.slice(0, 2));
      if (r <= 15 && g.length >= 3) push(g.slice(0, 3));
      if (r <= 15 && g.length >= 4) push(g.slice(0, 4));
    }
    // 王炸
    if (groups.has(16) && groups.has(17)) {
      push([groups.get(16)[0], groups.get(17)[0]]);
    }
    // 三带一 / 三带二
    for (const r of ranks) {
      if (r > 15) continue;
      const g = groups.get(r);
      if (g.length < 3) continue;
      for (const r2 of ranks) {
        if (r2 === r) continue;
        push([...g.slice(0, 3), groups.get(r2)[0]]);
      }
      for (const r2 of ranks) {
        if (r2 === r || r2 > 15) continue;
        const g2 = groups.get(r2);
        if (g2.length >= 2) push([...g.slice(0, 3), ...g2.slice(0, 2)]);
      }
    }
    // 顺子
    for (let start = 3; start <= 14;) {
      if (!groups.has(start)) { start++; continue; }
      let end = start;
      while (end + 1 <= 14 && groups.has(end + 1)) end++;
      const runLen = end - start + 1;
      if (runLen >= 5) {
        for (let len = 5; len <= runLen; len++) {
          for (let s = start; s + len - 1 <= end; s++) {
            const cards = [];
            for (let r = s; r < s + len; r++) cards.push(groups.get(r)[0]);
            push(cards);
          }
        }
      }
      start = end + 1;
    }
    // 三连对（仅 3 连对）
    for (let start = 3; start <= 14;) {
      if (!groups.has(start) || groups.get(start).length < 2) { start++; continue; }
      let end = start;
      while (end + 1 <= 14 && groups.has(end + 1) && groups.get(end + 1).length >= 2) end++;
      for (let s = start; s + 2 <= end; s++) {
        const cards = [];
        for (let r = s; r <= s + 2; r++) {
          const g = groups.get(r);
          cards.push(g[0], g[1]);
        }
        push(cards);
      }
      start = end + 1;
    }
    // 飞机（连续三张，至少 2 组，不带牌）
    for (let start = 3; start <= 14;) {
      if (!groups.has(start) || groups.get(start).length < 3) { start++; continue; }
      let end = start;
      while (end + 1 <= 14 && groups.has(end + 1) && groups.get(end + 1).length >= 3) end++;
      const runLen = end - start + 1;
      if (runLen >= 2) {
        for (let len = 2; len <= runLen; len++) {
          for (let s = start; s + len - 1 <= end; s++) {
            const cards = [];
            for (let r = s; r < s + len; r++) {
              const g = groups.get(r);
              cards.push(g[0], g[1], g[2]);
            }
            push(cards);
          }
        }
      }
      start = end + 1;
    }

    cache.moves.set(key, out);
    return out;
  }

  // 粗略估计一手牌还需要多少次出牌才能走完
  function estimateTurns(cards, cache) {
    const key = rankKey(cards);
    if (cache.turns.has(key)) return cache.turns.get(key);

    const counts = new Array(18).fill(0);
    for (const c of cards) counts[c.rank]++;
    let turns = 0;

    if (counts[16] > 0 && counts[17] > 0) {
      turns++;
      counts[16]--;
      counts[17]--;
    }
    for (let r = 3; r <= 15; r++) {
      if (counts[r] >= 4) { turns++; counts[r] -= 4; }
    }

    function extractRuns(minCount, perRank, minLen) {
      let changed = false;
      let i = 3;
      while (i <= 14) {
        if (counts[i] < minCount) { i++; continue; }
        let j = i;
        while (j + 1 <= 14 && counts[j + 1] >= minCount) j++;
        const len = j - i + 1;
        if (len >= minLen) {
          for (let r = i; r <= j; r++) counts[r] -= perRank;
          turns++;
          changed = true;
        } else {
          i = j + 1;
        }
      }
      return changed;
    }

    let guard = 0;
    while (extractRuns(1, 1, 5) && guard++ < 30) {}
    guard = 0;
    while (extractRuns(3, 3, 2) && guard++ < 30) {}
    guard = 0;
    while (extractRuns(2, 2, 3) && guard++ < 30) {}

    for (let r = 3; r <= 15; r++) {
      while (counts[r] >= 3) {
        turns++;
        counts[r] -= 3;
        let kicker = -1;
        for (let x = 3; x <= 17; x++) {
          if (x !== r && counts[x] === 1) { kicker = x; break; }
        }
        if (kicker >= 0) {
          counts[kicker] -= 1;
        } else {
          for (let x = 3; x <= 15; x++) {
            if (x !== r && counts[x] === 2) { kicker = x; break; }
          }
          if (kicker >= 0) counts[kicker] -= 2;
        }
      }
    }
    for (let r = 3; r <= 15; r++) {
      while (counts[r] >= 2) { turns++; counts[r] -= 2; }
    }
    for (let r = 3; r <= 17; r++) {
      if (counts[r] > 0) turns += counts[r];
    }

    if (cache.turns.size > 600) cache.turns.clear();
    cache.turns.set(key, turns);
    return turns;
  }

  function bestBeatForOpponent(oppHand, combo, cache) {
    const cands = getMoves(oppHand, cache).filter(m => canBeat(m.combo, combo));
    if (!cands.length) return null;
    let best = null;
    let bestScore = -Infinity;
    for (const m of cands) {
      const rem = removeCards(oppHand, m.cards);
      let s = -estimateTurns(rem, cache) * 10;
      if (m.combo.type === 'bomb') s -= 4;
      if (m.combo.type === 'rocket') s -= 6;
      if (rem.length === 0) s += 1000;
      if (s > bestScore) { bestScore = s; best = m; }
    }
    return best;
  }

  function easyPick(hand, moves, lastPlay) {
    if (lastPlay && hand.length > 3 && Math.random() < 0.22) return null;
    const simple = moves.filter(m => m.combo.type !== 'bomb' && m.combo.type !== 'rocket');
    const pool = simple.length ? simple : moves;
    if (!pool.length) return null;
    const sorted = pool.slice().sort((a, b) =>
      (a.combo.key - b.combo.key) || (a.cards.length - b.cards.length)
    );
    return sorted[Math.floor(Math.random() * Math.min(sorted.length, 3))];
  }

  function mediumPick(pidx, state, hand, lastPlay, moves, cache) {
    const n = state.players.length;
    const urgent = !lastPlay ? false
      : lastPlay.combo.type === 'bomb'
        || lastPlay.combo.type === 'rocket'
        || state.players[lastPlay.player].hand.length <= 2
        || hand.length <= 5;

    let pool = moves;
    const simple = moves.filter(m => m.combo.type !== 'bomb' && m.combo.type !== 'rocket');
    if (!lastPlay) {
      if (simple.length) pool = simple;
    } else if (!urgent) {
      if (!simple.length) return null; // 不急着交炸弹
      pool = simple;
    }

    const nextIdx = (pidx + 1) % n;
    const nextOppCount = state.players[nextIdx].hand.length;

    let best = null;
    let bestScore = -Infinity;
    for (const m of pool) {
      const rem = removeCards(hand, m.cards);
      let s = -estimateTurns(rem, cache) * 10 + m.cards.length * 0.2 - m.combo.key * 0.01;
      if (m.combo.type === 'bomb') s -= 12;
      if (m.combo.type === 'rocket') s -= 16;
      if (m.combo.type === 'single' && m.combo.key < 15) {
        if (nextOppCount <= 1) s -= 5;
        else if (!lastPlay && nextOppCount <= 2) s -= 2;
      }
      if (!lastPlay && nextOppCount === 1 && m.combo.type !== 'single') s += 0.5;
      if (s > bestScore) { bestScore = s; best = m; }
    }
    return best;
  }

  function hardPick(pidx, state, hand, lastPlay, moves, cache) {
    const n = state.players.length;
    const humanIdx = state.players.findIndex(p => p.isHuman);
    const opts = [];
    for (const m of moves) opts.push({ m, pass: false });
    if (lastPlay) opts.push({ m: null, pass: true });

    let best = null;
    let bestScore = -Infinity;
    for (const opt of opts) {
      let score = 0;
      if (opt.pass) {
        score = -estimateTurns(hand, cache) * 8 - 1.5;
        const lp = state.players[lastPlay.player];
        if (lp.hand.length <= 2) score -= 6;
        else if (lp.hand.length <= 4) score -= 2;
        if (lp.isHuman) score -= 0.8;
        if (humanIdx >= 0) {
          const hc = state.players[humanIdx].hand.length;
          if (hc <= 3) score -= (4 - hc) * 1.5;
        }
      } else {
        const m = opt.m;
        const ownAfter = removeCards(hand, m.cards);
        score = -estimateTurns(ownAfter, cache) * 8;
        if (m.combo.type === 'bomb') score -= 2;
        if (m.combo.type === 'rocket') score -= 3;

        // 作弊：直接看其他所有人的真实手牌，判断这手牌能不能被压、能不能把人送走
        let anyoneCanBeat = false;
        for (let k = 1; k < n; k++) {
          const oi = (pidx + k) % n;
          const opp = state.players[oi];
          const resp = bestBeatForOpponent(opp.hand, m.combo, cache);
          if (!resp) continue;
          anyoneCanBeat = true;
          const rem = removeCards(opp.hand, resp.cards);
          if (rem.length === 0) { score -= 600; break; }
          score -= 3 + (opp.hand.length - rem.length) * 0.3;
          if (opp.isHuman) score -= 1.5;
          if (rem.length <= 2) score -= 4;
          score -= Math.max(0, estimateTurns(opp.hand, cache) - estimateTurns(rem, cache)) * 1.2;
        }
        if (!anyoneCanBeat) score += 6;

        if (humanIdx >= 0) {
          const h = state.players[humanIdx];
          score -= Math.max(0, 4 - h.hand.length) * 0.8;
        }
      }
      if (score > bestScore) { bestScore = score; best = opt; }
    }
    if (!best) return null;
    return best.pass ? null : best.m;
  }

  function aiChoose(diff, pidx, state, hand, lastPlay, cache) {
    const all = getMoves(hand, cache);
    const moves = lastPlay ? all.filter(m => canBeat(m.combo, lastPlay.combo)) : all.slice();
    if (lastPlay && moves.length === 0) return null;
    const win = moves.find(m => m.cards.length === hand.length);
    if (win) return win;
    if (diff === 'easy') return easyPick(hand, moves, lastPlay);
    if (diff === 'medium') return mediumPick(pidx, state, hand, lastPlay, moves, cache);
    return hardPick(pidx, state, hand, lastPlay, moves, cache);
  }

  /* =========================================================
     自适应（只用容器尺寸，不用 media）
     ========================================================= */
  function applyFit(el) {
    if (!el) return;
    const w = el.clientWidth || 360;
    const h = el.clientHeight || 640;
    let size = 'sm';
    if (w < 340) size = 'xs';
    else if (w < 480) size = 'sm';
    else if (w < 720) size = 'md';
    else size = 'lg';
    const short = h < 540;
    el.dataset.size = size;
    el.dataset.short = short ? '1' : '0';
    el.style.setProperty('--dp-w', w + 'px');
    el.style.setProperty('--dp-h', h + 'px');

    let cw = Math.max(52, Math.min(82, Math.round(w * 0.155)));
    if (short) cw = Math.min(cw, 54);
    if (size === 'xs') cw = Math.min(cw, 50);
    const cwt = Math.max(46, Math.round(cw * 0.94));
    el.style.setProperty('--dp-cw', cw + 'px');
    el.style.setProperty('--dp-ch', Math.round(cw * 1.42) + 'px');
    el.style.setProperty('--dp-cwt', cwt + 'px');
    el.style.setProperty('--dp-cht', Math.round(cwt * 1.42) + 'px');
  }

  function attachFit(el) {
    applyFit(el);
    let ro = null;
    const onResize = () => applyFit(el);
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onResize);
      ro.observe(el);
    } else {
      window.addEventListener('resize', onResize);
    }
    return () => {
      if (ro) { ro.disconnect(); ro = null; }
      else window.removeEventListener('resize', onResize);
    };
  }

  /* =========================================================
     偏好
     ========================================================= */
  function loadPrefs() {
    const out = { difficulty: 'easy', players: 2 };
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return out;
      const obj = JSON.parse(raw);
      if (obj && DIFFS[obj.difficulty]) out.difficulty = obj.difficulty;
      if (obj && (obj.players === 2 || obj.players === 3)) out.players = obj.players;
    } catch (e) {}
    return out;
  }

  function savePrefs(difficulty, players) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ difficulty, players }));
    } catch (e) {}
  }

  function showToast(msg) {
    try { window.ZhuziToast?.show?.(msg); } catch (e) {}
  }

  const BACK_MESSAGE = '再次侧滑';
  const backGuard = { count: 0, timer: null };

  function resetBackGuard() {
    backGuard.count = 0;
    if (backGuard.timer) { clearTimeout(backGuard.timer); backGuard.timer = null; }
  }

  function handleGameBack() {
    backGuard.count++;
    if (backGuard.count >= 2) {
      resetBackGuard();
      return true;
    }
    showToast(BACK_MESSAGE);
    if (backGuard.timer) clearTimeout(backGuard.timer);
    backGuard.timer = setTimeout(() => {
      backGuard.count = 0;
      backGuard.timer = null;
    }, 2500);
    return false;
  }

  /* =========================================================
     主页
     ========================================================= */
  function homeHTML() {
    const diffBtns = Object.keys(DIFFS).map(k => `
      <button type="button" class="dp-opt" data-diff="${k}">
        <span class="dp-opt__title">${DIFFS[k].label}</span>
        <span class="dp-opt__desc">${DIFFS[k].desc}</span>
      </button>`).join('');
    const ruleHTML = RULES.map(r => `
      <div class="dp-rule">
        <div class="dp-rule__name">${r.name}</div>
        <div class="dp-rule__ex">${r.ex}</div>
      </div>`).join('');
    return `
      <div class="dp-root dp-home">
        <div class="dp-home__inner">
          <div class="dp-hero">
            <img class="dp-hero__icon" src="../assets/pineapple-dapai.svg" alt="">
            <div class="dp-hero__text">
              <h1 class="dp-hero__title">菠萝打牌</h1>
              <div class="dp-hero__sub">竖屏也能爽快出牌 · 本地 AI 离线对战</div>
            </div>
          </div>

          <section class="dp-section">
            <div class="dp-section__title">选择难度</div>
            <div class="dp-opts" id="dpDiffOpts">${diffBtns}</div>
            <div class="dp-diff-hint" id="dpDiffHint"></div>
          </section>

          <section class="dp-section">
            <div class="dp-section__title">选择人数</div>
            <div class="dp-opts" id="dpPlayerOpts">
              <button type="button" class="dp-opt" data-players="2">
                <span class="dp-opt__title">2 人</span>
                <span class="dp-opt__desc">你 vs 1 个 AI</span>
              </button>
              <button type="button" class="dp-opt" data-players="3">
                <span class="dp-opt__title">3 人</span>
                <span class="dp-opt__desc">你 vs 2 个 AI</span>
              </button>
            </div>
          </section>

          <button type="button" class="dp-start" id="dpStart">开始游戏</button>

          <section class="dp-rules">
            <div class="dp-rules__title">牌型规则</div>
            <div class="dp-rules__grid">${ruleHTML}</div>
            <div class="dp-rules__note">同牌型、同张数比大小；炸弹 / 王炸可以压任意牌型。手里只剩三张时允许单独出（避免残局卡死）。</div>
          </section>
        </div>
      </div>`;
  }

  /* =========================================================
     游戏页
     ========================================================= */
  function gameHTML() {
    return `
      <div class="dp-root dp-game">
        <div class="dp-shell">
          <div class="dp-opps" id="dpOpps"></div>
          <div class="dp-table">
            <div class="dp-table__label" id="dpTableLabel"></div>
            <div class="dp-table__cards" id="dpPlayed"></div>
            <div class="dp-banner" id="dpBanner"></div>
          </div>
          <div class="dp-bottom">
            <div class="dp-statusrow">
              <div class="dp-you" id="dpYou"></div>
              <div class="dp-meta" id="dpMeta"></div>
              <div class="dp-combo" id="dpCombo"></div>
            </div>
            <div class="dp-btns">
              <button type="button" class="dp-btn dp-btn--ghost" id="dpPass">不要</button>
              <button type="button" class="dp-btn dp-btn--primary" id="dpPlay">出牌</button>
            </div>
            <div class="dp-hand" id="dpHand"></div>
          </div>
        </div>
        <div class="dp-overlay" id="dpOverlay" hidden></div>
      </div>`;
  }

  /* =========================================================
     样式（没有任何 @media）
     ========================================================= */
  const STYLES = `
    .dp-root {
      position: absolute; inset: 0;
      display: flex; flex-direction: column;
      box-sizing: border-box;
      color: #1c2536;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      user-select: none; -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent;
      overflow: hidden;
    }
    .dp-root *, .dp-root *::before, .dp-root *::after { box-sizing: border-box; }
    .dp-root button { font-family: inherit; }

    /* ---------- 主页 ---------- */
    .dp-home {
      background: var(--wj-bg, #fff);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      padding-top: var(--statusbar-h, 0px);
      align-items: stretch;
      scrollbar-width: none;
    }
    .dp-home::-webkit-scrollbar { display: none; }
    .dp-home__inner {
      width: 100%;
      max-width: 680px;
      margin: 0 auto;
      padding: clamp(18px, calc(var(--dp-w, 360px) * 0.06), 34px)
               clamp(14px, calc(var(--dp-w, 360px) * 0.05), 28px)
               calc(32px + env(safe-area-inset-bottom, 0px));
      display: flex; flex-direction: column; gap: 18px;
    }
    .dp-hero { display: flex; align-items: center; gap: 14px; padding-top: 4px; }
    .dp-hero__icon {
      width: clamp(68px, calc(var(--dp-w, 360px) * 0.20), 100px);
      height: clamp(68px, calc(var(--dp-w, 360px) * 0.20), 100px);
      border-radius: 20px; flex: 0 0 auto; display: block;
      box-shadow: 0 10px 24px rgba(31, 122, 83, .22);
    }
    .dp-hero__text { min-width: 0; }
    .dp-hero__title {
      margin: 0;
      font-size: clamp(30px, calc(var(--dp-w, 360px) * 0.078), 44px);
      font-weight: 800; letter-spacing: .5px; line-height: 1.15;
    }
    .dp-hero__sub {
      margin-top: 5px;
      font-size: clamp(16px, calc(var(--dp-w, 360px) * 0.042), 20px);
      color: #637086; line-height: 1.4;
    }
    .dp-section { display: flex; flex-direction: column; gap: 8px; }
    .dp-section__title {
      font-size: clamp(19px, calc(var(--dp-w, 360px) * 0.052), 24px);
      font-weight: 700; color: #314256; padding-left: 2px;
    }
    .dp-opts { display: flex; flex-wrap: wrap; gap: 10px; }
    .dp-opt {
      flex: 1 1 138px; min-width: 0;
      display: flex; flex-direction: column; align-items: flex-start; gap: 3px;
      border: 1.5px solid var(--wj-border-strong, #e3e9f2);
      background: var(--wj-bg-alt, #f2f5fa);
      border-radius: 16px; padding: 11px 13px;
      color: var(--wj-text, #1c2536);
      text-align: left; cursor: pointer;
      transition: border-color .15s, background .15s, box-shadow .15s, transform .08s;
    }
    .dp-opt:active { transform: scale(.98); }
    .dp-opt.is-active {
      border-color: #1f7a53; background: #e9f6ef;
      box-shadow: inset 0 0 0 1px #1f7a53;
    }
    .dp-opt__title {
      font-size: clamp(21px, calc(var(--dp-w, 360px) * 0.055), 26px);
      font-weight: 800; line-height: 1.2;
    }
    .dp-opt__desc {
      font-size: clamp(16px, calc(var(--dp-w, 360px) * 0.043), 19px);
      color: #5d6b80; line-height: 1.4;
      white-space: normal; word-break: break-word;
    }
    .dp-opt.is-active .dp-opt__desc { color: #2b6d51; }
    .dp-diff-hint {
      font-size: clamp(16px, calc(var(--dp-w, 360px) * 0.043), 19px);
      color: #8a6a2f; background: #fdf6e7;
      border-radius: 10px; padding: 7px 10px; line-height: 1.45;
    }
    .dp-start {
      width: 100%; border: 0; border-radius: 18px;
      padding: 15px 20px; min-height: 54px;
      background: linear-gradient(135deg, #2a9a66, #176947);
      color: #fff; font-size: clamp(22px, calc(var(--dp-w, 360px) * 0.06), 28px);
      font-weight: 800; letter-spacing: 1px;
      cursor: pointer; box-shadow: 0 10px 22px rgba(31, 122, 83, .26);
      transition: transform .08s, filter .15s;
    }
    .dp-start:active { transform: scale(.985); filter: brightness(.96); }
    .dp-rules {
      background: var(--wj-bg-alt, #f2f5fa);
      border-radius: 18px; padding: 14px 14px 12px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .dp-rules__title {
      font-size: clamp(19px, calc(var(--dp-w, 360px) * 0.052), 24px);
      font-weight: 800; color: #314256;
    }
    .dp-rules__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(156px, 1fr));
      gap: 7px;
    }
    .dp-rule {
      background: #fff; border: 1px solid #e7edf5; border-radius: 12px;
      padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; min-width: 0;
    }
    .dp-rule__name {
      font-size: clamp(16px, calc(var(--dp-w, 360px) * 0.043), 18px);
      font-weight: 800; color: #1f7a53;
    }
    .dp-rule__ex {
      font-size: clamp(17px, calc(var(--dp-w, 360px) * 0.047), 21px);
      color: #2a3749; line-height: 1.4; word-break: break-word;
    }
    .dp-rules__note {
      font-size: clamp(15px, calc(var(--dp-w, 360px) * 0.041), 17px);
      color: #718096; line-height: 1.5;
    }

    /* ---------- 游戏页 ---------- */
    .dp-game {
      background: linear-gradient(180deg, #eef6f1 0%, #e2efe7 100%);
    }
    .dp-shell {
      position: relative;
      flex: 1 1 auto; min-height: 0;
      width: 100%; max-width: 920px; margin: 0 auto;
      display: flex; flex-direction: column; gap: 5px;
      padding: calc(9px + var(--statusbar-h, 0px)) 12px calc(9px + env(safe-area-inset-bottom, 0px));
    }
    .dp-game[data-short="1"] .dp-shell { gap: 3px; padding-top: calc(5px + var(--statusbar-h, 0px)); }

    .dp-meta {
      flex: 0 0 auto; font-size: clamp(15px, calc(var(--dp-w, 360px) * 0.042), 18px);
      font-weight: 700;
      color: #25634a; background: #dff1e7;
      padding: 3px 9px; border-radius: 999px; white-space: nowrap;
    }

    .dp-opps { flex: 0 0 auto; display: flex; gap: 4px; min-height: 56px; }
    .dp-opp {
      flex: 1 1 0; min-width: 0;
      display: flex; align-items: center; gap: 8px;
      padding: 7px 9px; border-radius: 15px; background: #fff;
      border: 1.5px solid transparent;
      box-shadow: 0 3px 10px rgba(20, 50, 40, .06);
      transition: border-color .15s, box-shadow .15s;
    }
    .dp-opp.is-turn {
      border-color: #2f9a6b;
      box-shadow: 0 0 0 3px rgba(47, 154, 107, .14), 0 3px 10px rgba(20, 50, 40, .06);
    }
    .dp-opp__avatar {
      width: 38px; height: 38px; flex: 0 0 38px; border-radius: 11px;
      background: #e7f4ec; display: flex; align-items: center; justify-content: center;
      font-size: 22px;
    }
    .dp-opp__body { min-width: 0; flex: 1 1 auto; }
    .dp-opp__name {
      font-size: clamp(17px, calc(var(--dp-w, 360px) * 0.047), 21px);
      font-weight: 800; color: #233043;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .dp-opp__count {
      font-size: clamp(15px, calc(var(--dp-w, 360px) * 0.043), 17px);
      color: #6a778a; margin-top: 1px; white-space: nowrap;
    }
    .dp-opp__tag {
      flex: 0 0 auto; display: none;
      font-size: clamp(14px, calc(var(--dp-w, 360px) * 0.040), 16px);
      font-weight: 800;
      color: #b25b16; background: #fff1e3; border-radius: 999px;
      padding: 3px 7px; white-space: nowrap;
    }
    .dp-opp__tag.is-show { display: inline-block; }
    .dp-opp__tag.is-think { color: #2f5fa8; background: #e8f0fd; }

    .dp-table {
      position: relative;
      flex: 1 1 auto; min-height: 96px;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 2px; border-radius: 22px; padding: 8px 10px;
      background:
        radial-gradient(circle at 50% 32%, rgba(255, 255, 255, .15), transparent 62%),
        linear-gradient(155deg, #2f8f66 0%, #1f6a4b 55%, #17523a 100%);
      box-shadow: inset 0 2px 0 rgba(255, 255, 255, .14), inset 0 -5px 14px rgba(0, 0, 0, .10), 0 8px 20px rgba(20, 60, 40, .16);
      color: #f4fff8; overflow: hidden;
    }
    .dp-game[data-short="1"] .dp-table { min-height: 74px; padding: 4px 8px; gap: 1px; border-radius: 16px; }
    .dp-table__label {
      font-size: clamp(18px, calc(var(--dp-w, 360px) * 0.052), 22px);
      font-weight: 700; letter-spacing: .4px;
      color: rgba(240, 255, 248, .82); text-align: center;
      max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .dp-table__cards {
      display: flex; flex-wrap: nowrap; justify-content: center; align-items: center;
      gap: 2px; max-width: 100%;
      min-height: calc(var(--dp-cht, 58px) + 2px);
      overflow-x: auto; overflow-y: hidden; padding: 1px 3px;
      scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .dp-table__cards::-webkit-scrollbar { display: none; }
    .dp-table__empty {
      font-size: clamp(19px, calc(var(--dp-w, 360px) * 0.055), 23px);
      font-weight: 700;
      color: rgba(240, 255, 248, .62);
    }
    .dp-banner {
      max-width: 100%;
      font-size: clamp(18px, calc(var(--dp-w, 360px) * 0.052), 22px);
      font-weight: 700; color: #fff;
      background: rgba(0, 0, 0, .20); padding: 3px 10px; border-radius: 999px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    .dp-bottom { flex: 0 0 auto; display: flex; flex-direction: column; gap: 4px; min-height: 0; }
    .dp-statusrow {
      display: flex; align-items: center; justify-content: space-between;
      gap: 6px; min-height: 22px; padding: 0 4px;
    }
    .dp-you {
      font-size: clamp(15px, calc(var(--dp-w, 360px) * 0.043), 17px);
      font-weight: 800; color: #2a3a4d; white-space: nowrap;
    }
    .dp-combo {
      font-size: clamp(15px, calc(var(--dp-w, 360px) * 0.043), 17px);
      font-weight: 800; color: #2a6b4e;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: right;
    }
    .dp-combo.is-bad { color: #c2453f; }
    .dp-btns { display: flex; gap: 4px; }
    .dp-btn {
      flex: 1 1 0; min-width: 0; min-height: 48px;
      border: 0; border-radius: 14px; padding: 10px 12px;
      font-size: clamp(20px, calc(var(--dp-w, 360px) * 0.056), 24px);
      font-weight: 800; cursor: pointer;
      transition: transform .08s, filter .12s, opacity .12s;
    }
    .dp-btn:active:not(:disabled) { transform: scale(.98); }
    .dp-btn:disabled { opacity: .42; cursor: default; }
    .dp-btn--primary {
      background: linear-gradient(135deg, #2e9e6b, #1b7650); color: #fff;
      box-shadow: 0 6px 14px rgba(27, 118, 80, .25);
    }
    .dp-btn--ghost { background: #fff; color: #2b3a4c; border: 1.5px solid #d6e2da; }

    .dp-hand {
      display: flex; align-items: flex-end; gap: 3px;
      overflow-x: auto; overflow-y: hidden;
      padding: 18px 6px 8px;
      height: calc(var(--dp-ch, 80px) + 32px);
      min-height: calc(var(--dp-ch, 80px) + 32px);
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      background: rgba(255, 255, 255, .62);
      border-radius: 18px;
      border: 1px solid rgba(31, 122, 83, .10);
    }
    .dp-hand::-webkit-scrollbar { display: none; }

    .dp-card {
      position: relative; flex: 0 0 auto;
      width: var(--dp-cw, 60px); height: var(--dp-ch, 84px);
      border-radius: calc(var(--dp-cw, 60px) * 0.12);
      background: #fffdf7;
      border: 1.5px solid #d8d2c3;
      box-shadow: 0 2px 0 rgba(0, 0, 0, .06), 0 5px 12px rgba(20, 40, 30, .12);
      display: inline-flex; flex-direction: column; align-items: center;
      justify-content: space-between;
      padding: calc(var(--dp-cw, 60px) * 0.08) calc(var(--dp-cw, 60px) * 0.06);
      color: #1c2536; font-weight: 800; line-height: 1;
      cursor: pointer; overflow: hidden;
      font-variant-numeric: tabular-nums;
      appearance: none; -webkit-appearance: none;
      transition: transform .12s ease, border-color .12s ease, box-shadow .12s ease;
    }
    .dp-card.is-red { color: #d2373b; }
    .dp-card__rank { font-size: calc(var(--dp-cw, 60px) * 0.40); letter-spacing: -0.5px; }
    .dp-card__rank--joker { font-size: calc(var(--dp-cw, 60px) * 0.29); letter-spacing: 0; }
    .dp-card__suit { font-size: calc(var(--dp-cw, 60px) * 0.48); margin-bottom: 2px; }
    .dp-card--table {
      --dp-cw: var(--dp-cwt, 42px);
      --dp-ch: var(--dp-cht, 60px);
      cursor: default; pointer-events: none;
      box-shadow: 0 2px 6px rgba(0, 0, 0, .2);
      border-color: rgba(255, 255, 255, .5);
    }
    .dp-hand .dp-card.is-selected {
      transform: translateY(-12px);
      border-color: #e09a2b;
      box-shadow: 0 0 0 2px rgba(224, 154, 43, .35), 0 8px 14px rgba(20, 40, 30, .18);
    }
    .dp-hand .dp-card:active { transform: translateY(-4px); }
    .dp-hand .dp-card.is-selected:active { transform: translateY(-14px); }

    .dp-game[data-size="xs"] .dp-shell { padding-left: 8px; padding-right: 8px; }
    .dp-game[data-size="xs"] .dp-opp { padding: 6px 7px; gap: 6px; }
    .dp-game[data-size="xs"] .dp-opp__avatar { width: 34px; height: 34px; flex-basis: 34px; font-size: 20px; }
    .dp-game[data-size="xs"] .dp-opp__name { font-size: 16px; }
    .dp-game[data-size="xs"] .dp-opp__tag { font-size: 14px; padding: 2px 5px; }
    .dp-game[data-size="xs"] .dp-meta { font-size: 15px; padding: 5px 8px; }
    .dp-game[data-size="xs"] .dp-btn { font-size: 20px; min-height: 46px; padding: 8px 10px; }
    .dp-game[data-size="xs"] .dp-card__rank { letter-spacing: -1px; }

    .dp-game[data-size="sm"] .dp-opp { padding: 7px 8px; gap: 7px; }
    .dp-game[data-size="sm"] .dp-opp__name { font-size: 17px; }
    .dp-game[data-size="sm"] .dp-opp__tag { font-size: 15px; padding: 3px 6px; }

    .dp-game[data-short="1"] .dp-opps { min-height: 48px; }
    .dp-game[data-short="1"] .dp-opp { padding: 4px 7px; }
    .dp-game[data-short="1"] .dp-opp__avatar { width: 30px; height: 30px; flex-basis: 30px; font-size: 18px; }
    .dp-game[data-short="1"] .dp-opp__count { margin-top: 0; }
    .dp-game[data-short="1"] .dp-bottom { gap: 2px; }
    .dp-game[data-short="1"] .dp-btn { min-height: 42px; padding: 6px 10px; font-size: 20px; }
    .dp-game[data-short="1"] .dp-hand { padding-top: 16px; padding-bottom: 7px; height: calc(var(--dp-ch, 80px) + 27px); min-height: calc(var(--dp-ch, 80px) + 27px); }
    .dp-game[data-short="1"] .dp-hand .dp-card.is-selected { transform: translateY(-9px); }
    .dp-game[data-short="1"] .dp-table__label { font-size: 17px; }
    .dp-game[data-short="1"] .dp-banner { padding: 2px 8px; }

    .dp-overlay {
      position: absolute; inset: 0; z-index: 30;
      display: flex; align-items: center; justify-content: center;
      padding: 20px; background: rgba(10, 32, 22, .45);
      backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px);
      box-sizing: border-box;
    }
    .dp-overlay[hidden] { display: none; }
    .dp-modal {
      width: 100%; max-width: 340px;
      background: #fff; border-radius: 22px; padding: 22px 18px 18px;
      text-align: center; display: flex; flex-direction: column; gap: 10px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, .25);
    }
    .dp-modal__emoji { font-size: 46px; line-height: 1; }
    .dp-modal__title {
      font-size: clamp(23px, calc(var(--dp-w, 360px) * 0.065), 32px);
      font-weight: 800; color: #1c2536; line-height: 1.2;
    }
    .dp-modal__sub { font-size: 14px; color: #68758a; line-height: 1.45; }
    .dp-modal__btns { display: flex; gap: 9px; margin-top: 4px; }
  `;

  function pickAiNames(count) {
    return shuffle(AI_NAMES.slice()).slice(0, count);
  }

  /* =========================================================
     注册
     ========================================================= */
  ZhuziApps.registerInstalled({
    bundlename: BUNDLE,
    name: '菠萝打牌',
    icon: './assets/pineapple-dapai.svg',
    initialRoute: 'home',
    version: '1.0.6',
    author: 'Pineapple',
    description: '竖屏扑克对战，本地 AI 陪练',
    longdescription: '菠萝打牌：2/3 人对战，简单/中等/困难 AI。支持单个、对子、三张、三带一、三带二、顺子、三连对、飞机、炸弹、王炸，困难 AI 会偷看你的手牌。',
    devices: ['iwuji', 'pc'],
    styles: STYLES,

    routes: {
      home: {
        name: 'home',

        render() {
          return homeHTML();
        },

        mount(root, ctx) {
          const el = root.querySelector('.dp-root');
          const offFit = attachFit(el);
          const prefs = loadPrefs();
          let difficulty = prefs.difficulty;
          let players = prefs.players;
          const hint = el.querySelector('#dpDiffHint');

          function sync() {
            el.querySelectorAll('[data-diff]').forEach(b => {
              b.classList.toggle('is-active', b.dataset.diff === difficulty);
            });
            el.querySelectorAll('[data-players]').forEach(b => {
              b.classList.toggle('is-active', Number(b.dataset.players) === players);
            });
            hint.textContent = DIFFS[difficulty].desc;
          }

          function onClick(e) {
            const db = e.target.closest('[data-diff]');
            if (db) { difficulty = db.dataset.diff; sync(); return; }
            const pb = e.target.closest('[data-players]');
            if (pb) {
              players = Number(pb.dataset.players) === 3 ? 3 : 2;
              sync();
              return;
            }
            if (e.target.closest('#dpStart')) {
              savePrefs(difficulty, players);
              ctx.push('game', { difficulty, players });
            }
          }

          el.addEventListener('click', onClick);
          sync();

          return () => {
            el.removeEventListener('click', onClick);
            offFit();
          };
        },
      },

      game: {
        name: 'game',

        onBack() {
          return handleGameBack();
        },

        render() {
          return gameHTML();
        },

        mount(root, ctx) {
          const data = (ctx && ctx.data) || {};
          const difficulty = DIFFS[data.difficulty] ? data.difficulty : 'easy';
          const numPlayers = data.players === 3 ? 3 : 2;
          const el = root.querySelector('.dp-root');
          const offFit = attachFit(el);

          let state = null;
          let aiTimer = null;
          let cache = createCache();

          resetBackGuard();

          function clearAiTimer() {
            if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
          }

          function newGame() {
            clearAiTimer();
            cache = createCache();
            const deck = shuffle(makeDeck());
            const names = pickAiNames(numPlayers - 1);
            const players = [{
              name: '你', isHuman: true, human: true,
              emoji: '🍍', hand: [],
            }];
            for (let i = 0; i < numPlayers - 1; i++) {
              const name = names[i];
              players.push({
                name, isHuman: false,
                emoji: AI_EMOJI[name] || '🤖', hand: [],
              });
            }
            for (let i = 0; i < deck.length; i++) {
              players[i % numPlayers].hand.push(deck[i]);
            }
            for (const p of players) p.hand = sortCards(p.hand);

            state = {
              difficulty, numPlayers,
              players,
              turn: 0,
              lastPlay: null,
              passes: 0,
              selected: new Set(),
              passedFlags: new Set(),
              over: false,
              winner: null,
              banner: '',
              thinking: false,
            };
            renderAll();
            scheduleTurn();
          }

          function nextPlayer(i) {
            return (i + 1) % state.players.length;
          }

          function currentPlayer() {
            return state.players[state.turn];
          }

          function selectionInfo() {
            const hand = state.players[0].hand;
            const sel = hand.filter(c => state.selected.has(c.id));
            const combo = classify(sel);
            const myTurn = state.turn === 0 && !state.over && !state.thinking;
            let text;
            let bad = false;
            let ok = false;
            if (!sel.length) {
              text = '选择要出的牌';
              bad = true;
            } else if (!combo) {
              text = '牌型不符';
              bad = true;
            } else if (state.lastPlay && !canBeat(combo, state.lastPlay.combo)) {
              text = `${TYPE_NAMES[combo.type]} · 管不上`;
              bad = true;
            } else {
              text = `${TYPE_NAMES[combo.type]} · 可以出`;
              ok = myTurn;
            }
            return { sel, combo, text, bad, ok: ok && myTurn };
          }

          function updateControls() {
            const comboEl = el.querySelector('#dpCombo');
            const playBtn = el.querySelector('#dpPlay');
            const passBtn = el.querySelector('#dpPass');
            if (!comboEl || !playBtn || !passBtn) return;
            const info = selectionInfo();
            comboEl.textContent = info.text;
            comboEl.classList.toggle('is-bad', info.bad);
            const myTurn = state.turn === 0 && !state.over && !state.thinking;
            playBtn.disabled = !(myTurn && info.ok);
            passBtn.disabled = !(myTurn && !!state.lastPlay);
          }

          function renderHand() {
            const handEl = el.querySelector('#dpHand');
            if (!handEl) return;
            const sl = handEl.scrollLeft;
            const p = state.players[0];
            handEl.innerHTML = p.hand.map(c =>
              cardHTML(c, { button: true, selected: state.selected.has(c.id) })
            ).join('');
            handEl.scrollLeft = sl;
          }

          function renderOpps() {
            const wrap = el.querySelector('#dpOpps');
            if (!wrap) return;
            const html = [];
            for (let i = 1; i < state.players.length; i++) {
              const p = state.players[i];
              const isTurn = state.turn === i && !state.over;
              let tag = '';
              let tagCls = '';
              if (state.passedFlags.has(i)) {
                tag = '不要';
              } else if (isTurn && state.thinking) {
                tag = '思考中…';
                tagCls = ' is-think';
              } else if (isTurn) {
                tag = '出牌中';
                tagCls = ' is-think';
              }
              html.push(`
                <div class="dp-opp${isTurn ? ' is-turn' : ''}">
                  <div class="dp-opp__avatar">${p.emoji}</div>
                  <div class="dp-opp__body">
                    <div class="dp-opp__name">${p.name}</div>
                    <div class="dp-opp__count">剩余 <b>${p.hand.length}</b> 张</div>
                  </div>
                  <div class="dp-opp__tag${tag ? ' is-show' : ''}${tagCls}">${tag}</div>
                </div>`);
            }
            wrap.innerHTML = html.join('');
          }

          function renderTable() {
            const label = el.querySelector('#dpTableLabel');
            const played = el.querySelector('#dpPlayed');
            const banner = el.querySelector('#dpBanner');
            if (!label || !played || !banner) return;

            if (state.lastPlay) {
              const lp = state.lastPlay;
              label.textContent = `${state.players[lp.player].name} 出 · ${TYPE_NAMES[lp.combo.type]}`;
              played.innerHTML = lp.cards.map(c => cardHTML(c, { table: true })).join('');
            } else {
              label.textContent = '新一轮 · 自由出牌';
              played.innerHTML = '<span class="dp-table__empty">任意出牌</span>';
            }

            let msg;
            if (state.over) {
              msg = '本局结束';
            } else if (state.thinking) {
              msg = `${currentPlayer().name} 思考中…`;
            } else {
              msg = `${state.banner ? state.banner + ' · ' : ''}轮到 ${currentPlayer().name}`;
            }
            banner.textContent = msg;
          }

          function syncOverlay() {
            const overlay = el.querySelector('#dpOverlay');
            if (!overlay) return;
            if (!state.over) {
              overlay.hidden = true;
              overlay.innerHTML = '';
              return;
            }
            const won = state.winner === 0;
            const winner = state.players[state.winner];
            const sub = won
              ? '干得漂亮，AI 被你打服了'
              : (state.difficulty === 'hard'
                ? '困难 AI 偷看了你的手牌… 再来一局？'
                : '再来一局，找回场子');
            overlay.innerHTML = `
              <div class="dp-modal">
                <div class="dp-modal__emoji">${won ? '🎉' : '🤖'}</div>
                <div class="dp-modal__title">${won ? '你赢了！' : `${winner.name} 赢了`}</div>
                <div class="dp-modal__sub">${sub}</div>
                <div class="dp-modal__btns">
                  <button type="button" class="dp-btn dp-btn--ghost" id="dpHomeBtn">返回主页</button>
                  <button type="button" class="dp-btn dp-btn--primary" id="dpAgain">再来一局</button>
                </div>
              </div>`;
            overlay.hidden = false;
          }

          function renderAll() {
            if (!state) return;
            const meta = el.querySelector('#dpMeta');
            const you = el.querySelector('#dpYou');
            if (meta) meta.textContent = `${DIFFS[state.difficulty].label} · ${state.numPlayers}人`;
            if (you) you.textContent = `你 · 剩余 ${state.players[0].hand.length} 张`;
            renderOpps();
            renderTable();
            renderHand();
            updateControls();
            syncOverlay();
          }

          function scheduleTurn() {
            clearAiTimer();
            if (!state || state.over) return;
            const p = currentPlayer();
            if (p.isHuman) {
              state.thinking = false;
              renderAll();
              return;
            }
            state.thinking = true;
            renderAll();
            const delay = 1500 + Math.random() * 2500;
            aiTimer = setTimeout(() => {
              aiTimer = null;
              if (!state || state.over) return;
              const cur = currentPlayer();
              if (cur.isHuman) return;
              const move = aiChoose(state.difficulty, state.turn, state, cur.hand, state.lastPlay, cache);
              if (move) {
                doPlay(state.turn, move.cards, move.combo);
              } else if (state.lastPlay) {
                doPass(state.turn);
              } else {
                // 理论不会发生（任意单张都能出），兜底出一张
                const c = cur.hand[cur.hand.length - 1];
                doPlay(state.turn, [c], classify([c]));
              }
            }, delay);
          }

          function doPlay(pidx, cards, combo) {
            if (!state || state.over) return;
            const p = state.players[pidx];
            p.hand = removeCards(p.hand, cards);
            if (pidx === 0) state.selected.clear();
            state.lastPlay = {
              player: pidx,
              cards: sortCards(cards),
              combo,
            };
            state.passes = 0;
            state.passedFlags.clear();
            state.thinking = false;
            state.banner = `${p.name} 出了${TYPE_NAMES[combo.type]}`;

            if (p.hand.length === 0) {
              state.over = true;
              state.winner = pidx;
              state.turn = pidx;
              renderAll();
              return;
            }
            state.turn = nextPlayer(pidx);
            renderAll();
            scheduleTurn();
          }

          function doPass(pidx) {
            if (!state || state.over || !state.lastPlay) return;
            const p = state.players[pidx];
            if (pidx === 0) state.selected.clear();
            state.passes++;
            state.passedFlags.add(pidx);
            state.thinking = false;
            state.banner = `${p.name} 不要`;
            if (state.passes >= state.players.length - 1) {
              const leader = state.lastPlay.player;
              state.turn = leader;
              state.lastPlay = null;
              state.passes = 0;
              state.passedFlags.clear();
              state.banner = `新一轮，${state.players[leader].name} 出牌`;
            } else {
              state.turn = nextPlayer(pidx);
            }
            renderAll();
            scheduleTurn();
          }

          function humanPlay() {
            if (!state || state.over || state.turn !== 0) return;
            const info = selectionInfo();
            if (!info.ok) return;
            doPlay(0, info.sel, info.combo);
          }

          function humanPass() {
            if (!state || state.over || state.turn !== 0 || !state.lastPlay) return;
            doPass(0);
          }

          function toggleCard(id) {
            if (!state || state.over || state.turn !== 0) return;
            if (state.selected.has(id)) state.selected.delete(id);
            else state.selected.add(id);
            const btn = el.querySelector(`.dp-hand .dp-card[data-cid="${id}"]`);
            if (btn) btn.classList.toggle('is-selected', state.selected.has(id));
            updateControls();
          }

          function onClick(e) {
            if (e.target.closest('#dpHomeBtn')) {
              if (typeof ctx.pop === 'function') ctx.pop();
              else if (ctx.nav && typeof ctx.nav.back === 'function') ctx.nav.back();
              return;
            }
            if (e.target.closest('#dpAgain')) {
              newGame();
              return;
            }
            if (e.target.closest('#dpPlay')) { humanPlay(); return; }
            if (e.target.closest('#dpPass')) { humanPass(); return; }
            const cardBtn = e.target.closest('.dp-hand .dp-card');
            if (cardBtn) {
              toggleCard(Number(cardBtn.dataset.cid));
            }
          }

          el.addEventListener('click', onClick);
          newGame();

          return () => {
            clearAiTimer();
            el.removeEventListener('click', onClick);
            offFit();
            resetBackGuard();
            state = null;
          };
        },
      },
    },
  });
})();
