/* Reddit Royale - фронтенд. Дані: GET /api/all, або window.REPORT_DATA (статична версія). */
(() => {
  'use strict';

  const COLORS = {
    sports: 'var(--c-sports)', recovery: 'var(--c-recovery)', poker: 'var(--c-poker)',
    general: 'var(--c-general)', casino: 'var(--c-casino)', control: 'var(--c-control)',
    contrast: 'var(--gold)'
  };
  const fmt = (n, d = 0) => Number(n).toLocaleString('uk-UA', { minimumFractionDigits: d, maximumFractionDigits: d });
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, html = '') => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v);
    }
    if (html) e.innerHTML = html;
    return e;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let DATA = null;
  let API = true;

  async function loadData() {
    try {
      const r = await fetch('/api/all', { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      API = false;
      if (window.REPORT_DATA) return window.REPORT_DATA;
      throw new Error('Немає даних: запустіть backend/app.py або додайте data.js');
    }
  }

  /* ---------------- hero ---------------- */
  function renderHero(d) {
    $('subtitle').textContent = d.meta.subtitle;
    $('team').textContent = `${d.meta.team} · ${d.meta.course}`;
    const t = d.totals;
    const six = d.six_months || {};
    const chips = [
      [fmt(six.records ?? t.records), 'записів, травень–жовтень 2024', '#c8102e'],
      [fmt(six.authors ?? t.accounts), 'авторів за 6 місяців', '#1f5fbf'],
      [fmt(t.records), 'повних записів за вересень - для тестів', '#6b2fa8'],
      [t.subreddits, 'сабреддитів у тестах', '#0d7a4f'],
      [`${fmt(t.missing_comments_share, 1)}%`, 'коментарів бракувало у старому файлі', '#111']
    ];
    const box = $('chips');
    chips.forEach(([v, l, c]) => box.append(el('div', { class: 'chip', style: `--chip:${c}` }, `<b>${v}</b><small>${l}</small>`)));
  }

  /* ---------------- slot machine ---------------- */
  const SYMBOLS = ['🏈', '🌙', '💬', '🧩', '🩹', '🍒', '7️⃣', '💎'];
  const REEL_H = 110;

  function initSlots(d) {
    const strips = [...document.querySelectorAll('#reels .strip')];
    strips.forEach((s, i) => { s.innerHTML = `<div>${SYMBOLS[i]}</div>`; });

    const spin = async () => {
      const btn = $('spinBtn');
      if (btn.disabled) return;
      btn.disabled = true;
      $('lever').classList.add('pulled');
      setTimeout(() => $('lever').classList.remove('pulled'), 400);

      let result;
      if (API) {
        try { result = await (await fetch('/api/spin')).json(); } catch { API = false; }
      }
      if (!result) {
        const ins = d.insights[Math.floor(Math.random() * d.insights.length)];
        result = { reels: [ins.symbol, ins.symbol, ins.symbol], insight: ins };
      }

      const runs = strips.map((s, i) => new Promise((done) => {
        const n = 18 + i * 6;
        const seq = Array.from({ length: n }, () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
        seq.push(result.reels[i]);
        s.style.transition = 'none';
        s.style.transform = 'translateY(0)';
        s.innerHTML = seq.map((x) => `<div>${x}</div>`).join('');
        void s.offsetHeight; // reflow
        const dur = 1.2 + i * 0.45;
        s.style.transition = `transform ${dur}s cubic-bezier(.15,.85,.25,1.04)`;
        s.style.transform = `translateY(-${(seq.length - 1) * REEL_H}px)`;
        setTimeout(() => {
          s.style.transition = 'none';
          s.innerHTML = `<div>${result.reels[i]}</div>`;
          s.style.transform = 'translateY(0)';
          done();
        }, dur * 1000 + 50);
      }));
      await Promise.all(runs);
      showWin(result.insight);
      btn.disabled = false;
    };
    $('spinBtn').addEventListener('click', spin);
    $('lever').addEventListener('click', spin);
  }

  function showWin(ins) {
    const p = $('winPanel');
    p.innerHTML = `
      <p class="eyebrow">Виграш · інсайт ${ins.id} з 5</p>
      <h3>${esc(ins.title)}</h3>
      <p class="big">${esc(ins.headline)}</p>
      <p>${esc(ins.text)}</p>
      <ul>${ins.evidence.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`;
    p.classList.remove('win-flash'); void p.offsetWidth; p.classList.add('win-flash');
  }

  /* ---------------- cards ---------------- */
  function renderCards(d) {
    const hand = $('hand');
    d.insights.forEach((ins) => {
      const red = /[♥♦]/.test(ins.card);
      const card = el('button', { class: 'card', 'aria-pressed': 'false', 'aria-label': `Інсайт ${ins.id}: ${ins.title}. Натисніть, щоб перевернути` });
      card.innerHTML = `
        <div class="face front">
          <span class="corner ${red ? 'red' : ''}">${ins.card}</span>
          <div class="sym">${ins.symbol}</div>
          <div class="num">${esc(ins.headline)}</div>
          <div class="ttl">${esc(ins.title)}</div>
        </div>
        <div class="face back"><div class="inner">
          <b>${esc(ins.title)}</b><p>${esc(ins.text)}</p>
          <ul>${ins.evidence.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
        </div></div>`;
      card.addEventListener('click', () => {
        const f = card.classList.toggle('flipped');
        card.setAttribute('aria-pressed', String(f));
      });
      hand.append(card);
    });
  }

  /* ---------------- sunday board (SVG) ---------------- */
  function renderSunday(d) {
    const rows = d.sunday_ratio;
    const W = 1000, rowH = 64, top = 30, left = 290, right = 170;
    const H = top + rows.length * rowH + 40;
    const x0 = 0.5, x1 = 1.75;
    const sx = (v) => left + (v - x0) / (x1 - x0) * (W - left - right);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Відношення коментарів у неділю до інших днів за типом спільноти">`;
    for (let v = 0.5; v <= 1.7501; v += 0.25) {
      svg += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${top - 10}" y2="${H - 30}" stroke="#1d2a1d" stroke-width="1"/>`;
      svg += `<text x="${sx(v)}" y="${H - 8}" text-anchor="middle" font-size="14" fill="#7f9a7f">${fmt(v, 2)}×</text>`;
    }
    svg += `<line x1="${sx(1)}" x2="${sx(1)}" y1="${top - 14}" y2="${H - 30}" stroke="#f0c65a" stroke-width="2" stroke-dasharray="6 5"/>`;
    svg += `<text x="${sx(1) + 6}" y="${top - 16}" font-size="13" fill="#f0c65a">1,0 = як інші дні</text>`;
    rows.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const c = COLORS[r.key] || '#fff';
      svg += `<text x="${left - 20}" y="${y + 5}" text-anchor="end" font-size="18">${esc(r.label)}</text>`;
      if (r.lo != null) {
        svg += `<line x1="${sx(r.lo)}" x2="${sx(r.hi)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
      }
      svg += `<circle cx="${sx(r.value)}" cy="${y}" r="11" fill="${c}" style="filter:drop-shadow(0 0 8px ${c})"/>`;
      const ci = r.lo != null ? `ДІ ${fmt(r.lo, 2)}–${fmt(r.hi, 2)}` : 'ДІ не наведено';
      svg += `<text class="led" x="${W - right + 24}" y="${y}" font-size="22" fill="${c}">${fmt(r.value, 2)}×</text>`;
      svg += `<text x="${W - right + 24}" y="${y + 20}" font-size="13" fill="#9fb59f">${ci}</text>`;
    });
    svg += '</svg>';
    $('sundayBoard').innerHTML = svg;
  }

  /* ---------------- chip stacks (night share) ---------------- */
  function renderNight(d) {
    const n = d.night_share;
    $('nightLead').textContent = `Частка коментарів, написаних ${n.window}. Одна фішка = 1 відсоткового пункту. Пунктир - ${n.uniform_baseline}%, якби коментарі розподілялися по годинах рівномірно.`;
    const box = $('stacks');
    const PX = 10; // px per percentage point (disc 12px − 2px overlap)
    n.values.forEach((v) => {
      const s = el('div', { class: 'stack', style: `--chip:${COLORS[v.key]}` });
      s.append(el('div', { class: 'lbl' }, esc(v.label)));
      const discs = Math.round(v.value);
      for (let i = 0; i < discs; i++) s.append(el('div', { class: 'disc', style: `animation-delay:${i * 40}ms` }));
      s.append(el('div', { class: 'val', style: `color:${COLORS[v.key]}` }, `${fmt(v.value, 1)}%`));
      box.append(s);
    });
    const base = el('div', { class: 'baseline', style: `bottom:${50 + n.uniform_baseline * PX}px` }, `<span>${n.uniform_baseline}% - рівномірно</span>`);
    box.append(base);

    const t = $('hourlyTable');
    t.innerHTML = `<tr><th>Тип спільноти</th><th>Коментарів</th><th>Найактивніша година ET</th><th>Найтихіша година ET</th><th>Пік / мінімум</th></tr>` +
      d.hourly.map((h) => `<tr><td><span class="dot" style="background:${COLORS[h.key]}"></span>${esc(h.label)}</td>
        <td class="num">${fmt(h.comments)}</td><td>${h.peak_hour} (${fmt(h.peak_share, 2)}%)</td>
        <td>${h.min_hour} (${fmt(h.min_share, 2)}%)</td><td class="num"><b>${fmt(h.swing, 1)}×</b></td></tr>`).join('');
  }

  /* ---------------- jackpots (replies) ---------------- */
  function renderReplies(d) {
    const r = d.replies;
    const items = [
      ['recovery', 'Відновлення', r.recovery],
      ['sports', 'Спортивні ставки', r.sports]
    ];
    const box = $('jackpots');
    items.forEach(([k, label, v]) => {
      const j = el('div', { class: 'jackpot', style: `--jc:${COLORS[k]}` });
      j.innerHTML = `<div class="counter" data-to="${v.answered_24h}">0%</div>
        <div class="who">${label}</div>
        <div class="sub">Медіана до першої відповіді: ${v.median_minutes} хв · текст є у ${fmt(v.text_share, 1)}% дописів · медіана ${v.median_text_chars} символів</div>
        <div class="meter"><i data-w="${v.answered_24h}"></i></div>`;
      box.append(j);
    });
    $('repliesNote').textContent = `Різниця ${fmt(r.difference_pp, 1)} в.п. (95% ДІ ${fmt(r.difference_lo, 1)}–${fmt(r.difference_hi, 1)}), відношення шансів ${fmt(r.odds_ratio, 2)} (${fmt(r.odds_ratio_lo, 2)}–${fmt(r.odds_ratio_hi, 2)}). Кожен спортивний сабреддит окремо теж нижче: r/sportsbook ${fmt(r.per_subreddit['r/sportsbook'], 1)}%, r/sportsbetting ${fmt(r.per_subreddit['r/sportsbetting'], 1)}%.`;
  }

  function countUp(node) {
    const to = parseFloat(node.dataset.to);
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = `${fmt(to * eased, 1)}%`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------- heatmap (overlap) ---------------- */
  function heatColor(v) {
    if (v == null) return '';
    if (v < 1) { // cold: dim teal to near-black
      const a = 0.25 + 0.6 * v;
      return `background:rgba(69,217,255,${a.toFixed(2)});color:#06121a`;
    }
    const a = Math.min(1, 0.45 + Math.log2(v) * 0.2);
    return `background:rgba(240,198,90,${a.toFixed(2)});color:#241a05`;
  }

  function renderOverlap(d) {
    const o = d.overlap;
    const n = o.types.length;
    const g = $('heat');
    g.style.gridTemplateColumns = `160px repeat(${n}, minmax(90px, 1fr))`;
    g.append(el('div', { class: 'hdr' }, 'Тип / також у'));
    o.types.forEach((t) => g.append(el('div', { class: 'hdr' }, esc(t))));
    for (let i = 0; i < n; i++) {
      g.append(el('div', { class: 'hdr row' }, esc(o.types[i])));
      for (let j = 0; j < n; j++) {
        const v = o.lift[i][j];
        if (v == null) { g.append(el('div', { class: 'cell diag', 'aria-label': 'той самий тип' })); continue; }
        g.append(el('div', { class: 'cell', style: heatColor(v), title: `${o.types[i]} і ${o.types[j]}` },
          `<b>${fmt(v, 2)}×</b><small>(${o.shared[i][j]})</small>`));
      }
    }
    const c = d.concentration;
    const chips = [
      [`${fmt(o.single_type_share, 1)}%`, 'акаунтів лише в одному залі', '#0d7a4f'],
      [`${fmt(o.null_model_share, 1)}%`, 'було б за випадковості', '#444'],
      [`${fmt(c.top10, 1)}%`, 'записів пишуть топ-10% акаунтів', '#c8102e'],
      [fmt(c.gini, 2), 'коефіцієнт Джині', '#6b2fa8']
    ];
    chips.forEach(([v, l, col]) => $('concChips').append(el('div', { class: 'chip', style: `--chip:${col}` }, `<b>${v}</b><small>${l}</small>`)));
  }

  /* ---------------- pay table ---------------- */
  function renderPayTable(d) {
    const t = $('commTable');
    t.innerHTML = `<tr><th>Зал</th><th>Сабреддити</th><th>Дописи</th><th>Коментарі</th><th>Коментарів на допис</th><th>Автори</th><th>Частка записів</th></tr>` +
      d.communities.map((c) => `<tr><td><span class="dot" style="background:${COLORS[c.key]}"></span>${esc(c.type)}</td>
        <td>${c.subreddits.join(', ')}</td><td class="num">${fmt(c.posts)}</td><td class="num">${fmt(c.comments)}</td>
        <td class="num">${fmt(c.comments_per_post, 2)}</td><td class="num">${fmt(c.authors)}</td>
        <td class="num">${c.share_of_records != null ? fmt(c.share_of_records, 1) + '%' : '-'}</td></tr>`).join('');

    const subs = d.subreddits.map((s) => ({
      ...s,
      share: s.removed_share != null ? s.removed_share : Math.round(1000 * (s.posts - s.not_removed) / s.posts) / 10
    })).sort((a, b) => b.share - a.share);
    const box = $('removedBars');
    subs.forEach((s) => {
      const b = el('div', { class: 'bar' });
      b.innerHTML = `<span>${s.name}</span><div class="track"><div class="fill" data-w="${s.share}"></div></div><span class="pct">${fmt(s.share, 1)}%</span>`;
      box.append(b);
    });
  }


  /* ---------------- six months (lab 3 aggregates) ---------------- */
  function renderSix(d) {
    const x = d.six_months;
    const sec = $('sixmonths');
    if (!x || !sec) { if (sec) sec.remove(); return; }
    $('sixLead').textContent = `${x.source}: ${fmt(x.communities)} спільнот, ${fmt(x.posts)} дописів і ${fmt(x.comments)} коментарів - разом ${fmt(x.records)} записів від ${fmt(x.authors)} авторів. ${x.gap_note}`;

    const tot = x.posts + x.comments;
    $('sixTypes').innerHTML = `<tr><th>Зал</th><th>Спільнот</th><th>Дописи</th><th>Коментарі</th><th>Коментарів на допис</th><th>Частка записів</th></tr>` +
      x.types.map((r) => `<tr><td><span class="dot" style="background:${COLORS[r.key]}"></span>${esc(r.label)}</td>
        <td class="num">${fmt(r.communities)}</td><td class="num">${fmt(r.posts)}</td><td class="num">${fmt(r.comments)}</td>
        <td class="num">${fmt(r.comments / r.posts, 1)}</td><td class="num">${fmt(100 * (r.posts + r.comments) / tot, 1)}%</td></tr>`).join('') +
      `<tr><td><b>Разом</b></td><td class="num"><b>${fmt(x.communities)}</b></td><td class="num"><b>${fmt(x.posts)}</b></td>
        <td class="num"><b>${fmt(x.comments)}</b></td><td class="num"><b>${fmt(x.comments / x.posts, 1)}</b></td><td class="num"><b>100%</b></td></tr>`;

    const w = x.weekday, wmax = Math.max(...w.values);
    const wb = $('sixWeekday');
    w.labels.forEach((l, i) => {
      const b = el('div', { class: 'bar' });
      b.innerHTML = `<span>${l}</span><div class="track"><div class="fill" data-w="${(100 * w.values[i] / wmax).toFixed(1)}"></div></div><span class="pct">${fmt(w.values[i], 1)}%</span>`;
      wb.append(b);
    });
    $('sixWeekdayNote').textContent = w.note;

    $('sixPosts').innerHTML = `<tr><th>Тип</th><th>Медіана тексту, символів</th><th>Дописів без тексту</th><th>Медіанна оцінка</th><th>Медіана коментарів</th></tr>` +
      x.posts_by_type.map((r) => `<tr><td><span class="dot" style="background:${COLORS[r.key]}"></span>${esc(r.label)}</td>
        <td class="num">${fmt(r.median_text)}</td><td class="num">${r.no_text}%</td><td class="num">${r.median_score}</td><td class="num">${r.median_comments}</td></tr>`).join('');

    x.seasonality.forEach(([who, what], i) => $('sixSeason').append(
      el('li', { 'data-n': String(i + 1).padStart(2, '0') }, `<b>${esc(who)}:</b> ${esc(what)}`)));

    $('sixRepl').innerHTML = `<tr><th>Показник</th><th>Вересень, тести (лаб 4)</th><th>Травень–жовтень (лаб 3)</th><th>Збігається?</th></tr>` +
      x.replication.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td><b>${esc(r[3])}</b></td></tr>`).join('');

    const c = x.concentration;
    [[fmt(x.authors), 'авторів за 6 місяців', '#1f5fbf'],
     [`${c.top10}%`, 'записів пишуть топ-10% авторів', '#c8102e'],
     [`${fmt(c.one_record, 1)}%`, 'авторів мають лише один запис', '#444'],
     [c.new_authors_share, 'авторів щомісяця нові', '#0d7a4f']]
      .forEach(([v, l, col]) => $('sixChips').append(el('div', { class: 'chip', style: `--chip:${col}` }, `<b>${v}</b><small>${l}</small>`)));
  }

  /* ---------------- harm (quiet section) ---------------- */
  function renderHarm(d) {
    const h = d.harm;
    const cards = [
      ['Відновлення', `≈${fmt(h.recovery.value, 1)}%`, `95% ДІ ${fmt(h.recovery.lo, 1)}–${fmt(h.recovery.hi, 1)}`],
      ['Загальний гемблінг', `${fmt(h.general.value, 1)}%`, `95% ДІ ${fmt(h.general.lo, 1)}–${fmt(h.general.hi, 1)}`],
      ['Усі інші спільноти', `${fmt(h.other.value, 2)}%`, 'оцінка без інтервалу']
    ];
    cards.forEach(([l, v, s]) => $('harmGrid').append(el('div', { class: 'harm-card' }, `<div class="hl">${l}</div><div class="hv">${v}</div><div class="hl">${s}</div>`)));
    $('valTable').innerHTML = `<tr><th>Страта</th><th>Розмічено</th><th>Позначено правилом</th><th>Точність</th><th>Повнота</th></tr>` +
      h.validation.map((v) => `<tr><td>${esc(v.stratum)}</td><td class="num">${v.labelled}</td><td class="num">${fmt(v.flagged)}</td>
        <td class="num">${v.precision.toFixed(2)}</td><td class="num">${v.recall.toFixed(2)}</td></tr>`).join('');
  }


  /* ---------------- future work ---------------- */
  function renderFuture(d) {
    const box = $('futureList');
    if (!box) return;
    if (!d.future || !d.future.length) { $('future').remove(); return; }
    d.future.forEach((f, i) => box.append(el('div', { class: 'bet' },
      `<div class="bet-chip">${String(i + 1).padStart(2, '0')}</div>
       <div class="bet-icon" aria-hidden="true">${f.icon}</div>
       <h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>`)));
  }

  /* ---------------- rules & footer ---------------- */
  function renderRules(d) {
    d.limitations.forEach((t, i) => $('rulesList').append(el('li', { 'data-n': String(i + 1).padStart(2, '0') }, esc(t))));
    $('footerMeta').textContent = `${d.meta.team} · Джерело: ${d.meta.source}${API ? '' : ' · статична версія'}`;
    $('repoLink').href = d.meta.repo;
    $('dataLink').href = d.meta.dataset;
  }

  /* ---------------- scroll effects ---------------- */
  function initReveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const t = en.target;
        t.classList.add('in');
        t.querySelectorAll('[data-to]').forEach(countUp);
        t.querySelectorAll('[data-w]').forEach((x) => { x.style.width = `${x.dataset.w}%`; });
        io.unobserve(t);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('main .section').forEach((s) => { s.classList.add('reveal'); io.observe(s); });
  }

  /* ---------------- boot ---------------- */
  loadData().then((d) => {
    DATA = d;
    renderHero(d);
    initSlots(d);
    renderCards(d);
    renderSunday(d);
    renderNight(d);
    renderReplies(d);
    renderOverlap(d);
    renderPayTable(d);
    renderSix(d);
    renderHarm(d);
    renderRules(d);
    renderFuture(d);
    initReveal();
  }).catch((err) => {
    document.querySelector('main').innerHTML = `<section class="section dark"><h2>Казино зачинене</h2><p class="lead">${esc(err.message)}</p></section>`;
  });
})();
