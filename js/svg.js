// Bilder som visar tänkandet: tioram, buntar, tallinje, rutnät, våg, pizza, klocka, linjal, diagram.
(function () {
  const C = {
    ink: '#2b2d42', fill: '#ff8a5b', fill2: '#4ea8de', empty: '#ffffff', soft: '#e9ecf5',
    green: '#2a9d8f', grey: '#c9cfd6', yellow: '#ffd166', purple: '#2d6a4f'
  };

  function wrap(w, h, body, cls) {
    return `<svg class="vis ${cls || ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
  }

  // Tioram: 2 rader x 5. filled = antal fyllda, extra = antal i annan färg efter dessa.
  function tenFrame(filled, extra = 0, x0 = 0, col2) {
    let s = '';
    for (let i = 0; i < 10; i++) {
      const r = Math.floor(i / 5), c = i % 5;
      const x = x0 + 10 + c * 44, y = 10 + r * 44;
      s += `<rect x="${x}" y="${y}" width="40" height="40" rx="6" fill="${C.empty}" stroke="${C.ink}" stroke-width="2"/>`;
      if (i < filled) s += `<circle cx="${x + 20}" cy="${y + 20}" r="14" fill="${C.fill}"/>`;
      else if (i < filled + extra) s += `<circle cx="${x + 20}" cy="${y + 20}" r="14" fill="${col2 || C.fill2}"/>`;
    }
    return s;
  }
  function tenFrames(a, b = 0, col2) {
    // Visar a (orange) och b (blå). Fyller första ramen till 10 först.
    const first = Math.min(a, 10), firstExtra = Math.min(b, 10 - first);
    const rest = b - firstExtra;
    if (a + b <= 10) return wrap(240, 100, tenFrame(first, firstExtra, 0, col2));
    return wrap(490, 100, tenFrame(first, firstExtra, 0, col2) + tenFrame(0, rest, 245, col2));
  }

  // Buntar om tio + lösa pinnar (+ hundratalsplattor)
  // anim: delarna dyker upp en i taget och räknas: 100, 200 … 10, 20 … 1, 2
  function bundles(hundreds, tens, ones, anim) {
    let s = '', x = 10, k = 0, total = 0;
    const open = (cx) => { const d = (.3 + k++ * .55).toFixed(2); return anim ? `<g class="pop" style="animation-delay:${d}s">` : '<g>'; };
    const lab = (cx) => anim ? `<text x="${cx}" y="104" text-anchor="middle" font-size="15" font-weight="bold" fill="${C.ink}">${total}</text>` : '';
    for (let h = 0; h < hundreds; h++) {
      total += 100; s += open();
      s += `<rect x="${x}" y="10" width="70" height="70" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2"/>`;
      for (let i = 1; i < 10; i++) s += `<line x1="${x + i * 7}" y1="10" x2="${x + i * 7}" y2="80" stroke="${C.ink}" stroke-width=".6"/>`;
      s += lab(x + 35) + '</g>'; x += 82;
    }
    for (let t = 0; t < tens; t++) {
      total += 10; s += open();
      for (let i = 0; i < 5; i++) s += `<rect x="${x + i * 5}" y="10" width="4" height="70" fill="${C.fill}"/>`;
      s += `<rect x="${x - 2}" y="40" width="28" height="8" fill="${C.fill2}"/>` + lab(x + 12) + '</g>';
      x += 34;
    }
    x += 8;
    for (let o = 0; o < ones; o++) { total += 1; s += open() + `<rect x="${x}" y="10" width="5" height="70" fill="${C.fill}"/>` + (anim && o === ones - 1 ? `<text x="${x + 2}" y="104" text-anchor="middle" font-size="15" font-weight="bold" fill="${C.ink}">${total}</text>` : '') + '</g>'; x += 14; }
    return wrap(Math.max(x + 10, 120), anim ? 112 : 90, s);
  }

  // Tallinje. opts: {min,max,step,label:[tal som ska skrivas], arrow:tal, hops:[[från,till,text]]}
  function numberLine(o) {
    const W = 560, pad = 30, y = 70;
    const X = v => pad + (v - o.min) / (o.max - o.min) * (W - 2 * pad);
    let s = `<line x1="${pad - 10}" y1="${y}" x2="${W - pad + 10}" y2="${y}" stroke="${C.ink}" stroke-width="3"/>`;
    const step = o.step || 1;
    for (let v = o.min; v <= o.max + 1e-9; v += step) {
      const big = o.bigStep ? (v - o.min) % o.bigStep === 0 : true;
      s += `<line x1="${X(v)}" y1="${y - (big ? 10 : 6)}" x2="${X(v)}" y2="${y + (big ? 10 : 6)}" stroke="${C.ink}" stroke-width="2"/>`;
      if ((o.labels === 'all' && big) || (Array.isArray(o.labels) && o.labels.includes(v)))
        s += `<text x="${X(v)}" y="${y + 32}" text-anchor="middle" font-size="22" font-weight="bold" fill="${C.ink}">${v}</text>`;
    }
    const hops = o.hops || [], dt = Math.min(.9, 6 / Math.max(1, hops.length));
    let rider = '', sum = [], H = 110;
    hops.forEach(([a, b, t, c], i) => {
      const xa = X(a), xb = X(b), mid = (xa + xb) / 2, hgt = 20 + Math.min(28, Math.abs(xb - xa) / 4);
      const col = c || (i % 2 ? C.fill2 : C.fill), d0 = (.3 + i * dt).toFixed(2), d1 = (.3 + i * dt + dt * .7).toFixed(2);
      s += `<path class="draw" pathLength="1" style="animation-delay:${d0}s" d="M${xa},${y - 4} Q${mid},${y - hgt * 2} ${xb},${y - 4}" fill="none" stroke="${col}" stroke-width="4"/>`;
      s += `<circle class="pop" style="animation-delay:${d1}s" cx="${xb}" cy="${y - 4}" r="5" fill="${col}"/>`;
      s += `<text class="pop" style="animation-delay:${d1}s" x="${mid}" y="${y - hgt - 6}" text-anchor="middle" font-size="20" font-weight="bold" fill="${col}">${t}</text>`;
      s += `<text class="pop" style="animation-delay:${d1}s" x="${xb}" y="${y + 32}" text-anchor="middle" font-size="20" fill="${C.ink}">${b}</text>`;
      if (i === 0) s += `<text x="${xa}" y="${y + 32}" text-anchor="middle" font-size="20" fill="${C.ink}">${a}</text>`;
      // Pandan skuttar med i varje hopp (SMIL, så den följer bågen)
      if (o.rider !== false) {
        if (i === 0) rider += `<animateMotion begin="0s" dur="0.01s" fill="freeze" path="M${xa},${y - 20} L${xa},${y - 20}"/>`;
        rider += `<animateMotion begin="${d0}s" dur="${(dt * .7).toFixed(2)}s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .6 1" path="M${xa},${y - 20} Q${mid},${y - hgt * 2 - 18} ${xb},${y - 20}"/>`;
      }
      if (o.sum) sum.push([String(t).replace('+', ''), col, d1]);
    });
    if (o.rider !== false && hops.length) s += `<g>${miniPanda(0, 0, 13)}${rider}</g>`;
    if (Array.isArray(o.sum) && sum.length) { const f = sum[0][2], l = sum[sum.length - 1][2]; sum = o.sum.map(([v, c], i) => [String(v), c, i ? l : f]); }
    if (sum.length) {
      // Hoppen samlas till en summa under linjen: 8 + 10 + 10 + 10 = 38
      H = 150; const total = hops.reduce((n, [a, b]) => n + Math.abs(b - a), 0);
      const parts = []; sum.forEach(([v, col, d], i) => { if (i) parts.push(['+', C.ink, d]); parts.push([v, col, d]); });
      parts.push(['=', C.ink, (+sum[sum.length - 1][2] + .5).toFixed(2)], [String(total), C.green, (+sum[sum.length - 1][2] + .6).toFixed(2)]);
      const w = parts.map(([v]) => v.length * 12 + 14), tw = w.reduce((n, x) => n + x, 0);
      let x = W / 2 - tw / 2;
      parts.forEach(([v, col, d], i) => { s += `<text class="pop" style="animation-delay:${d}s" x="${x + w[i] / 2}" y="${y + 70}" text-anchor="middle" font-size="22" font-weight="bold" fill="${col}">${v}</text>`; x += w[i]; });
      s += `<rect class="pop" style="animation-delay:${parts[parts.length - 1][2]}s" x="${x - w[w.length - 1] - 2}" y="${y + 48}" width="${w[w.length - 1] + 4}" height="30" rx="8" fill="none" stroke="${C.green}" stroke-width="3"/>`;
    }
    if (o.arrow !== undefined) {
      const xa = X(o.arrow);
      s += `<path d="M${xa},${y - 14} l-10,-22 h20 z" fill="${C.purple}"/>`;
    }
    return wrap(W, H, s, 'wide');
  }

  // Rutnät rows x cols
  function grid(rows, cols, color, anim) {
    let s = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++)
        s += `<circle ${anim ? `class="pop" style="animation-delay:${(.3 + r * .9 + c * .08).toFixed(2)}s"` : ''} cx="${25 + c * 36}" cy="${25 + r * 36}" r="13" fill="${color || (r % 2 ? C.fill2 : C.fill)}"/>`;
      if (anim) s += `<text class="pop" style="animation-delay:${(.3 + r * .9 + cols * .08).toFixed(2)}s" x="${cols * 36 + 20}" y="${32 + r * 36}" font-size="20" font-weight="bold" fill="${C.ink}">${r === 0 ? '' : '→ '}${(r + 1) * cols}</text>`;
    }
    return wrap(cols * 36 + (anim ? 90 : 14), rows * 36 + 14, s);
  }

  // ---------- Animationer som visar hur man gör ----------
  // Tioram där de nya prickarna dyker upp en i taget med siffror. start = första talet att skriva.
  function fillAnim(a, b, start = 1, col2) {
    let s = '';
    const frames = a + b > 10 ? 2 : 1;
    for (let f = 0; f < frames; f++) for (let i = 0; i < 10; i++) {
      const k = f * 10 + i, r = Math.floor(i / 5), c = i % 5, x = f * 245 + 10 + c * 44, y = 10 + r * 44;
      s += `<rect x="${x}" y="${y}" width="40" height="40" rx="6" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`;
      if (k < a) s += `<circle cx="${x + 20}" cy="${y + 20}" r="14" fill="${C.fill}"/>`;
      else if (k < a + b) {
        const d = (.4 + (k - a) * .55).toFixed(2);
        s += `<g class="pop" style="animation-delay:${d}s"><circle cx="${x + 20}" cy="${y + 20}" r="15" fill="${col2 || C.fill2}"/><text x="${x + 20}" y="${y + 26}" text-anchor="middle" font-size="16" font-weight="bold" fill="#fff">${start + k - a}</text></g>`;
      }
    }
    return wrap(frames === 2 ? 490 : 240, 100, s);
  }

  // Klocka där visarna snurrar fram till rätt tid
  function clockAnim(h, m) {
    const base = clock(h, m);
    const ht = ((h % 12) + m / 60) * 30, mt = m * 6;
    // Byt ut de statiska visarna mot snurrande grupper
    return base.replace(/<line x1="100" y1="100"[^>]*stroke="#ff8a5b"[^>]*\/>/, `<g class="spin" style="--to:${ht}deg;animation-duration:2.4s"><line x1="100" y1="100" x2="100" y2="55" stroke="${C.fill}" stroke-width="9" stroke-linecap="round"/></g>`)
      .replace(/<line x1="100" y1="100"[^>]*stroke="#4ea8de"[^>]*\/>/, `<g class="spin" style="--to:${mt + (ht - (h % 12) * 30 > 0 ? 0 : 0)}deg;animation-duration:2.4s"><line x1="100" y1="100" x2="100" y2="28" stroke="${C.fill2}" stroke-width="5" stroke-linecap="round"/></g>`);
  }
  // Linjal där varje centimeter räknas
  function rulerAnim(a, b) {
    const u = 40, x0 = 20;
    let s = ruler(a, b).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    for (let i = a; i < b; i++) {
      const d = (.4 + (i - a) * .5).toFixed(2);
      s += `<g class="pop" style="animation-delay:${d}s"><path d="M${x0 + i * u + 3},98 Q${x0 + i * u + u / 2},112 ${x0 + (i + 1) * u - 3},98" fill="none" stroke="${C.green}" stroke-width="3"/><text x="${x0 + i * u + u / 2}" y="128" text-anchor="middle" font-size="15" font-weight="bold" fill="${C.green}">${i - a + 1}</text></g>`;
    }
    return wrap(12 * u + 50, 134, s, 'wide');
  }
  // Våg där vänster sida räknas ut och höger sida måste bli lika
  function balanceAnim(left, right, total) {
    const s = balance(left, right, 0).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    return wrap(400, 150, `${s}<g class="pop" style="animation-delay:.6s"><text x="80" y="95" text-anchor="middle" font-size="22" font-weight="bold" fill="${C.green}">= ${total}</text></g>
      <g class="pop" style="animation-delay:1.6s"><text x="320" y="95" text-anchor="middle" font-size="18" font-weight="bold" fill="${C.purple}">ska bli ${total}</text></g>`);
  }
  // Våg för öppna utsagor. L och R: listor med termer {n, minus, missing}. anim=false: startbilden (lutande våg, ? där talet fattas).
  // anim=true: prickarna läggs i, det som fattas fylls i (eller stryks), vågen rätar upp sig och båda summorna visas.
  function balanceEq(L, R, anim = true) {
    const W = 520, PX = [24, 286], PY = 70, D = v => `animation-delay:${v.toFixed(2)}s`;
    const val = side => side.reduce((n, t) => n + (t.missing && !anim ? 0 : t.minus ? -t.n : t.n), 0);
    const known = side => side.reduce((n, t) => n + (t.missing ? 0 : t.minus ? -t.n : t.n), 0);
    const kl = known(L), kr = known(R), ang = kl === kr ? 0 : (kl > kr ? -7 : 7);
    let beam = '', after = '', t = .3, tFill;
    const cols = [C.fill, C.fill2];
    const sideDots = (side, si) => {
      const x0 = PX[si], dots = [];
      let html = '', ci = 0, missBefore = 0;
      const pos = k => [x0 + 14 + (k % 10) * 20.5, 26 + Math.floor(k / 10) * 21];
      side.forEach(term => {
        if (!term.minus) {
          const col = cols[ci++ % 2];
          for (let k = 0; k < (term.missing && !anim ? 0 : term.n); k++) {
            const [x, y] = pos(dots.length); dots.push([x, y]);
            if (term.missing) {
              if (anim) html += `<circle cx="${x}" cy="${y}" r="7.5" fill="none" stroke="#9aa5b1" stroke-width="1.6" stroke-dasharray="3 2"/><circle class="pop" data-f="1" style="--k:${k}" cx="${x}" cy="${y}" r="7.5" fill="${C.green}"/>`;
            } else html += `<circle class="pop" style="${D(t += .05)}" cx="${x}" cy="${y}" r="7.5" fill="${col}"/>`;
          }
          if (term.missing) missBefore = term.n;
          if (term.missing && !anim) { const [x, y] = pos(dots.length); dots.push(Object.assign([x, y], { gone: true })); html += `<circle cx="${x + 6}" cy="${y}" r="11" fill="#fff" stroke="${C.ink}" stroke-width="2" stroke-dasharray="4 3"/><text x="${x + 6}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="bold" fill="${C.ink}">?</text>`; }
        } else {
          // Minus: stryk de sista prickarna
          const live = dots.filter(d => !d.gone);
          if (term.missing && !anim) { html += `<text x="${x0 + 200}" y="62" text-anchor="end" font-size="15" font-weight="bold" fill="${C.ink}">− ?</text>`; return; }
          for (let k = 0; k < term.n; k++) {
            const d = live[live.length - 1 - k]; if (!d) break; d.gone = true;
            const cross = `<path d="M${d[0] - 8},${d[1] - 8} L${d[0] + 8},${d[1] + 8} M${d[0] + 8},${d[1] - 8} L${d[0] - 8},${d[1] + 8}" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
            html += term.missing || missBefore ? `<g class="pop" data-f="1" style="--k:${k + missBefore}">${cross}</g>` : `<g class="pop" style="${D(t += .08)}">${cross}</g>`;
          }
        }
      });
      return html;
    };
    const label = (side, si) => side.map((tm, i) => `${i ? (tm.minus ? ' − ' : ' + ') : ''}${tm.missing ? '?' : tm.n}`).join('');
    [L, R].forEach((side, si) => {
      beam += `<rect x="${PX[si]}" y="10" width="214" height="${PY - 14}" rx="10" fill="#fff8e1" stroke="${C.ink}" stroke-width="2"/>`;
      beam += sideDots(side, si);
      beam += `<text x="${PX[si] + 107}" y="${PY + 26}" text-anchor="middle" font-size="20" font-weight="bold" fill="${C.ink}">${label(side, si)}</text>`;
    });
    tFill = t + .5;
    // Fyll i tidpunkter för det som fattas
    beam = beam.replace(/data-f="1" style="--k:(\d+)"/g, (m, k) => `style="${D(tFill + k * .12)}"`);
    const miss = [...L, ...R].find(x => x.missing), tLevel = tFill + [...L, ...R].reduce((n, x) => n + (x.missing || x.minus ? x.n : 0), 0) * .12 + .4;
    let s = `<polygon points="${W / 2},${PY} ${W / 2 - 22},${PY + 44} ${W / 2 + 22},${PY + 44}" fill="${C.ink}"/>`;
    const g = anim ? `<g class="tilt" style="transform-origin:${W / 2}px ${PY}px;transform:rotate(${ang}deg);${D(tLevel)}">` : `<g transform="rotate(${ang} ${W / 2} ${PY})">`;
    s += `${g}<line x1="20" y1="${PY}" x2="${W - 20}" y2="${PY}" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>${beam}</g>`;
    if (anim) {
      const v = val(L);
      [0, 1].forEach(si => { s += `<text class="pop" style="${D(tLevel + .9)}" x="${PX[si] + 107}" y="${PY + 54}" text-anchor="middle" font-size="22" font-weight="bold" fill="${C.green}">= ${v}</text>`; });
      s += `<text class="pop" style="${D(tLevel + 1.3)}" x="${W / 2}" y="${PY + 70}" text-anchor="middle" font-size="15" font-weight="bold" fill="${C.green}">lika mycket!</text>`;
      s += sparkles(W / 2, PY + 52, 70, tLevel + 1.3);
    }
    return wrap(W, anim ? PY + 92 : PY + 64, `<g transform="translate(0 14)">${s}</g>`);
  }
  // Pizza där bitarna räknas en i taget
  function pizzaAnim(parts, shaded, r = 70) {
    let s = pizza(parts, shaded, false, r).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    const cx = r + 10, cy = r + 10;
    for (let i = 0; i < parts; i++) {
      const t = (i + .5) / parts * 2 * Math.PI;
      s += `<g class="pop" style="animation-delay:${(.4 + i * .5).toFixed(2)}s"><circle cx="${cx + r * .6 * Math.sin(t)}" cy="${cy - r * .6 * Math.cos(t)}" r="12" fill="${C.ink}"/><text x="${cx + r * .6 * Math.sin(t)}" y="${cy - r * .6 * Math.cos(t) + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#fff">${i + 1}</text></g>`;
    }
    return wrap(2 * r + 20, 2 * r + 20, s);
  }
  // Stapeldiagram där skillnaden mellan två staplar lyses upp
  function barsDiff(data, max, i, j) {
    max = max || Math.max(...data.map(d => d[1]));
    const H = 200, bw = 70, gap = 30, x0 = 40, Y = v => 20 + H - v / max * H;
    let s = bars(data, max).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    const lo = Math.min(data[i][1], data[j][1]), hi = Math.max(data[i][1], data[j][1]);
    const big = data[i][1] > data[j][1] ? i : j, xb = x0 + 15 + big * (bw + gap);
    s += `<line class="pop" style="animation-delay:.4s" x1="${x0}" y1="${Y(lo)}" x2="${x0 + data.length * (bw + gap)}" y2="${Y(lo)}" stroke="${C.ink}" stroke-width="2" stroke-dasharray="6 4"/>`;
    s += `<rect class="pop blink" style="animation-delay:1s" x="${xb - 4}" y="${Y(hi)}" width="${bw + 8}" height="${Y(lo) - Y(hi)}" fill="none" stroke="${C.yellow}" stroke-width="5" rx="4"/>`;
    s += `<text class="pop" style="animation-delay:1.6s" x="${xb + bw + 12}" y="${(Y(lo) + Y(hi)) / 2 + 6}" font-size="20" font-weight="bold" fill="${C.ink}">${hi - lo}</text>`;
    return wrap(x0 + data.length * (bw + gap) + 50, H + 60, s);
  }
  // Streck där varje femtal räknas
  function tallyAnim(n) {
    let s = '', x = 10, k = 0, tot = 0;
    for (let g = 0; g < Math.floor(n / 5); g++) {
      tot += 5;
      s += `<g class="pop" style="animation-delay:${(.3 + k++ * .7).toFixed(2)}s">`;
      for (let i = 0; i < 4; i++) s += `<line x1="${x + i * 12}" y1="10" x2="${x + i * 12}" y2="60" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<line x1="${x - 6}" y1="50" x2="${x + 42}" y2="20" stroke="${C.fill}" stroke-width="4"/><text x="${x + 18}" y="88" text-anchor="middle" font-size="18" font-weight="bold" fill="${C.green}">${tot}</text></g>`;
      x += 70;
    }
    for (let i = 0; i < n % 5; i++) { tot++; s += `<g class="pop" style="animation-delay:${(.3 + k++ * .5).toFixed(2)}s"><line x1="${x}" y1="10" x2="${x}" y2="60" stroke="${C.ink}" stroke-width="4"/>${i === n % 5 - 1 ? `<text x="${x}" y="88" text-anchor="middle" font-size="18" font-weight="bold" fill="${C.green}">${tot}</text>` : ''}</g>`; x += 16; }
    return wrap(x + 10, 96, s);
  }

  // Talsort för sig: tiotal ihop och ental ihop (skolans metod 45 + 27 = 60 + 12 = 72)
  function talsort(a, b) {
    // 1) Talen byggs med buntar (tiotal) och pinnar (ental). 2) Undre raden glider upp: tiotal till tiotal, ental till ental.
    // 3) Blir det 10 ental eller fler ringas tio in = 1 tiotal. 4) Mellanledet skrivs: 45 + 27 = 60 + 12 = 72.
    const ta = Math.floor(a / 10), oa = a % 10, tb = Math.floor(b / 10), ob = b % 10;
    const W = 520, TX = 64, TS = 21, OX = 286, OS = 11, rowY = [18, 78];
    const D = v => `animation-delay:${v.toFixed(2)}s`;
    let s = `<text x="${TX + 95}" y="12" text-anchor="middle" font-size="13" fill="#667">tiotal</text><text x="${OX + 100}" y="12" text-anchor="middle" font-size="13" fill="#667">ental</text>`;
    s += `<line x1="272" y1="14" x2="272" y2="132" stroke="#cbd5cf" stroke-width="2" stroke-dasharray="5 4"/>`;
    const bundle = (x, y, col) => { let r = ''; for (let i = 0; i < 5; i++) r += `<rect x="${x + i * 3.2}" y="${y}" width="2.4" height="46" fill="${col}"/>`; return r + `<rect x="${x - 2}" y="${y + 19}" width="20" height="6" rx="2" fill="#2b2d42"/>`; };
    let t = .3;
    [[a, ta, oa, C.fill], [b, tb, ob, C.fill2]].forEach(([n, tt, o, col], r) => {
      const y = rowY[r];
      s += `<text class="pop" style="${D(t)}" x="6" y="${y + 32}" font-size="22" font-weight="bold" fill="${col}">${n}</text>`;
      for (let i = 0; i < tt; i++) { const mv = r ? `class="mv" style="--dx:${ta * TS}px;--dy:${rowY[0] - rowY[1]}px;${D(0)}"` : ''; s += `<g ${mv} data-m="t"><g class="pop" style="${D(t += .15)}">${bundle(TX + i * TS, y, col)}</g></g>`; }
      for (let i = 0; i < o; i++) { const mv = r ? `class="mv" style="--dx:${oa * OS}px;--dy:${rowY[0] - rowY[1]}px;${D(0)}"` : ''; s += `<g ${mv} data-m="o"><rect class="pop" style="${D(t += .09)}" x="${OX + i * OS}" y="${y}" width="4" height="46" rx="1" fill="${col}"/></g>`; }
    });
    const tMerge = t + .6;
    s = s.replace(/animation-delay:0\.00s/g, `animation-delay:${tMerge.toFixed(2)}s`);
    let t2 = tMerge + .8;
    s += `<text class="pop" style="${D(t2)}" x="${TX + 95}" y="${rowY[1] + 34}" text-anchor="middle" font-size="20" font-weight="bold" fill="${C.ink}">${ta * 10} + ${tb * 10} = ${(ta + tb) * 10}</text>`;
    t2 += .7;
    s += `<text class="pop" style="${D(t2)}" x="${OX + 100}" y="${rowY[1] + 34}" text-anchor="middle" font-size="20" font-weight="bold" fill="${C.ink}">${oa} + ${ob} = ${oa + ob}</text>`;
    if (oa + ob >= 10) {
      t2 += .7;
      s += `<rect class="draw" pathLength="1" style="${D(t2)}" x="${OX - 5}" y="${rowY[0] - 5}" width="${10 * OS + 4}" height="56" rx="12" fill="none" stroke="${C.green}" stroke-width="3" stroke-dasharray="1"/>`;
      s += `<text class="pop" style="${D(t2 + .5)}" x="${OX + 52}" y="${rowY[0] + 72}" text-anchor="middle" font-size="14" font-weight="bold" fill="${C.green}">10 ental = 1 tiotal</text>`;
      t2 += .4;
    }
    t2 += .8;
    const fin = `${a} + ${b} = ${(ta + tb) * 10} + ${oa + ob} = ${a + b}`;
    s += `<rect class="pop" style="${D(t2)}" x="${W / 2 - fin.length * 6.6 - 14}" y="160" width="${fin.length * 13.2 + 28}" height="40" rx="12" fill="#e7f6ef"/>`;
    s += `<text class="pop" style="${D(t2)}" x="${W / 2}" y="188" text-anchor="middle" font-size="24" font-weight="bold" fill="${C.green}">${fin}</text>`;
    s += sparkles(W / 2, 180, fin.length * 7 + 30, t2 + .3);
    return wrap(W, 206, s);
  }
  // Små stjärnor som poppar runt ett resultat
  function sparkles(cx, cy, rx, t) {
    let s = '';
    [[-1, -.9], [1, -.8], [-1.05, .5], [1.05, .6], [-.4, -1.2], [.45, -1.15]].forEach(([dx, dy], i) => {
      const x = cx + dx * rx, y = cy + dy * 18;
      s += `<path class="pop" style="animation-delay:${(t + i * .08).toFixed(2)}s" d="M${x},${y - 8} L${x + 2.5},${y - 2.5} L${x + 8},${y} L${x + 2.5},${y + 2.5} L${x},${y + 8} L${x - 2.5},${y + 2.5} L${x - 8},${y} L${x - 2.5},${y - 2.5} Z" fill="${C.yellow}" stroke="#e0a800" stroke-width="1"/>`;
    });
    return s;
  }

  // Liten panda (för dela-ut-bilder)
  function miniPanda(cx, cy, r = 22) {
    const k = r / 22;
    return `<g transform="translate(${cx} ${cy}) scale(${k})"><circle cx="-15" cy="-16" r="8" fill="#1b1b1b"/><circle cx="15" cy="-16" r="8" fill="#1b1b1b"/>
      <circle r="22" fill="#fff" stroke="#1b1b1b" stroke-width="2.5"/><ellipse cx="-8" cy="-3" rx="6" ry="8" transform="rotate(-20 -8 -3)" fill="#1b1b1b"/><ellipse cx="8" cy="-3" rx="6" ry="8" transform="rotate(20 8 -3)" fill="#1b1b1b"/>
      <circle cx="-7" cy="-3" r="2.2" fill="#fff"/><circle cx="7" cy="-3" r="2.2" fill="#fff"/><ellipse cy="7" rx="3.5" ry="2.5" fill="#1b1b1b"/><path d="M-5,12 Q0,16 5,12" stroke="#1b1b1b" stroke-width="2" fill="none"/></g>`;
  }
  // Dela ut n saker till g mottagare, en i taget. who: 'panda' eller 'bowl'. anim=false ger startbilden.
  function share(n, g, who = 'panda', anim = true) {
    const colW = 110, W = Math.max(g * colW + 20, 300), off = (W - g * colW) / 2, pileCols = Math.min(n, 10);
    const pileX = i => W / 2 - (pileCols - 1) * 13 + (i % pileCols) * 26, pileY = i => 22 + Math.floor(i / pileCols) * 24;
    const each = Math.ceil(n / g), rows = Math.ceil(each / 3), top = 100 + Math.max(0, Math.ceil(n / pileCols) - 2) * 24;
    const gx = gi => off + gi * colW + colW / 2;
    const tx = (gi, slot) => gx(gi) - 24 + (slot % 3) * 24, ty = slot => top + 14 + Math.floor(slot / 3) * 22;
    const bottom = top + 14 + rows * 22;
    const H = bottom + (who === 'panda' ? 86 : 52);
    let s = '';
    for (let gi = 0; gi < g; gi++) {
      const cx = gx(gi);
      if (who === 'panda') {
        s += `<rect x="${cx - 46}" y="${top}" width="92" height="${rows * 22 + 12}" rx="12" fill="#f4faf5" stroke="#cbd5cf" stroke-width="2" stroke-dasharray="5 4"/>`;
        s += miniPanda(cx, bottom + 30, 24);
      } else {
        // Skål som godiset hamnar i
        s += `<path d="M${cx - 50},${top} Q${cx - 50},${bottom + 22} ${cx},${bottom + 22} Q${cx + 50},${bottom + 22} ${cx + 50},${top} Z" fill="${C.soft}" stroke="${C.ink}" stroke-width="2.5"/>`;
        s += `<ellipse cx="${cx}" cy="${top}" rx="50" ry="7" fill="#fff" stroke="${C.ink}" stroke-width="2.5"/>`;
      }
    }
    for (let i = 0; i < n; i++) {
      const gi = i % g, slot = Math.floor(i / g);
      const sx = pileX(i), sy = pileY(i), ex = tx(gi, slot), ey = ty(slot);
      s += anim
        ? `<circle class="mv" style="--dx:${(ex - sx).toFixed(1)}px;--dy:${(ey - sy).toFixed(1)}px;animation-delay:${(.4 + i * .45).toFixed(2)}s" cx="${sx}" cy="${sy}" r="9" fill="${C.fill}" stroke="#c44" stroke-width="1"/>`
        : `<circle cx="${sx}" cy="${sy}" r="9" fill="${C.fill}" stroke="#c44" stroke-width="1"/>`;
    }
    if (anim) for (let gi = 0; gi < g; gi++) {
      const got = Math.floor(n / g) + (gi < n % g ? 1 : 0);
      s += `<text class="pop" style="animation-delay:${(.9 + n * .45).toFixed(2)}s" x="${gx(gi)}" y="${H - 8}" text-anchor="middle" font-size="20" font-weight="bold" fill="${C.ink}">${got} st</text>`;
    }
    return wrap(W, H, s);
  }
  // Prickar som dyker upp (för "dubbelt"): first syns direkt, second poppar in
  function dotsAnim(first, second) {
    let s = '';
    for (let i = 0; i < first + second; i++) {
      const x = 20 + (i % 10) * 32, y = 20 + Math.floor(i / 10) * 32;
      s += i < first ? `<circle cx="${x}" cy="${y}" r="12" fill="${C.fill}"/>`
        : `<g class="pop" style="animation-delay:${(.4 + (i - first) * .35).toFixed(2)}s"><circle cx="${x}" cy="${y}" r="12" fill="${C.fill2}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">${i + 1}</text></g>`;
    }
    return wrap(Math.min(first + second, 10) * 32 + 8, Math.ceil((first + second) / 10) * 32 + 8, s);
  }

  // Grupper (skålar) med saker i
  function groups(n, each) {
    let s = '';
    for (let g = 0; g < n; g++) {
      const x = 10 + g * 110;
      s += `<ellipse cx="${x + 50}" cy="70" rx="48" ry="26" fill="${C.soft}" stroke="${C.ink}" stroke-width="2"/>`;
      for (let i = 0; i < each; i++) {
        const cx = x + 22 + (i % 4) * 19, cy = 60 + Math.floor(i / 4) * 18;
        s += `<circle cx="${cx}" cy="${cy}" r="7" fill="${C.fill}"/>`;
      }
    }
    return wrap(n * 110 + 10, 110, s);
  }

  // Balansvåg. left/right = texter. tilt: -1 vänster ner, 0 lika, 1 höger ner
  function balance(left, right, tilt = 0) {
    const a = tilt * 8;
    const s = `<polygon points="200,150 180,190 220,190" fill="${C.ink}"/>
      <g transform="rotate(${a} 200 150)">
        <line x1="60" y1="150" x2="340" y2="150" stroke="${C.ink}" stroke-width="6"/>
        <rect x="20" y="100" width="120" height="44" rx="10" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2"/>
        <text x="80" y="130" text-anchor="middle" font-size="24" font-weight="bold" fill="${C.ink}">${left}</text>
        <rect x="260" y="100" width="120" height="44" rx="10" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2"/>
        <text x="320" y="130" text-anchor="middle" font-size="24" font-weight="bold" fill="${C.ink}">${right}</text>
      </g>`;
    return wrap(400, 110, `<g transform="translate(0 -85)">${s}</g>`);
  }

  // Pizza/cirkel delad i parts lika delar (eller olika om unequal), shaded = antal färgade
  function pizza(parts, shaded, unequal = false, r = 70) {
    const cx = r + 10, cy = r + 10;
    let s = '';
    if (unequal) {
      // två olika stora delar
      const ang = 0.65 * 2 * Math.PI;
      const p = (t) => [cx + r * Math.sin(t), cy - r * Math.cos(t)];
      const [x1, y1] = p(ang);
      s += `<path d="M${cx},${cy} L${cx},${cy - r} A${r},${r} 0 1,1 ${x1},${y1} Z" fill="${shaded > 0 ? C.fill : C.empty}" stroke="${C.ink}" stroke-width="2"/>`;
      s += `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${cx},${cy - r} Z" fill="${shaded > 1 ? C.fill : C.empty}" stroke="${C.ink}" stroke-width="2"/>`;
      return wrap(2 * r + 20, 2 * r + 20, s);
    }
    for (let i = 0; i < parts; i++) {
      const t0 = i / parts * 2 * Math.PI, t1 = (i + 1) / parts * 2 * Math.PI;
      const x0 = cx + r * Math.sin(t0), y0 = cy - r * Math.cos(t0);
      const x1 = cx + r * Math.sin(t1), y1 = cy - r * Math.cos(t1);
      const large = parts === 1 ? 1 : 0;
      s += parts === 1
        ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${shaded ? C.fill : C.empty}" stroke="${C.ink}" stroke-width="2"/>`
        : `<path d="M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large},1 ${x1},${y1} Z" fill="${i < shaded ? C.fill : C.empty}" stroke="${C.ink}" stroke-width="2"/>`;
    }
    return wrap(2 * r + 20, 2 * r + 20, s);
  }

  function dots(n, color) {
    let s = '';
    for (let i = 0; i < n; i++) s += `<circle cx="${20 + (i % 6) * 32}" cy="${20 + Math.floor(i / 6) * 32}" r="12" fill="${color || C.fill2}"/>`;
    return wrap(Math.min(n, 6) * 32 + 8, Math.ceil(n / 6) * 32 + 8, s);
  }

  // Klocka h:m
  function clock(h, m) {
    const cx = 100, cy = 100;
    let s = `<circle cx="${cx}" cy="${cy}" r="90" fill="#fff" stroke="${C.ink}" stroke-width="5"/>`;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12 * 2 * Math.PI;
      s += `<text x="${cx + 70 * Math.sin(t)}" y="${cy - 70 * Math.cos(t) + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="${C.ink}">${i}</text>`;
    }
    for (let i = 0; i < 60; i++) {
      const t = i / 60 * 2 * Math.PI, r1 = i % 5 ? 84 : 80;
      s += `<line x1="${cx + r1 * Math.sin(t)}" y1="${cy - r1 * Math.cos(t)}" x2="${cx + 88 * Math.sin(t)}" y2="${cy - 88 * Math.cos(t)}" stroke="${C.ink}" stroke-width="${i % 5 ? 1 : 2}"/>`;
    }
    const ht = ((h % 12) + m / 60) / 12 * 2 * Math.PI, mt = m / 60 * 2 * Math.PI;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + 45 * Math.sin(ht)}" y2="${cy - 45 * Math.cos(ht)}" stroke="${C.fill}" stroke-width="9" stroke-linecap="round"/>`;
    s += `<line x1="${cx}" y1="${cy}" x2="${cx + 72 * Math.sin(mt)}" y2="${cy - 72 * Math.cos(mt)}" stroke="${C.fill2}" stroke-width="5" stroke-linecap="round"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="6" fill="${C.ink}"/>`;
    return wrap(200, 200, s);
  }

  // Linjal 0..12 cm med föremål från a till b
  function ruler(a, b) {
    const u = 40, x0 = 20;
    let s = `<rect x="${x0 + a * u}" y="12" width="${(b - a) * u}" height="22" rx="11" fill="${C.purple}"/>
      <polygon points="${x0 + b * u},12 ${x0 + b * u + 18},23 ${x0 + b * u},34" fill="${C.yellow}"/>`;
    s += `<rect x="${x0 - 10}" y="44" width="${12 * u + 20}" height="50" fill="${C.yellow}" stroke="${C.ink}" stroke-width="2"/>`;
    for (let i = 0; i <= 12; i++) {
      s += `<line x1="${x0 + i * u}" y1="44" x2="${x0 + i * u}" y2="64" stroke="${C.ink}" stroke-width="2"/>`;
      s += `<text x="${x0 + i * u}" y="86" text-anchor="middle" font-size="16" fill="${C.ink}">${i}</text>`;
      if (i < 12) s += `<line x1="${x0 + i * u + u / 2}" y1="44" x2="${x0 + i * u + u / 2}" y2="56" stroke="${C.ink}" stroke-width="1"/>`;
    }
    return wrap(12 * u + 50, 100, s, 'wide');
  }

  // Stapeldiagram: data = [[etikett, värde, emoji]]
  function bars(data, max) {
    max = max || Math.max(...data.map(d => d[1]));
    const H = 200, bw = 70, gap = 30, x0 = 40;
    let s = '';
    for (let v = 0; v <= max; v++) {
      const y = 20 + H - v / max * H;
      s += `<line x1="${x0 - 5}" y1="${y}" x2="${x0 + data.length * (bw + gap)}" y2="${y}" stroke="#ccd" stroke-width="1"/>`;
      s += `<text x="${x0 - 12}" y="${y + 5}" text-anchor="end" font-size="14" fill="${C.ink}">${v}</text>`;
    }
    data.forEach(([lab, v, emo], i) => {
      const x = x0 + 15 + i * (bw + gap), h = v / max * H;
      s += `<rect x="${x}" y="${20 + H - h}" width="${bw}" height="${h}" rx="4" fill="${[C.fill, C.fill2, C.green, C.purple][i % 4]}"/>`;
      s += `<text x="${x + bw / 2}" y="${H + 46}" text-anchor="middle" font-size="16" fill="${C.ink}">${emo || ''} ${lab}</text>`;
    });
    return wrap(x0 + data.length * (bw + gap) + 20, H + 60, s);
  }

  function shape(name) {
    const st = `fill="${C.fill2}" stroke="${C.ink}" stroke-width="3"`;
    const m = {
      cirkel: `<circle cx="80" cy="80" r="60" ${st}/>`,
      triangel: `<polygon points="80,15 145,140 15,140" ${st}/>`,
      kvadrat: `<rect x="25" y="25" width="110" height="110" ${st}/>`,
      rektangel: `<rect x="5" y="45" width="150" height="75" ${st}/>`
    };
    return wrap(160, 160, m[name]);
  }

  // Två band för jämförelse av längd
  function twoBars(a, b, la, lb) {
    const u = 30;
    return wrap(Math.max(a, b) * u + 100, 100,
      `<text x="5" y="32" font-size="18" fill="${C.ink}">${la}</text><rect x="80" y="12" width="${a * u}" height="28" rx="14" fill="${C.fill}"/>
       <text x="5" y="82" font-size="18" fill="${C.ink}">${lb}</text><rect x="80" y="62" width="${b * u}" height="28" rx="14" fill="${C.fill2}"/>`);
  }

  function tally(n) {
    let s = '', x = 10;
    for (let g = 0; g < Math.floor(n / 5); g++) {
      for (let i = 0; i < 4; i++) s += `<line x1="${x + i * 12}" y1="10" x2="${x + i * 12}" y2="60" stroke="${C.ink}" stroke-width="4"/>`;
      s += `<line x1="${x - 6}" y1="50" x2="${x + 42}" y2="20" stroke="${C.fill}" stroke-width="4"/>`;
      x += 70;
    }
    for (let i = 0; i < n % 5; i++) { s += `<line x1="${x}" y1="10" x2="${x}" y2="60" stroke="${C.ink}" stroke-width="4"/>`; x += 12; }
    return wrap(x + 10, 70, s);
  }

  // Robot på rutnät för stegvisa instruktioner
  function robotGrid(rx, ry, marks) {
    const n = 5, u = 50;
    let s = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
      s += `<rect x="${10 + x * u}" y="${10 + y * u}" width="${u}" height="${u}" fill="#fff" stroke="#bbc" stroke-width="2"/>`;
    (marks || []).forEach(([x, y, t]) => {
      s += `<text x="${10 + x * u + u / 2}" y="${10 + (n - 1 - y) * u + u / 2 + 10}" text-anchor="middle" font-size="28" font-weight="bold" fill="${C.purple}">${t}</text>`;
    });
    s += `<text x="${10 + rx * u + u / 2}" y="${10 + (n - 1 - ry) * u + u / 2 + 12}" text-anchor="middle" font-size="34">🤖</text>`;
    return wrap(n * u + 20, n * u + 20, s);
  }

  window.Vis = { balanceEq, talsort, clockAnim, rulerAnim, balanceAnim, pizzaAnim, barsDiff, tallyAnim, fillAnim, share, dotsAnim, miniPanda, tenFrames, bundles, numberLine, grid, groups, balance, pizza, dots, clock, ruler, bars, shape, twoBars, tally, robotGrid, C };
})();
