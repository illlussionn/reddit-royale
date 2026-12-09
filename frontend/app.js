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

    // аномальні дні за пів року
    const days = d.six_months.anomaly_days;
    const W2 = 1000, rh = 46, t2 = 20, mid = 500, sc = 100;
    const H2 = t2 + days.length * rh + 34;
    let g = `<svg viewBox="0 0 ${W2} ${H2}" role="img" aria-label="Дні з найбільшим відхиленням кількості коментарів">`;
    for (let v = -3; v <= 3; v++) {
      g += `<line x1="${mid + v * sc}" x2="${mid + v * sc}" y1="${t2 - 8}" y2="${H2 - 26}" stroke="${v === 0 ? '#f0c65a' : '#1d2a1d'}" stroke-width="${v === 0 ? 2 : 1}"/>`;
      g += `<text x="${mid + v * sc}" y="${H2 - 6}" text-anchor="middle" font-size="13" fill="#7f9a7f">${v > 0 ? '+' : ''}${v}</text>`;
    }
    days.forEach((x, i) => {
      const y = t2 + i * rh + rh / 2;
      const sun = x.wd === 'нд';
      const col = sun ? (x.z > 0 ? '#ff6b5a' : '#45d9ff') : '#5d6b5d';
      const x0 = x.z > 0 ? mid : mid + x.z * sc;
      g += `<text x="${150}" y="${y + 5}" text-anchor="end" font-size="16" fill="#f7f1e1" font-weight="${sun ? 700 : 400}">${x.date}, ${x.wd}</text>`;
      g += `<rect x="${x0}" y="${y - 12}" width="${Math.abs(x.z) * sc}" height="24" rx="5" fill="${col}"/>`;
      g += `<text x="${x.z > 0 ? mid + x.z * sc + 10 : mid + 12}" y="${y + 5}" text-anchor="start" font-size="14" fill="${sun ? '#f7f1e1' : '#9fb59f'}">${x.z > 0 ? '+' : ''}${fmt(x.z, 1)}${x.note ? ' · ' + esc(x.note) : ''}</text>`;
    });
    g += '</svg>';
    card('chartSundays', 'Літні неділі - найтихіші дні, неділі сезону NFL - найгучніші',
      'Дні травня–жовтня 2024 з найбільшим відхиленням кількості коментарів від 28-денної медіани (z-оцінка); неділі виділено кольором',
      'Джерело: звіт 3_9, рис. 29 (аномалії, 21–30 вересня виключено). Табло нижче - тест на повному вересні зі звіту 4_9.',
      [{ name: 'Неділя, тихіше звичного', color: '#45d9ff' }, { name: 'Неділя, гучніше звичного', color: '#ff6b5a' }, { name: 'Інший день', color: '#5d6b5d' }], g);
  }

  /* ---------------- chip stacks (night share) ---------------- */
  function renderNight(d) {
    const hs = d.six_months.hourly;
    $('nightLead').textContent = `Частка коментарів травня–жовтня 2024, написаних з 01:00 до 06:59 за східним часом США. Одна фішка = 1 відсотковий пункт. Пунктир - 25%, якби коментарі розподілялися по годинах рівномірно.`;
    const box = $('stacks');
    const PX = 10;
    [...hs].sort((a, b) => a.night - b.night).forEach((v) => {
      const s = el('div', { class: 'stack', style: `--chip:${COLORS[v.key]}` });
      s.append(el('div', { class: 'lbl' }, esc(v.label)));
      const discs = Math.round(v.night);
      for (let i = 0; i < discs; i++) s.append(el('div', { class: 'disc', style: `animation-delay:${i * 40}ms` }));
      s.append(el('div', { class: 'val', style: `color:${COLORS[v.key]}` }, `≈${fmt(v.night, 0)}%`));
      box.append(s);
    });
    box.append(el('div', { class: 'baseline', style: `bottom:${50 + 25 * PX}px` }, `<span>25% - рівномірно</span>`));

    const t = $('hourlyTable');
    t.innerHTML = `<tr><th>Тип спільноти</th><th>Коментарів</th><th>Найактивніша година ET</th><th>Найтихіша година ET</th><th>Пік / мінімум</th></tr>` +
      hs.map((h) => `<tr><td><span class="dot" style="background:${COLORS[h.key]}"></span>${esc(h.label)}</td>
        <td class="num">${fmt(h.comments)}</td><td>${h.peak_hour} (≈${fmt(h.peak_share, 1)}%)</td>
        <td>${h.min_hour} (≈${fmt(h.min_share, 1)}%)</td><td class="num"><b>≈${fmt(h.swing, 1)}×</b></td></tr>`).join('');
    const sep = d.hourly.map((h) => `${h.label.toLowerCase()} ${fmt(h.swing, 1)}×`).join(', ');
    $('nightNote').textContent = `Значення зчитано з рис. 9 звіту 3_9 (години UTC переведено у східний час США, мінус 4 години), тому вони приблизні. Перевірка на повному вересні (звіт 4_9, табл. 6) дає той самий порядок: ${sep}.`;
  }

  /* ---------------- jackpots (replies) ---------------- */
  function renderReplies(d) {
    const r6 = d.six_months.replies, r = d.replies;
    const items = [['recovery', 'Відновлення', r6.recovery], ['sports', 'Спортивні ставки', r6.sports]];
    const box = $('jackpots');
    items.forEach(([k, label, v]) => {
      const j = el('div', { class: 'jackpot', style: `--jc:${COLORS[k]}` });
      j.innerHTML = `<div class="counter" data-to="${v.text_share}">0%</div>
        <div class="who">${label}: дописів із текстом</div>
        <div class="sub">Медіана тексту ${v.median_text_chars} символів · перша відповідь у середньому (медіана) за ${v.median_minutes} хв · за 10 хв відповідають на ${v.within10}% дописів, що отримали відповідь</div>
        <div class="meter"><i data-w="${v.text_share}"></i></div>`;
      box.append(j);
    });
    $('repliesNote').textContent = `Травень–жовтень 2024, звіт 3_9, рис. 12 і 27. Частку дописів, які взагалі отримали відповідь за 24 години, звіт 4_9 рахує на повному вересні: ${fmt(r.recovery.answered_24h, 1)}% у відновленні проти ${fmt(r.sports.answered_24h, 1)}% у ставках (різниця ${fmt(r.difference_pp, 1)} в.п., 95% ДІ ${fmt(r.difference_lo, 1)}–${fmt(r.difference_hi, 1)}).`;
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
    const o = d.six_months.overlap;
    const n = o.subs.length;
    const g = $('heat');
    g.classList.add('pct');
    g.style.gridTemplateColumns = `150px repeat(${n}, minmax(64px, 1fr))`;
    g.append(el('div', { class: 'hdr' }, 'Автори з… / також у'));
    const nm = (t) => esc(t).replace(/(sports|problem|Chumba|online|Gambling|Poker_)(?=[A-Za-z])/g, '$1<wbr>');
    o.subs.forEach((t) => g.append(el('div', { class: 'hdr' }, nm(t))));
    for (let i = 0; i < n; i++) {
      g.append(el('div', { class: 'hdr row' }, `<span>${nm(o.subs[i])}</span><small>${fmt(o.authors[i])} авт.</small>`));
      for (let j = 0; j < n; j++) {
        const v = o.pct[i][j];
        if (v == null) { g.append(el('div', { class: 'cell diag', 'aria-label': 'той самий сабреддит' })); continue; }
        const a = Math.min(1, 0.08 + Math.sqrt(v / 63) * 0.92);
        const ink = a > 0.5 ? '#241a05' : '#f7f1e1';
        g.append(el('div', { class: 'cell', style: `background:rgba(240,198,90,${a.toFixed(2)});color:${ink}`, title: `${v}% авторів r/${o.subs[i]} писали і в r/${o.subs[j]}` },
          `<b>${v}%</b>`));
      }
    }
    const c6 = d.six_months.concentration, ov = d.overlap;
    const chips = [
      [fmt(d.six_months.authors), 'авторів за пів року', '#0d7a4f'],
      [`${fmt(c6.one_record, 1)}%`, 'авторів мають лише один запис', '#444'],
      [`${c6.top10}%`, 'записів пишуть топ-10% авторів', '#c8102e'],
      [`${fmt(ov.lift[0][1], 2)}×`, 'ліфт ставки й відновлення, перевірка на вересні', '#6b2fa8']
    ];
    chips.forEach(([v, l, col]) => $('concChips').append(el('div', { class: 'chip', style: `--chip:${col}` }, `<b>${v}</b><small>${l}</small>`)));
  }

  /* ---------------- pay table ---------------- */
  function renderPayTable(d) {
    const t = $('commTable');
    const sm = (d.six_months || {}).subreddits;
    if (sm) {
      const P6 = sm.reduce((a, x) => a + x.posts, 0), K6 = sm.reduce((a, x) => a + x.comments, 0);
      t.innerHTML = `<tr><th>Сабреддит</th><th>Зал</th><th>Дописи</th><th>Коментарі</th><th>Коментарів на допис</th><th>Автори</th><th>Частка записів</th></tr>` +
        sm.map((x) => `<tr><td><span class="dot" style="background:${COLORS[x.type]}"></span>${esc(x.name)}</td>
          <td>${esc((d.communities.find((c) => c.key === x.type) || {}).type || '')}</td>
          <td class="num">${fmt(x.posts)}</td><td class="num">${fmt(x.comments)}</td>
          <td class="num">${fmt(x.comments / x.posts, 1)}</td><td class="num">${x.authors != null ? fmt(x.authors) : 'н/д'}</td>
          <td class="num">${fmt(100 * (x.posts + x.comments) / (P6 + K6), 1)}%</td></tr>`).join('') +
        `<tr><td><b>Разом</b></td><td></td><td class="num"><b>${fmt(P6)}</b></td><td class="num"><b>${fmt(K6)}</b></td>
          <td class="num"><b>${fmt(K6 / P6, 1)}</b></td><td></td><td class="num"><b>100%</b></td></tr>`;
    } else {
      t.innerHTML = `<tr><th>Зал</th><th>Сабреддити</th><th>Дописи</th><th>Коментарі</th><th>Коментарів на допис</th><th>Автори</th><th>Частка записів</th></tr>` +
        d.communities.map((c) => `<tr><td><span class="dot" style="background:${COLORS[c.key]}"></span>${esc(c.type)}</td>
          <td>${c.subreddits.join(', ')}</td><td class="num">${fmt(c.posts)}</td><td class="num">${fmt(c.comments)}</td>
          <td class="num">${fmt(c.comments_per_post, 2)}</td><td class="num">${fmt(c.authors)}</td>
          <td class="num">${c.share_of_records != null ? fmt(c.share_of_records, 1) + '%' : '-'}</td></tr>`).join('');
    }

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


  /* ---------------- charts (SVG, з даних звітів) ---------------- */
  const INK = '#f7f1e1', MUTE = '#9aa6bd', GRID = 'rgba(255,255,255,.10)';

  function card(id, title, sub, src, legend, svg) {
    const box = $(id);
    if (!box) return;
    const leg = legend ? `<div class="chart-legend">${legend.map((l) => `<span><i style="background:${l.color}"></i>${esc(l.name)}</span>`).join('')}</div>` : '';
    box.innerHTML = `<p class="chart-title">${esc(title)}</p><p class="chart-sub">${esc(sub)}</p>${leg}${svg}<p class="chart-src">${esc(src)}</p>`;
  }

  /* горизонтальні групи смуг: rows [{label, values:[...]}], series [{name,color}] */
  function hbars(rows, series, { max, unit = '', dec = 1, labelW = 190, aria }) {
    const W = 1000, barH = 16, gap = 4, rowGap = 18;
    const grpH = series.length * (barH + gap) - gap;
    const H = rows.length * (grpH + rowGap) + 26;
    const x0 = labelW, x1 = W - 70;
    const sx = (v) => x0 + (v / max) * (x1 - x0);
    let g = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">`;
    for (let t = 0; t <= 4; t++) {
      const v = (max / 4) * t, x = sx(v);
      g += `<line x1="${x}" x2="${x}" y1="0" y2="${H - 22}" stroke="${GRID}"/>`;
      g += `<text x="${x}" y="${H - 6}" fill="${MUTE}" font-size="12" text-anchor="middle">${fmt(v, v % 1 ? 1 : 0)}${unit}</text>`;
    }
    rows.forEach((r, i) => {
      const y = i * (grpH + rowGap);
      g += `<text x="${x0 - 12}" y="${y + grpH / 2 + 5}" fill="${INK}" font-size="15" text-anchor="end">${esc(r.label)}</text>`;
      r.values.forEach((v, k) => {
        if (v == null) return;
        const yy = y + k * (barH + gap);
        g += `<rect x="${x0}" y="${yy}" width="${Math.max(1.5, sx(v) - x0)}" height="${barH}" rx="3" fill="${series[k].color}"/>`;
        g += `<text x="${sx(v) + 6}" y="${yy + barH - 3}" fill="${INK}" font-size="13">${fmt(v, dec)}${unit}</text>`;
      });
    });
    return g + '</svg>';
  }

  /* 100% смуги: rows [{label, parts:[...]}], series [{name,color,ink}] */
  function stack100(rows, series, aria) {
    const W = 1000, barH = 44, rowGap = 26, x0 = 190, x1 = W - 20;
    const H = rows.length * (barH + rowGap);
    let g = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">`;
    rows.forEach((r, i) => {
      const y = i * (barH + rowGap) + 4;
      g += `<text x="${x0 - 12}" y="${y + barH / 2 + 5}" fill="${INK}" font-size="15" text-anchor="end">${esc(r.label)}</text>`;
      let x = x0;
      r.parts.forEach((v, k) => {
        const w = (v / 100) * (x1 - x0);
        g += `<rect x="${x}" y="${y}" width="${w}" height="${barH}" fill="${series[k].color}" stroke="#0b0f1a" stroke-width="2"/>`;
        if (w > 60) g += `<text x="${x + w / 2}" y="${y + barH / 2 + 6}" fill="${series[k].ink || '#111'}" font-size="16" font-weight="700" text-anchor="middle">${fmt(v, 1)}%</text>`;
        x += w;
      });
    });
    return g + '</svg>';
  }

  /* гантелі: rows [{label,min,max,minLab,maxLab,color,note}] */
  function dumbbell(rows, { max, ref, refLabel, aria }) {
    const W = 1000, rowH = 58, x0 = 190, x1 = W - 120, top = 26;
    const H = top + rows.length * rowH + 24;
    const sx = (v) => x0 + (v / max) * (x1 - x0);
    let g = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">`;
    for (let v = 0; v <= max + 1e-9; v += 1) {
      g += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${top - 6}" y2="${H - 22}" stroke="${GRID}"/>`;
      g += `<text x="${sx(v)}" y="${H - 6}" fill="${MUTE}" font-size="12" text-anchor="middle">${v}%</text>`;
    }
    if (ref != null) {
      g += `<line x1="${sx(ref)}" x2="${sx(ref)}" y1="${top - 14}" y2="${H - 22}" stroke="#f0c65a" stroke-dasharray="5 5" stroke-width="1.5"/>`;
      g += `<text x="${sx(ref) + 6}" y="${top - 12}" fill="#f0c65a" font-size="12">${esc(refLabel)}</text>`;
    }
    rows.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      g += `<text x="${x0 - 12}" y="${y + 5}" fill="${INK}" font-size="15" text-anchor="end">${esc(r.label)}</text>`;
      g += `<line x1="${sx(r.min)}" x2="${sx(r.max)}" y1="${y}" y2="${y}" stroke="${r.color}" stroke-width="6" stroke-linecap="round" opacity=".55"/>`;
      g += `<circle cx="${sx(r.min)}" cy="${y}" r="8" fill="#0b0f1a" stroke="${r.color}" stroke-width="3"/>`;
      g += `<circle cx="${sx(r.max)}" cy="${y}" r="9" fill="${r.color}"/>`;
      g += `<text x="${sx(r.min)}" y="${y - 14}" fill="${MUTE}" font-size="12" text-anchor="middle">${esc(r.minLab)}</text>`;
      g += `<text x="${sx(r.max)}" y="${y - 14}" fill="${INK}" font-size="12" text-anchor="middle">${esc(r.maxLab)}</text>`;
      g += `<text x="${x1 + 20}" y="${y + 6}" fill="${r.color}" font-size="18" font-weight="700">${esc(r.note)}</text>`;
    });
    return g + '</svg>';
  }

  function renderCharts(d) {
    const C = { posts: '#45d9ff', comments: '#f0c65a', sept: '#ff6b5a', six: '#b88cff' };
    const six = d.six_months || {};

    // 1. Дописи vs коментарі за сабреддитами (травень–жовтень)
    const sm6 = six.subreddits || [];
    const P6 = sm6.reduce((a, x) => a + x.posts, 0), K6 = sm6.reduce((a, x) => a + x.comments, 0);
    card('chartPosts', 'r/sportsbetting пише дописи, r/sportsbook сперечається',
      `Частка ${fmt(P6)} дописів і ${fmt(K6)} коментарів травня–жовтня 2024 у семи сабреддитах`,
      'Джерело: звіт 3_9, рис. 5–6 (точні назви сабреддитів). Коментарів за 22–30 вересня у файлі немає.',
      [{ name: 'Частка дописів', color: C.posts }, { name: 'Частка коментарів', color: C.comments }],
      hbars(sm6.map((x) => ({ label: x.name, values: [100 * x.posts / P6, 100 * x.comments / K6] })),
        [{ color: C.posts }, { color: C.comments }], { max: 80, unit: '%', dec: 1, aria: 'Частки дописів і коментарів за сабреддитами' }));

    // 2. Ритм доби: найтихіша і найактивніша година
    const hr = d.six_months.hourly.map((h) => ({ label: h.label, min: h.min_share, max: h.peak_share,
      minLab: h.min_hour, maxLab: h.peak_hour, color: COLORS[h.key], note: `≈${fmt(h.swing, 1)}×` }));
    card('chartClock', 'Ставки живуть увечері, відновлення пише цілодобово',
      'Частка коментарів травня–жовтня 2024 у найтихішу (порожнє коло) і найактивнішу (заповнене) годину доби, східний час США; праворуч - у скільки разів пік більший за мінімум',
      'Джерело: звіт 3_9, рис. 9 (значення зчитано з графіка, години UTC переведено в ET). Пунктир - 4,17%, якби коментарі йшли рівномірно.',
      null, dumbbell(hr, { max: 8, ref: 100 / 24, refLabel: 'рівномірно', aria: 'Розмах добової активності за типами спільнот' }));

    // 3. Час до першої відповіді
    const r = d.replies, rm = six.reply_median || {};
    const rep = [
      { label: 'Спортивні ставки', values: [rm.sports] },
      { label: 'Відновлення', values: [rm.recovery] },
      { label: 'Казино / слоти', values: [rm.casino] }];
    card('chartReply', 'У ставках відповідають за 12 хвилин, у казино - за понад годину',
      'Медіанний час до першої відповіді іншого акаунта, травень–жовтень 2024, хвилини',
      `Джерело: звіт 3_9 і звіт 4_9, табл. 10. Перевірка на повному вересні дає той самий порядок: ${r.sports.median_minutes} хв у ставках, ${r.recovery.median_minutes} хв у відновленні.`,
      null, hbars(rep, [{ color: C.six }], { max: 80, unit: ' хв', dec: 0, aria: 'Медіанний час до першої відповіді' }));

    // 4. Концентрація: хто пише записи
    const c6 = six.concentration || {};
    const conc = [{ label: 'Травень–жовтень', parts: [c6.top1, c6.top10 - c6.top1, 100 - c6.top10] }];
    card('chartConc', '10% найактивніших авторів пишуть 72% усіх записів',
      'Частка всіх записів, яку пишуть найактивніші автори',
      `Джерело: звіт 3_9 (${fmt(six.authors)} авторів, травень–жовтень). ${fmt(c6.one_record, 1)}% авторів мають лише один запис.`,
      [{ name: 'Топ-1% авторів', color: '#ff4d6a' }, { name: 'Наступні 9%', color: '#f0c65a' }, { name: 'Решта 90%', color: '#3a4560' }],
      stack100(conc, [{ color: '#ff4d6a', ink: '#fff' }, { color: '#f0c65a' }, { color: '#3a4560', ink: '#f7f1e1' }], 'Концентрація записів серед авторів'));

    // 5. Шість місяців: дописи vs коментарі за типами
    if (six.types) {
      const t6 = six.types.filter((t) => t.posts > 5000).map((t) => ({ label: t.label, values: [100 * t.posts / six.posts, 100 * t.comments / six.comments] }));
      card('chartSix', 'За пів року спортивні ставки - майже половина дописів і 60% коментарів',
        `Частка ${fmt(six.posts)} дописів і ${fmt(six.comments)} коментарів травня–жовтня 2024 за типами спільнот`,
        'Джерело: звіт 3_9, рис. 4 (після прибирання 23 сторонніх спільнот). Коментарі за 22–30 вересня відсутні.',
        [{ name: 'Частка дописів', color: C.posts }, { name: 'Частка коментарів', color: C.comments }],
        hbars(t6, [{ color: C.posts }, { color: C.comments }], { max: 80, unit: '%', labelW: 230, aria: 'Частки дописів і коментарів за типами, шість місяців' }));
    }

    // 7. Нові й ті, що повертаються, за місяцями
    if (six.monthly_authors) {
      card('chartMonths', 'Щомісяця майже половина авторів - нові',
        'Автори за місяцем: уперше помічені в даних і ті, що вже писали раніше',
        'Джерело: звіт 3_9, рис. 15. У травні всі автори «нові» за побудовою: вікно починається 1 травня.',
        [{ name: 'Нові', color: '#45d9ff' }, { name: 'Повернулися', color: '#f0c65a' }],
        hbars(six.monthly_authors.map((m) => ({ label: m.month, values: [m.new, m.returning || null] })),
          [{ color: '#45d9ff' }, { color: '#f0c65a' }], { max: 40000, dec: 0, labelW: 150, aria: 'Нові та повторні автори за місяцями' }));
    }

    // 8. Слова шкоди і тон за пів року
    if (six.words) {
      card('chartWords', 'Про борги пише кожен восьмий допис відновлення, у ставках - майже ніхто',
        'Частка дописів травня–жовтня 2024, у яких трапляється слово, %',
        'Джерело: звіт 3_9, рис. 23 (значення зчитано з графіка). Прості підрахунки слів, без перевірки змісту.',
        [{ name: 'Відновлення', color: '#9fd3c7' }, { name: 'Спортивні ставки', color: '#e8907f' }],
        hbars(six.words.map((x) => ({ label: x.w, values: [x.rec, x.sb] })),
          [{ color: '#9fd3c7' }, { color: '#e8907f' }], { max: 14, unit: '%', dec: 1, labelW: 250, aria: 'Слова про шкоду у відновленні і ставках' }));
      card('chartTone', 'Дописи відновлення найсумніші: кожен третій негативний',
        'Частка дописів травня–жовтня 2024 з негативним тоном (модель VADER), %',
        'Джерело: звіт 3_9, рис. 19. VADER - загальна словникова модель, сленг ставок вона може читати неточно.',
        null,
        hbars(six.tone.map((x) => ({ label: x.label, values: [x.neg] })),
          [{ color: '#c3a6e0' }], { max: 50, unit: '%', dec: 1, labelW: 230, aria: 'Частка негативних дописів за типами' }));
    }

    // 6. Валідація правила (спрощено)
    const all = d.harm.validation.find((x) => x.stratum === 'Усі дописи');
    card('chartVal', 'Правило рідко помиляється, але пропускає половину',
      'Порівняння правила за ключовими словами з мітками на 300 дописах вересня 2024, %',
      'Джерело: звіт 4_9, табл. 8. Тому справжня частка дописів зі шкодою, найімовірніше, вища, ніж показує саме правило.',
      null,
      hbars([
        { label: 'Позначене правилом справді про шкоду', values: [100 * all.precision] },
        { label: 'Дописи зі шкодою, які правило знайшло', values: [100 * all.recall] }],
        [{ color: '#9fd3c7' }], { max: 100, unit: '%', dec: 0, labelW: 330, aria: 'Наскільки влучне і повне правило' }));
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
    renderCharts(d);
    initReveal();
  }).catch((err) => {
    document.querySelector('main').innerHTML = `<section class="section dark"><h2>Казино зачинене</h2><p class="lead">${esc(err.message)}</p></section>`;
  });
})();
