/* Reddit Royale: спокійна версія. Дані з window.REPORT_DATA (data.js) або з /api/all. */
{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n, d = 0) => Number(n).toLocaleString('uk-UA', { minimumFractionDigits: d, maximumFractionDigits: d });
  const C = (k) => `var(--${k})`;
  const TYPE_KEY = { 'Спортивні ставки': 'sports', 'Відновлення': 'recovery', 'Відновлення / підтримка': 'recovery', 'Покер': 'poker', 'Загальний гемблінг': 'general', 'Казино / слоти': 'casino' };

  /* горизонтальні смуги: rows = [{label, values:[...], colors:[...]}] */
  function bars(el, rows, o = {}) {
    const max = o.max || Math.max(...rows.flatMap((r) => r.values));
    const unit = o.unit ?? '';
    const pre = o.approx ? '≈' : '';
    el.innerHTML = `<div class="rows">` + rows.map((r) => `<div class="row"><div class="lbl">${esc(r.label)}</div><div class="bars">` +
      r.values.map((v, i) => `<div class="bar"><div class="track"><div class="fill" style="width:${Math.max(0.6, 100 * v / max).toFixed(1)}%;background:${r.colors[i]}"></div></div><span class="val">${pre}${fmt(v, o.dec || 0)}${unit}</span></div>`).join('') +
      `</div></div>`).join('') + `</div>`;
  }

  /* svg з перемальовуванням за розміром */
  function svgFig(el, draw) {
    const paint = () => {
      const W = el.clientWidth, H = el.clientHeight;
      if (W > 0) el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${draw(W, H)}</svg>`;
    };
    const ro = new ResizeObserver(paint);
    ro.observe(el);
  }

  function start(d) {
    const six = d.six_months || {};

    /* ключові числа */
    const figs = [
      ['1,30×', 'стільки коментарів у спортивних ставках у неділю, порівняно з іншими днями'],
      ['20% і 8,4%', 'коментарів уночі (01:00–06:59 ET): відновлення і ставки'],
      ['80% і 51%', 'дописів отримують відповідь за добу: відновлення і ставки'],
      ['97,3%', 'авторів пишуть лише в одному типі спільнот']
    ];
    $('figures').innerHTML = figs.map(([b, s]) => `<div class="fg"><b>${b}</b><span>${s}</span></div>`).join('');

    /* питання й відповіді */
    const qa = [
      ['RQ1', 'Чи видно в розмовах про гемблінг тижневий ритм NFL, і лише там, де ставлять на спорт?', 'Так. У неділю у ставках у 1,30 раза більше коментарів, а в усіх інших спільнотах неділя тихіша (0,88).', 'r1', '1. Неділя'],
      ['RQ2', 'Чи пишуть люди у відновленні в інші години, ніж ті, хто ставить?', 'Так. Ставки мають вечірній пік о 21:00, відновлення пише рівніше: уночі 20% коментарів проти 8,4%.', 'r2', '2. Години'],
      ['RQ3', 'Хто отримує відповідь і які дописи в кожній спільноті?', 'Відновлення пише довгі історії, і відповідь отримують 80% дописів. Ставки пишуть короткі прогнози: відповідь швидша (12 хв), але лише для половини.', 'r3', '3. Відповіді'],
      ['RQ4', 'Чи мають спільноти спільних людей і чи рівномірно розподілена активність?', 'Майже ні. 97,3% авторів пишуть в одному типі спільнот, а 10% найактивніших авторів пишуть 72% записів.', 'r4', '4. Аудиторії'],
      ['RQ5', 'Наскільки поширене розкриття шкоди від гемблінгу і чи може просте правило його виміряти?', 'Шкоду описують ≈83% дописів відновлення і 3% у загальному гемблінгу. Правило за ключовими словами точне (82%), але знаходить лише половину.', 'r5', '5. Шкода'],
      ['RQ6', 'Чи тримаються ці відмінності пів року?', 'Так. Ставки ростуть із сезоном NFL, відновлення рівне, і всі вересневі висновки повторюються за напрямком.', 'r6', '6. Пів року']
    ];
    $('qaTable').innerHTML = `<thead><tr><th></th><th>Питання</th><th>Коротка відповідь</th><th>Розділ</th></tr></thead><tbody>` +
      qa.map(([n, q, a, id, t]) => `<tr><td data-l="">${n}</td><td data-l="Питання">${q}</td><td data-l="Відповідь">${a}</td><td data-l="Розділ"><a href="#${id}">${t}</a></td></tr>`).join('') + `</tbody>`;

    /* рівні даних */
    const tt = d.totals, sm = six;
    $('levelsTable').innerHTML = `<thead><tr><th>Рівень</th><th>Що це</th><th class="num">Дописи</th><th class="num">Коментарі</th><th class="num">Автори</th></tr></thead><tbody>
      <tr><td><b>A</b></td><td>Вересень 2024, 7 сабреддитів. На ньому всі тести.</td><td class="num">${fmt(tt.posts)}</td><td class="num">${fmt(tt.comments)}</td><td class="num">${fmt(tt.accounts)}</td></tr>
      <tr><td><b>B</b></td><td>Травень–жовтень 2024, ${fmt(sm.communities)} спільнот (звіт лаб 3). Загальна картина.</td><td class="num">${fmt(sm.posts)}</td><td class="num">${fmt(sm.comments)}</td><td class="num">${fmt(sm.authors)}</td></tr></tbody>`;

    $('typesList').innerHTML = d.communities.map((c) => `<li><i class="dot" style="background:${C(c.key)}"></i><span><b>${esc(c.type)}:</b> ${c.subreddits.map(esc).join(', ')}</span></li>`).join('');

    const methods = [
      ['1. Неділя', 'Відношення коментарів у неділю до інших днів; 95% ДІ блоковим бутстрепом', 'Випадкові «псевдонеділі», контроль без ставок, без топ-20 акаунтів'],
      ['2. Години', 'Частка коментарів за годиною ET і частка 01:00–06:59', 'Рівномірний еталон 25%, без топ-20 акаунтів'],
      ['3. Відповіді', 'Частка дописів із відповіддю за 24 год, медіана часу, довжина тексту', 'Кожен сабреддит окремо, відношення шансів'],
      ['4. Аудиторії', 'Частка авторів в одному типі, ліфт перетину, концентрація', 'Нуль-модель: 200 перемішувань міток'],
      ['5. Шкода', 'Правило за ключовими словами, перевірене на 300 мітках', 'Точність і повнота правила'],
      ['6. Пів року', 'Агрегати звіту лаб 3', 'Порівняння напрямку з вереснем']
    ];
    $('methodsTable').innerHTML = `<thead><tr><th>Розділ</th><th>Метод</th><th>Перевірка</th></tr></thead><tbody>` +
      methods.map((m) => `<tr><td><b>${m[0]}</b></td><td>${m[1]}</td><td>${m[2]}</td></tr>`).join('') + `</tbody>`;

    /* 1. неділя: точка + довірчий інтервал */
    const sun = d.sunday_ratio.filter((r) => r.key !== 'contrast');
    svgFig($('figSunday'), (W, H) => {
      const L = W < 520 ? 118 : 170, R = 64, T = 30, B = 34;
      const x0 = 0.5, x1 = 1.6, x = (v) => L + (v - x0) / (x1 - x0) * (W - L - R);
      const rh = (H - T - B) / sun.length;
      let s = '';
      for (let v = 0.6; v <= 1.61; v += 0.2) {
        s += `<line x1="${x(v)}" x2="${x(v)}" y1="${T - 6}" y2="${H - B}" stroke="var(--line)"/><text class="mut" x="${x(v)}" y="${H - 10}" text-anchor="middle">${fmt(v, 1)}</text>`;
      }
      s += `<line x1="${x(1)}" x2="${x(1)}" y1="${T - 14}" y2="${H - B}" stroke="var(--gold)" stroke-width="2" stroke-dasharray="5 4"/><text x="${x(1) + 6}" y="${T - 14}" class="mut">як інші дні</text>`;
      sun.forEach((r, i) => {
        const y = T + rh * i + rh / 2, col = C(r.key);
        const name = W < 520 ? r.label.replace('Контроль без ставок', 'Контроль').replace('Спортивні ставки', 'Ставки') : r.label;
        s += `<text x="${L - 12}" y="${y + 5}" text-anchor="end" font-weight="${r.key === 'sports' ? 700 : 400}">${esc(name)}</text>`;
        if (r.lo != null) s += `<line x1="${x(r.lo)}" x2="${x(r.hi)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
        s += `<circle cx="${x(r.value)}" cy="${y}" r="8" fill="${col}"/><text x="${x(r.hi ?? r.value) + 12}" y="${y + 5}" font-weight="700">${fmt(r.value, 2)}</text>`;
      });
      return s;
    });

    /* 1б. аномальні дні */
    const days = six.anomaly_days || [];
    const zmax = 4.2;
    $('figDays').innerHTML = `<div class="div">` + days.map((x) => {
      const w = (100 * Math.abs(x.z) / zmax).toFixed(1), su = x.wd === 'нд';
      const col = su ? C('felt') : C('control');
      const t = `${x.z > 0 ? '+' : '−'}${fmt(Math.abs(x.z), 1)}`;
      const left = x.z < 0 ? `<div class="b" style="width:${w}%;background:${col}"></div><span class="t" style="right:calc(${w}% + 6px)">${t}</span>` : '';
      const right = x.z > 0 ? `<div class="b" style="width:${w}%;background:${col}"></div><span class="t" style="left:calc(${w}% + 6px)">${t}</span>` : '';
      return `<div class="drow${su ? ' sun' : ''}"><div class="lbl">${esc(x.date)}, ${esc(x.wd)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</div><div class="half l">${left}</div><div class="half r">${right}</div></div>`;
    }).join('') + `</div><div class="legend" style="margin-top:12px"><span><i class="sw a"></i>Неділя</span><span><i class="sw" style="background:var(--control)"></i>Інший день</span><span>Ліворуч тихіше звичного, праворуч гучніше</span></div>`;

    /* 2. години: гантелі */
    const hr = six.hourly || [];
    svgFig($('figHours'), (W, H) => {
      const L = W < 520 ? 104 : 160, R = 58, T = 26, B = 32;
      const x = (v) => L + v / 8 * (W - L - R);
      const rh = (H - T - B) / hr.length;
      let s = '';
      for (let v = 0; v <= 8; v += 2) s += `<line x1="${x(v)}" x2="${x(v)}" y1="${T - 4}" y2="${H - B}" stroke="var(--line)"/><text class="mut" x="${x(v)}" y="${H - 8}" text-anchor="middle">${v}%</text>`;
      s += `<line x1="${x(100 / 24)}" x2="${x(100 / 24)}" y1="${T - 4}" y2="${H - B}" stroke="var(--gold)" stroke-width="2" stroke-dasharray="5 4"/>`;
      hr.forEach((h, i) => {
        const y = T + rh * i + rh / 2 + 6, col = C(h.key);
        const name = W < 520 ? h.label.replace('Спортивні ставки', 'Ставки').replace('Загальний гемблінг', 'Загальний').replace('Казино / слоти', 'Казино') : h.label;
        s += `<text x="${L - 12}" y="${y + 5}" text-anchor="end">${esc(name)}</text>`;
        s += `<line x1="${x(h.min_share)}" x2="${x(h.peak_share)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="5" opacity=".45"/>`;
        s += `<circle cx="${x(h.min_share)}" cy="${y}" r="7" fill="var(--bg)" stroke="${col}" stroke-width="3"/><circle cx="${x(h.peak_share)}" cy="${y}" r="8" fill="${col}"/>`;
        s += `<text class="mut" x="${x(h.min_share)}" y="${y - 13}" text-anchor="middle" font-size="12">${esc(h.min_hour)}</text><text x="${x(h.peak_share)}" y="${y - 13}" text-anchor="middle" font-size="12">${esc(h.peak_hour)}</text>`;
        s += `<text x="${W - 4}" y="${y + 5}" text-anchor="end" font-weight="700" fill="${col}">≈${fmt(h.swing, 1)}×</text>`;
      });
      return s;
    });
    bars($('figNight'), [...hr].sort((a, b) => b.night - a.night).map((h) => ({ label: h.label, values: [h.night], colors: [C(h.key)] })), { max: 25, unit: '%', approx: true });

    /* 3. відповіді */
    const r6 = six.replies, rr = d.replies;
    $('replyTable').innerHTML = `<thead><tr><th>Показник</th><th class="num">Відновлення</th><th class="num">Ставки</th></tr></thead><tbody>
      <tr><td>Дописів із текстом</td><td class="num">${r6.recovery.text_share}%</td><td class="num">${r6.sports.text_share}%</td></tr>
      <tr><td>Медіанна довжина тексту</td><td class="num">${r6.recovery.median_text_chars} симв.</td><td class="num">${r6.sports.median_text_chars} симв.</td></tr>
      <tr><td>Перша відповідь, медіана</td><td class="num">${r6.recovery.median_minutes} хв</td><td class="num">${r6.sports.median_minutes} хв</td></tr>
      <tr><td>Отримали відповідь за 24 год (вересень)</td><td class="num">${fmt(rr.recovery.answered_24h, 1)}%</td><td class="num">${fmt(rr.sports.answered_24h, 1)}%</td></tr></tbody>`;
    const rm = six.reply_median;
    bars($('figReply'), [['Спортивні ставки', rm.sports, 'sports'], ['Відновлення', rm.recovery, 'recovery'], ['Казино / слоти', rm.casino, 'casino']].map(([l, v, k]) => ({ label: l, values: [v], colors: [C(k)] })), { max: 80, unit: ' хв' });
    bars($('figLength'), [...six.posts_by_type].sort((a, b) => b.median_text - a.median_text).map((p) => ({ label: p.label, values: [p.median_text], colors: [C(p.key)] })), { max: 480 });

    /* 4. аудиторії */
    const ov = six.overlap, pi = ov.subs.indexOf('problemgambling');
    const subKey = { sportsbook: 'sports', sportsbetting: 'sports', poker: 'poker', GGPoker: 'poker', Poker_Theory: 'poker', gambling: 'general', GamblingRecovery: 'recovery', ChumbaCasino: 'casino', onlinegambling: 'casino' };
    const pg = ov.subs.map((s, j) => ({ s, v: ov.pct[pi][j] })).filter((o) => o.v != null && o.v > 0).sort((a, b) => b.v - a.v);
    bars($('figOverlap'), pg.map((o) => ({ label: 'r/' + o.s, values: [o.v], colors: [C(subKey[o.s] || 'control')] })), { max: 12, unit: '%' });

    const c6 = six.concentration;
    const parts = [['1% найактивніших (≈1 300 людей)', c6.top1, 'var(--felt)'], ['наступні 9%', c6.top10 - c6.top1, 'var(--gold)'], ['решта 90% авторів', 100 - c6.top10, 'var(--control)']];
    $('figConc').innerHTML = `<div class="stackbar">` + parts.map(([l, v, c]) => `<div style="width:${v}%;background:${c}">${v}%</div>`).join('') + `</div><div class="stackleg">` +
      parts.map(([l, v, c]) => `<span><i class="sw" style="background:${c}"></i>${l}: <b>${v}%</b> записів</span>`).join('') + `</div>`;

    $('heatTable').innerHTML = `<thead><tr><th></th>${ov.subs.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>` +
      ov.subs.map((s, i) => `<tr><th class="rowh">${esc(s)}</th>${ov.pct[i].map((v) => v == null ? '<td>·</td>' :
        `<td style="background:color-mix(in srgb,var(--felt) ${Math.round(8 + Math.sqrt(v / 63) * 80)}%,transparent);color:${v > 15 ? '#fff' : 'inherit'}">${v}%</td>`).join('')}</tr>`).join('') + `</tbody>`;

    /* 5. шкода */
    bars($('figWords'), six.words.map((w) => ({ label: w.w, values: [w.rec, w.sb], colors: [C('recovery'), C('sports')] })), { max: 14, unit: '%', dec: 1 });
    bars($('figTone'), six.tone.map((t) => ({ label: t.label, values: [t.neg], colors: [C(TYPE_KEY[t.label] || 'control')] })), { max: 40, unit: '%', dec: 1 });
    const h = d.harm;
    $('harmFigs').innerHTML = [
      [`≈${fmt(h.recovery.value, 1)}%`, 'Відновлення', `95% ДІ ${fmt(h.recovery.lo, 1)}–${fmt(h.recovery.hi, 1)}%`],
      [`${fmt(h.general.value, 1)}%`, 'Загальний гемблінг', `95% ДІ ${fmt(h.general.lo, 1)}–${fmt(h.general.hi, 1)}%`],
      [`${fmt(h.other.value, 2)}%`, 'Усі інші спільноти', '95% ДІ 0,0–2,5%']
    ].map(([b, t, s]) => `<div class="hf"><b>${b}</b><span><strong>${t}</strong></span><span>${s}</span></div>`).join('');
    const all = h.validation.find((v) => v.stratum === 'Усі дописи');
    bars($('figValid'), [
      { label: 'Точність: позначене правилом справді про шкоду', values: [100 * all.precision], colors: [C('felt')] },
      { label: 'Повнота: дописи зі шкодою, які правило знайшло', values: [100 * all.recall], colors: [C('gold')] }
    ], { max: 100, unit: '%' });

    /* 6. пів року */
    const types = six.types.filter((t) => t.key !== 'control');
    const P = six.posts, K = six.comments;
    bars($('figShare'), types.map((t) => ({ label: t.label.replace(' / підтримка', ''), values: [100 * t.posts / P, 100 * t.comments / K], colors: [C('felt'), C('gold')] })), { max: 65, unit: '%', dec: 1 });
    const ma = six.monthly_authors, mmax = Math.max(...ma.map((m) => m.new + m.returning));
    $('figMonths').innerHTML = `<div class="rows">` + ma.map((m) => {
      const tot = m.new + m.returning;
      return `<div class="mrow"><div class="lbl">${esc(m.month)}</div><div class="mbar" style="width:${(100 * tot / mmax).toFixed(1)}%"><div style="width:${(100 * m.new / tot).toFixed(1)}%;background:var(--felt)"></div><div style="flex:1;background:color-mix(in srgb,var(--felt) 35%,var(--track))"></div></div><span class="val">${Math.round(100 * m.new / tot)}% нові</span></div>`;
    }).join('') + `</div>`;
    $('seasonTable').innerHTML = `<thead><tr><th>Що</th><th>Як змінювалося</th></tr></thead><tbody>` +
      six.seasonality.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('') + `</tbody>`;
    $('replTable').innerHTML = `<thead><tr><th>Показник</th><th>Вересень, тести</th><th>Травень–жовтень</th><th>Збігається</th></tr></thead><tbody>` +
      six.replication.map((r) => `<tr><td data-l="Показник"><b>${esc(r[0])}</b></td><td data-l="Вересень">${esc(r[1])}</td><td data-l="Пів року">${esc(r[2])}</td><td data-l="Збігається">${esc(r[3])}</td></tr>`).join('') + `</tbody>`;

    /* висновки */
    const concl = [
      'Розмови про ставки йдуть за календарем NFL: недільний пік і осінній ріст. Відновлення живе без сезону.',
      'Ставки пишуть увечері, відновлення - рівніше протягом доби, зокрема вночі.',
      'На дописи відновлення відповідають майже завжди, хоч і повільніше; у ставках швидко, але лише половині.',
      'Аудиторії майже не перетинаються, а більшість записів пише невелике ядро авторів.',
      'Шкоду від гемблінгу видно майже лише там, де людина вже шукає допомоги.'
    ];
    $('conclList').innerHTML = concl.map((c) => `<li>${c}</li>`).join('');
    $('conclList').insertAdjacentHTML('afterend', `<p><b>Практично:</b> людей, яким потрібна підтримка, варто шукати не у спільнотах ставок і не лише ввечері.</p>`);
    $('futureList').innerHTML = (d.future || []).map((f) => `<li><b>${esc(f.title)}.</b> ${esc(f.text)}</li>`).join('');
    if (d.meta?.repo) $('repoLink').href = d.meta.repo;
    if (d.meta?.dataset) $('dataLink').href = d.meta.dataset;
  }

  if (window.REPORT_DATA) start(window.REPORT_DATA);
  else fetch('/api/all').then((r) => r.json()).then(start).catch(() => {
    document.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="band">Не вдалося завантажити дані. Запустіть python build_static.py.</p>');
  });
}
