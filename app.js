/* Study Hub - navigation, theme, search, interactive widgets */

(function () {
  'use strict';

  /* ---------------- Theme ---------------- */
  var THEME_KEY = 'studyhub-theme';
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var icon = document.getElementById('themeIcon');
    var label = document.getElementById('themeLabel');
    if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
    if (label) label.textContent = theme === 'dark' ? 'Light' : 'Dark';
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    if (typeof redrawAll === 'function') redrawAll();
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (!saved) {
      saved = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    applyTheme(saved);
    var btn = document.getElementById('themeToggle');
    if (btn) btn.addEventListener('click', function () {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------------- Navigation ---------------- */
  function showChapter(id) {
    var tabs = document.querySelectorAll('.chapter-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-chapter') === id;
      tabs[i].classList.toggle('active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var views = document.querySelectorAll('[data-chapter-view]');
    for (var j = 0; j < views.length; j++) {
      views[j].classList.toggle('active', views[j].getAttribute('data-chapter-view') === id);
    }
    var panels = document.querySelectorAll('.nav-panel');
    for (var k = 0; k < panels.length; k++) {
      panels[k].classList.toggle('active', panels[k].getAttribute('data-nav-chapter') === id);
    }
    var searchView = document.getElementById('search-view');
    if (searchView) searchView.classList.remove('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initNav() {
    var tabs = document.querySelectorAll('.chapter-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () { showChapter(this.getAttribute('data-chapter')); });
    }
    // sidebar links: switch to the right chapter then scroll to the anchor
    var links = document.querySelectorAll('.nav-card a');
    for (var j = 0; j < links.length; j++) {
      links[j].addEventListener('click', function (e) {
        var href = this.getAttribute('href') || '';
        if (href.indexOf('#') === 0) {
          var target = document.querySelector(href);
          if (target) {
            e.preventDefault();
            var view = target.closest('[data-chapter-view]');
            if (view) showChapter(view.getAttribute('data-chapter-view'));
            setTimeout(function () {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 30);
          }
        }
      });
    }
  }

  /* ---------------- Search ---------------- */
  var searchIndex = null;
  function buildSearchIndex() {
    searchIndex = [];
    var nodes = document.querySelectorAll('.searchable');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var view = n.closest('[data-chapter-view]');
      var chapter = view ? view.getAttribute('data-chapter-view') : '';
      var title = n.getAttribute('data-search-title');
      if (!title) {
        var h = n.querySelector('h2, h3, h4');
        title = h ? h.textContent.trim() : (n.textContent || '').trim().slice(0, 80);
      }
      searchIndex.push({ el: n, chapter: chapter, title: title, text: (n.textContent || '').replace(/\s+/g, ' ').trim() });
    }
  }
  function runSearch(q) {
    var view = document.getElementById('search-view');
    var groups = document.getElementById('searchGroups');
    var summary = document.getElementById('searchSummary');
    if (!view || !groups) return;
    q = (q || '').trim();
    if (!q) { view.classList.remove('active'); return; }
    if (!searchIndex) buildSearchIndex();
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    var hits = [];
    for (var i = 0; i < searchIndex.length; i++) {
      var item = searchIndex[i];
      var hay = (item.title + ' ' + item.text).toLowerCase();
      var ok = true;
      for (var t = 0; t < terms.length; t++) { if (hay.indexOf(terms[t]) === -1) { ok = false; break; } }
      if (ok) hits.push(item);
    }
    // hide all chapters, show search
    var views = document.querySelectorAll('[data-chapter-view]');
    for (var v = 0; v < views.length; v++) views[v].classList.remove('active');
    view.classList.add('active');
    groups.innerHTML = '';
    summary.textContent = hits.length + ' result' + (hits.length === 1 ? '' : 's') + ' for “' + q + '”';
    if (!hits.length) {
      groups.innerHTML = '<div class="empty-search">No matches. Try a different keyword.</div>';
      return;
    }
    var byChapter = {};
    var order = [];
    for (var h = 0; h < hits.length; h++) {
      var c = hits[h].chapter || 'other';
      if (!byChapter[c]) { byChapter[c] = []; order.push(c); }
      byChapter[c].push(hits[h]);
    }
    var labels = { ch1: 'Ch 1 · Basic Concepts', ch2: 'Ch 2 · Preliminary', ch3: 'Ch 3 · Point Estimation', ch4: 'Ch 4 · Interval Estimation', ch5: 'Ch 5 · Hypothesis Testing', practice: 'Practice Hub', formula: 'Formula Sheet', other: 'Other' };
    for (var o = 0; o < order.length; o++) {
      var key = order[o];
      var det = document.createElement('details');
      det.className = 'search-group';
      det.open = true;
      var sum = document.createElement('summary');
      sum.innerHTML = '<span class="search-group-title"><strong>' + (labels[key] || key) + '</strong><small>' + byChapter[key].length + ' matches</small></span><span class="search-count">' + byChapter[key].length + '</span>';
      det.appendChild(sum);
      var body = document.createElement('div');
      body.className = 'search-group-body';
      for (var r = 0; r < byChapter[key].length; r++) {
        (function (item) {
          var a = document.createElement('a');
          a.className = 'search-result';
          a.href = '#';
          a.innerHTML = '<span class="result-kind">' + (labels[item.chapter] || item.chapter) + '</span><strong>' + item.title + '</strong><span>' + item.text.slice(0, 160) + '…</span>';
          a.addEventListener('click', function (e) {
            e.preventDefault();
            showChapter(item.chapter);
            setTimeout(function () { item.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 40);
          });
          body.appendChild(a);
        })(byChapter[key][r]);
      }
      det.appendChild(body);
      groups.appendChild(det);
    }
  }
  function initSearch() {
    var input = document.getElementById('search');
    var clear = document.getElementById('clearSearch');
    if (input) input.addEventListener('input', function () { runSearch(this.value); });
    if (clear) clear.addEventListener('click', function () {
      if (input) { input.value = ''; runSearch(''); showChapter('ch1'); }
    });
  }

  /* ---------------- Question status (done / flag) ---------------- */
  function initStatus() {
    var cards = document.querySelectorAll('.question-card');
    var store = {};
    try { store = JSON.parse(localStorage.getItem('studyhub-status') || '{}'); } catch (e) { store = {}; }
    function save() { try { localStorage.setItem('studyhub-status', JSON.stringify(store)); } catch (e) {} }
    for (var i = 0; i < cards.length; i++) {
      (function (card, idx) {
        if (!card.id) card.id = 'q-' + idx;
        var id = card.id;
        var meta = card.querySelector('.question-meta');
        if (!meta) return;
        var wrap = document.createElement('span');
        wrap.className = 'question-status';
        wrap.innerHTML =
          '<label class="status-control complete" title="Mark done"><input type="checkbox" data-k="done" /><span class="status-box">✓</span><span class="status-label">done</span></label>' +
          '<label class="status-control flag" title="Flag for review"><input type="checkbox" data-k="flag" /><span class="status-box">⚑</span><span class="status-label">flag</span></label>';
        meta.appendChild(wrap);
        var st = store[id] || {};
        var done = wrap.querySelector('[data-k="done"]');
        var flag = wrap.querySelector('[data-k="flag"]');
        done.checked = !!st.done; flag.checked = !!st.flag;
        wrap.querySelector('.complete').classList.toggle('complete', !!st.done);
        card.classList.toggle('is-complete', !!st.done);
        card.classList.toggle('is-flagged', !!st.flag);
        done.addEventListener('change', function () {
          st.done = done.checked; store[id] = st; save();
          card.classList.toggle('is-complete', done.checked);
          wrap.querySelector('.complete').classList.toggle('complete', done.checked);
        });
        flag.addEventListener('change', function () {
          st.flag = flag.checked; store[id] = st; save();
          card.classList.toggle('is-flagged', flag.checked);
        });
      })(cards[i], i);
    }
  }

  /* ---------------- Math helpers ---------------- */
  function normPdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
  function normCdf(z) {
    // Abramowitz & Stegun 7.1.26 based erf approximation
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  function normInv(p) {
    // Acklam's algorithm
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    var a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
    var b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    var c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    var pl = 0.02425, ph = 1 - pl, q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
    if (ph < p) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
    q = p - 0.5; r = q * q;
    return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
  }
  function tInv(p, df) {
    if (df > 300) return normInv(p);
    var z = normInv(p);
    var z3 = z * z * z, z5 = z3 * z * z, z7 = z5 * z * z;
    return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df * df * df);
  }
  function fmt(x, d) { if (!isFinite(x)) return '—'; d = d == null ? 4 : d; return x.toFixed(d); }

  /* ---------------- Canvas helpers ---------------- */
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function palette() {
    return {
      ink: cssVar('--ink') || '#172033',
      muted: cssVar('--muted') || '#647086',
      line: cssVar('--line') || '#dfe5ee',
      blue: cssVar('--blue') || '#2557d6',
      teal: cssVar('--teal') || '#087f78',
      red: cssVar('--red') || '#b42318',
      violet: cssVar('--violet') || '#6d3fc0',
      surface: cssVar('--surface') || '#fff'
    };
  }
  function prep(canvas) {
    if (!canvas) return null;
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }
  function axis(ctx, w, h, xmin, xmax, ymin, ymax, pal) {
    var L = 44, R = 16, T = 16, B = 30;
    function X(x) { return L + (x - xmin) / (xmax - xmin) * (w - L - R); }
    function Y(y) { return h - B - (y - ymin) / (ymax - ymin) * (h - T - B); }
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, h - B); ctx.lineTo(w - R, h - B); ctx.stroke();
    ctx.fillStyle = pal.muted; ctx.font = '11px system-ui';
    ctx.textAlign = 'center';
    for (var i = 0; i <= 5; i++) {
      var xv = xmin + (xmax - xmin) * i / 5;
      ctx.fillText(fmt(xv, 1), X(xv), h - B + 16);
    }
    return { X: X, Y: Y, L: L, R: R, T: T, B: B };
  }

  /* ---------------- Widgets ---------------- */
  var drawers = {}; // name -> function()

  drawers.normal = function () {
    var mu = +get('mu'), sig = +get('sigma'), x = +get('x');
    out('normal', '');
    var cv = document.querySelector('[data-canvas="normal"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var xmin = mu - 4 * sig, xmax = mu + 4 * sig;
    var ymax = normPdf(0) * 1.15;
    var A = axis(ctx, w, h, xmin, xmax, 0, ymax, pal);
    // shade area <= x
    ctx.fillStyle = 'rgba(37,87,214,0.18)';
    ctx.beginPath(); ctx.moveTo(A.X(xmin), A.Y(0));
    for (var xx = xmin; xx <= Math.min(x, xmax); xx += (xmax - xmin) / 200) ctx.lineTo(A.X(xx), A.Y(normPdf((xx - mu) / sig) / sig));
    ctx.lineTo(A.X(Math.min(x, xmax)), A.Y(0)); ctx.closePath(); ctx.fill();
    // curve
    ctx.strokeStyle = pal.blue; ctx.lineWidth = 2; ctx.beginPath();
    for (var x2 = xmin; x2 <= xmax; x2 += (xmax - xmin) / 300) {
      var y2 = normPdf((x2 - mu) / sig) / sig;
      if (x2 === xmin) ctx.moveTo(A.X(x2), A.Y(y2)); else ctx.lineTo(A.X(x2), A.Y(y2));
    }
    ctx.stroke();
    // vertical line at x
    ctx.strokeStyle = pal.red; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(A.X(x), A.Y(0)); ctx.lineTo(A.X(x), A.Y(normPdf((x - mu) / sig) / sig)); ctx.stroke(); ctx.setLineDash([]);
    var z = (x - mu) / sig;
    setOut('normal', 'z = (x − μ)/σ = <span class="big">' + fmt(z, 3) + '</span> &nbsp;·&nbsp; P(X ≤ x) = Φ(z) = <span class="big">' + fmt(normCdf(z), 4) + '</span>');
  };

  drawers.empirical = function () {
    var data = parseData(get('empData'));
    var x = +get('empX'), a = +get('empA'), b = +get('empB');
    var cv = document.querySelector('[data-canvas="empirical"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    if (!data.length) { setOut('empirical', 'Enter some numbers.'); return; }
    var s = data.slice().sort(function (p, q) { return p - q; });
    var n = s.length;
    var xmin = s[0] - 1, xmax = s[n - 1] + 1;
    var A = axis(ctx, w, h, xmin, xmax, 0, 1.05, pal);
    ctx.strokeStyle = pal.blue; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(A.X(xmin), A.Y(0));
    for (var i = 0; i < n; i++) {
      var y = (i + 1) / n;
      ctx.lineTo(A.X(s[i]), A.Y(i / n));
      ctx.lineTo(A.X(s[i]), A.Y(y));
    }
    ctx.lineTo(A.X(xmax), A.Y(1)); ctx.stroke();
    var Fx = countLE(s, x) / n;
    var pab = (countLE(s, b) - countLE(s, a)) / n;
    setOut('empirical', 'n = ' + n + ' · sorted: ' + s.join(', ') +
      '<br/>F_n(' + x + ') = P(X ≤ ' + x + ') ≈ <span class="big">' + fmt(Fx, 3) + '</span>' +
      '<br/>P(' + a + ' < X ≤ ' + b + ') ≈ <span class="big">' + fmt(pab, 3) + '</span>');
  };

  drawers.histogram = function () {
    var data = parseData(get('histData'));
    var bins = Math.max(2, Math.min(20, +get('histBins') || 6));
    var cv = document.querySelector('[data-canvas="histogram"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    if (data.length < 2) { setOut('histogram', 'Enter at least two numbers.'); return; }
    var mn = Math.min.apply(null, data), mx = Math.max.apply(null, data);
    if (mx === mn) mx = mn + 1;
    var width = (mx - mn) / bins;
    var counts = new Array(bins).fill(0);
    for (var i = 0; i < data.length; i++) {
      var idx = Math.min(bins - 1, Math.floor((data[i] - mn) / width));
      counts[idx]++;
    }
    var dens = counts.map(function (c) { return c / (data.length * width); });
    var ymax = Math.max.apply(null, dens) * 1.15;
    var A = axis(ctx, w, h, mn, mx, 0, ymax, pal);
    for (var b2 = 0; b2 < bins; b2++) {
      var x0 = mn + b2 * width, x1 = x0 + width;
      ctx.fillStyle = 'rgba(8,127,120,0.35)';
      ctx.fillRect(A.X(x0), A.Y(dens[b2]), A.X(x1) - A.X(x0), A.Y(0) - A.Y(dens[b2]));
      ctx.strokeStyle = pal.teal; ctx.strokeRect(A.X(x0), A.Y(dens[b2]), A.X(x1) - A.X(x0), A.Y(0) - A.Y(dens[b2]));
    }
    var rows = '';
    for (var r = 0; r < bins; r++) {
      rows += '<tr><td>(' + fmt(mn + r * width, 2) + ', ' + fmt(mn + (r + 1) * width, 2) + ']</td><td>' + counts[r] + '</td><td>' + fmt(dens[r], 3) + '</td></tr>';
    }
    setOut('histogram', 'bin width = ' + fmt(width, 3) + ' (area = 1)' +
      '<table><thead><tr><th>interval</th><th>count</th><th>density</th></tr></thead><tbody>' + rows + '</tbody></table>');
  };

  drawers.mgf = function () {
    var d = get('mgfDist');
    var info = {
      poisson: { name: 'Poisson(λ=3)', mgf: 'M(t)=e^{λ(e^t−1)}=e^{3(e^t−1)}', m: [3, 12, 57], mean: 3, var: 3 },
      exp: { name: 'Exponential(rate λ=2)', mgf: 'M(t)=λ/(λ−t)=2/(2−t), t<2', m: [0.5, 0.5, 0.75], mean: 0.5, var: 0.25 },
      normal: { name: 'Normal(μ=1, σ²=4)', mgf: 'M(t)=e^{μt+½σ²t²}=e^{t+2t²}', m: [1, 5, 13], mean: 1, var: 4 },
      bernoulli: { name: 'Bernoulli(p=0.3)', mgf: 'M(t)=pe^t+1−p=0.3e^t+0.7', m: [0.3, 0.3, 0.3], mean: 0.3, var: 0.21 }
    }[d];
    setOut('mgf', '<strong>' + info.name + '</strong><div class="formula-box" style="margin:10px 0;">\\[' + info.mgf + '\\]</div>' +
      'E(X)=' + info.m[0] + ' · E(X²)=' + info.m[1] + ' · E(X³)=' + info.m[2] +
      '<br/>mean = <span class="big">' + info.mean + '</span> · variance = <span class="big">' + info.var + '</span>');
    typeset();
  };

  drawers.clt = function () {
    var dist = get('cltDist'), n = +get('cltN'), reps = +get('cltReps');
    var cv = document.querySelector('[data-canvas="clt"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var mu, sig, gen;
    if (dist === 'exp') { mu = 1; sig = 1; gen = function () { return -Math.log(1 - Math.random()); }; }
    else if (dist === 'uniform') { mu = 0.5; sig = 1 / Math.sqrt(12); gen = function () { return Math.random(); }; }
    else { mu = 0.5; sig = 0.5; gen = function () { return Math.random() < 0.5 ? 1 : 0; }; }
    var zs = [];
    for (var r = 0; r < reps; r++) {
      var sum = 0;
      for (var i = 0; i < n; i++) sum += gen();
      var mean = sum / n;
      zs.push((mean - mu) / (sig / Math.sqrt(n)));
    }
    var lo = -4, hi = 4, nb = 31, bw = (hi - lo) / nb;
    var counts = new Array(nb).fill(0);
    for (var k = 0; k < zs.length; k++) {
      var bidx = Math.floor((zs[k] - lo) / bw);
      if (bidx >= 0 && bidx < nb) counts[bidx]++;
    }
    var dens = counts.map(function (c) { return c / (reps * bw); });
    var ymax = Math.max(normPdf(0), Math.max.apply(null, dens)) * 1.12;
    var A = axis(ctx, w, h, lo, hi, 0, ymax, pal);
    for (var b2 = 0; b2 < nb; b2++) {
      var x0 = lo + b2 * bw;
      ctx.fillStyle = 'rgba(108,63,192,0.32)';
      ctx.fillRect(A.X(x0), A.Y(dens[b2]), A.X(x0 + bw) - A.X(x0), A.Y(0) - A.Y(dens[b2]));
    }
    ctx.strokeStyle = pal.teal; ctx.lineWidth = 2; ctx.beginPath();
    for (var xx = lo; xx <= hi; xx += (hi - lo) / 200) {
      if (xx === lo) ctx.moveTo(A.X(xx), A.Y(normPdf(xx))); else ctx.lineTo(A.X(xx), A.Y(normPdf(xx)));
    }
    ctx.stroke();
    var mz = zs.reduce(function (p, q) { return p + q; }, 0) / reps;
    var vz = zs.reduce(function (p, q) { return p + (q - mz) * (q - mz); }, 0) / reps;
    setOut('clt', 'n = ' + n + ' · reps = ' + reps + ' · mean of z ≈ <span class="big">' + fmt(mz, 3) + '</span> · var of z ≈ <span class="big">' + fmt(vz, 3) + '</span> (target 0 and 1). The teal curve is N(0,1).');
  };

  drawers.mle = function () {
    var data = parseData(get('mleData'));
    var model = get('mleModel');
    if (!data.length) { setOut('mle', 'Enter some numbers.'); return; }
    var n = data.length, sum = data.reduce(function (p, q) { return p + q; }, 0), mean = sum / n;
    var theta, ll;
    if (model === 'bernoulli') { theta = mean; }
    else if (model === 'poisson') { theta = mean; }
    else if (model === 'exp') { theta = 1 / mean; }
    else { theta = Math.max.apply(null, data); }
    // log-likelihood at estimate
    if (model === 'bernoulli') ll = sum * Math.log(theta) + (n - sum) * Math.log(1 - theta);
    else if (model === 'poisson') ll = -n * theta + sum * Math.log(theta) - sumLogFact(data);
    else if (model === 'exp') ll = n * Math.log(theta) - theta * sum;
    else ll = -n * Math.log(theta);
    var names = { bernoulli: 'p', poisson: 'λ', exp: 'rate λ', uniform: 'β' };
    setOut('mle', 'model ' + model + ' · n = ' + n +
      '<br/>log-likelihood at estimate = ' + fmt(ll, 3) +
      '<br/><span class="big">' + names[model] + '_MLE = ' + fmt(theta, 4) + '</span>');
  };

  drawers.ci = function () {
    var xbar = +get('ciXbar'), s = +get('ciS'), n = +get('ciN'), conf = +get('ciConf');
    var cv = document.querySelector('[data-canvas="ci"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var alpha = 1 - conf / 100;
    var tcrit = tInv(1 - alpha / 2, n - 1);
    var margin = tcrit * s / Math.sqrt(n);
    var lo = xbar - margin, hi = xbar + margin;
    var xmin = xbar - 3.2 * margin, xmax = xbar + 3.2 * margin;
    var A = axis(ctx, w, h, xmin, xmax, 0, 1, pal);
    var yline = A.Y(0.5);
    ctx.strokeStyle = pal.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(A.X(xmin), yline); ctx.lineTo(A.X(xmax), yline); ctx.stroke();
    ctx.strokeStyle = pal.blue; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(A.X(lo), yline); ctx.lineTo(A.X(hi), yline); ctx.stroke();
    ctx.fillStyle = pal.blue;
    ctx.beginPath(); ctx.arc(A.X(lo), yline, 5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(A.X(hi), yline, 5, 0, 7); ctx.fill();
    ctx.fillStyle = pal.red; ctx.beginPath(); ctx.arc(A.X(xbar), yline, 5, 0, 7); ctx.fill();
    setOut('ci', 'confidence ' + conf + '% · t(' + (n - 1) + ', ' + fmt(1 - alpha / 2, 3) + ') = ' + fmt(tcrit, 3) +
      ' · margin = ' + fmt(margin, 3) +
      '<br/>CI = <span class="big">[' + fmt(lo, 3) + ', ' + fmt(hi, 3) + ']</span> · width = ' + fmt(hi - lo, 3));
  };

  drawers.test = function () {
    var mu0 = +get('tMu0'), xbar = +get('tXbar'), sig = +get('tSig'), n = +get('tN'), alpha = +get('tAlpha');
    var cv = document.querySelector('[data-canvas="test"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var se = sig / Math.sqrt(n);
    var z = (xbar - mu0) / se;
    var zc = normInv(1 - alpha / 2);
    var lo = -4, hi = 4;
    var ymax = normPdf(0) * 1.12;
    var A = axis(ctx, w, h, lo, hi, 0, ymax, pal);
    // shade rejection regions |z|>zc
    ctx.fillStyle = 'rgba(180,35,24,0.20)';
    ctx.beginPath(); ctx.moveTo(A.X(lo), A.Y(0));
    for (var x1 = lo; x1 <= -zc; x1 += (hi - lo) / 300) ctx.lineTo(A.X(x1), A.Y(normPdf(x1)));
    ctx.lineTo(A.X(-zc), A.Y(0)); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(A.X(zc), A.Y(0));
    for (var x2 = zc; x2 <= hi; x2 += (hi - lo) / 300) ctx.lineTo(A.X(x2), A.Y(normPdf(x2)));
    ctx.lineTo(A.X(hi), A.Y(0)); ctx.closePath(); ctx.fill();
    // curve
    ctx.strokeStyle = pal.blue; ctx.lineWidth = 2; ctx.beginPath();
    for (var x3 = lo; x3 <= hi; x3 += (hi - lo) / 300) { if (x3 === lo) ctx.moveTo(A.X(x3), A.Y(normPdf(x3))); else ctx.lineTo(A.X(x3), A.Y(normPdf(x3))); }
    ctx.stroke();
    // observed z
    var zc2 = Math.max(lo, Math.min(hi, z));
    ctx.strokeStyle = pal.ink; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(A.X(zc2), A.Y(0)); ctx.lineTo(A.X(zc2), A.Y(normPdf(zc2))); ctx.stroke(); ctx.setLineDash([]);
    var p = 2 * (1 - normCdf(Math.abs(z)));
    var reject = Math.abs(z) > zc;
    setOut('test', 'z = (x̄ − μ₀)/(σ/√n) = <span class="big">' + fmt(z, 3) + '</span> · critical ±' + fmt(zc, 3) +
      ' · p-value = <span class="big">' + fmt(p, 4) + '</span>' +
      '<br/>decision: <span class="big" style="color:' + (reject ? 'var(--red)' : 'var(--teal)') + '">' + (reject ? 'REJECT H₀' : 'do not reject H₀') + '</span> at α = ' + fmt(alpha, 3));
  };

  /* ---------------- DSA widgets (COMP2119) ---------------- */
  function drawArrow(ctx, x1, y1, x2, y2, pal) {
    ctx.strokeStyle = pal.muted; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var ang = Math.atan2(y2 - y1, x2 - x1), h = 7;
    ctx.fillStyle = pal.muted;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(ang - 0.4), y2 - h * Math.sin(ang - 0.4));
    ctx.lineTo(x2 - h * Math.cos(ang + 0.4), y2 - h * Math.sin(ang + 0.4));
    ctx.closePath(); ctx.fill();
  }

  drawers.recursion = function () {
    var n = Math.max(1, Math.min(12, +get('recN') || 5));
    var cv = document.querySelector('[data-canvas="recursion"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var top = 16, bot = h - 16, gap = (bot - top) / n, bh = Math.min(30, gap - 6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < n; i++) {
      var k = n - i, y = top + gap * i + gap / 2;
      ctx.fillStyle = i === n - 1 ? 'rgba(8,127,120,0.18)' : 'rgba(37,87,214,0.14)';
      ctx.strokeStyle = i === n - 1 ? pal.teal : pal.blue; ctx.lineWidth = 1.5;
      ctx.fillRect(w / 2 - 70, y - bh / 2, 140, bh);
      ctx.strokeRect(w / 2 - 70, y - bh / 2, 140, bh);
      ctx.fillStyle = pal.ink; ctx.font = '13px system-ui';
      ctx.fillText('f(' + k + ') = f(' + (k - 1) + ') + ' + k, w / 2, y);
      if (i < n - 1) drawArrow(ctx, w / 2, y + bh / 2, w / 2, y + gap - bh / 2, pal);
    }
    var vals = [];
    for (var k2 = 1; k2 <= n; k2++) vals.push(k2 * (k2 + 1) / 2);
    setOut('recursion', 'n = ' + n + ' · the chain has ' + n + ' calls, then unwinds:<br/>' +
      'T(1)=1, T(2)=3, … , T(' + n + ')=<span class="big">' + (n * (n + 1) / 2) + '</span>' +
      '<br/>each call returns to the one above it, so the final value is T(' + n + ')=n(n+1)/2.');
  };

  drawers.listviz = function () {
    var op = get('listOp') || 'access', idx = Math.max(1, Math.min(8, +get('listIdx') || 3));
    var cv = document.querySelector('[data-canvas="listviz"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var n = 8, cw = (w - 80) / n, y0 = 40, ch = 46;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '12px system-ui';
    for (var i = 0; i < n; i++) {
      var x = 40 + i * cw;
      ctx.fillStyle = (i + 1 === idx) ? 'rgba(180,35,24,0.16)' : 'rgba(37,87,214,0.10)';
      ctx.strokeStyle = (i + 1 === idx) ? pal.red : pal.blue; ctx.lineWidth = 1.4;
      ctx.fillRect(x + 3, y0, cw - 6, ch); ctx.strokeRect(x + 3, y0, cw - 6, ch);
      ctx.fillStyle = pal.ink; ctx.fillText('A[' + (i + 1) + ']', x + cw / 2, y0 + ch / 2);
    }
    ctx.fillStyle = pal.muted; ctx.textAlign = 'left';
    ctx.fillText('array (contiguous memory) — access A[i] is O(1)', 40, y0 - 14);
    var y1 = h - 70;
    for (var j = 0; j < n; j++) {
      var x2 = 40 + j * cw;
      ctx.fillStyle = (j + 1 === idx) ? 'rgba(180,35,24,0.16)' : 'rgba(8,127,120,0.10)';
      ctx.strokeStyle = (j + 1 === idx) ? pal.red : pal.teal; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x2 + cw / 2, y1, 16, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.ink; ctx.fillText('a' + (j + 1), x2 + cw / 2, y1);
      if (j < n - 1) drawArrow(ctx, x2 + cw / 2 + 16, y1, x2 + cw - 2, y1, pal);
    }
    ctx.fillStyle = pal.muted; ctx.textAlign = 'left';
    ctx.fillText('linked list (nodes + next pointers) — access by position is O(i)', 40, y1 - 30);
    var cost = op === 'access' ? 'array O(1) · linked O(i)=O(' + idx + ')'
      : op === 'insert' ? 'array O(n) shifting · linked O(1) at a known node'
      : 'array O(n) shifting · linked O(1) at a known node';
    setOut('listviz', 'operation = <span class="big">' + op + '</span> at index ' + idx +
      '<br/>' + cost + '<br/>arrays buy O(1) indexing; linked lists buy O(1) local splice.');
  };

  drawers.hashviz = function () {
    var keys = parseData(get('hashKeys'));
    var m = Math.max(2, Math.min(20, +get('hashM') || 7));
    var cv = document.querySelector('[data-canvas="hashviz"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    if (!keys.length) { setOut('hashviz', 'Enter some keys.'); return; }
    var slots = []; for (var s = 0; s < m; s++) slots.push([]);
    var lines = [];
    for (var i = 0; i < keys.length; i++) {
      var slot = ((keys[i] % m) + m) % m; slots[slot].push(keys[i]);
      lines.push(keys[i] + ' &rarr; ' + slot);
    }
    var colW = w / m, top = 24, rowH = 26;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '11px system-ui';
    for (var s2 = 0; s2 < m; s2++) {
      var x = s2 * colW;
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, top, colW - 4, h - top - 8);
      ctx.fillStyle = pal.muted; ctx.fillText('[' + s2 + ']', x + colW / 2, top + 12);
      for (var j = 0; j < slots[s2].length; j++) {
        var y = top + 30 + j * rowH;
        ctx.fillStyle = 'rgba(37,87,214,0.14)'; ctx.strokeStyle = pal.blue;
        ctx.beginPath(); ctx.arc(x + colW / 2, y, 11, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = pal.ink; ctx.fillText(String(slots[s2][j]), x + colW / 2, y);
      }
    }
    var chains = '';
    for (var s3 = 0; s3 < m; s3++) if (slots[s3].length) chains += '[' + s3 + ']: ' + slots[s3].join(' -> ') + '<br/>';
    setOut('hashviz', 'm = ' + m + ' · ' + keys.length + ' keys<br/>' + lines.join(' &nbsp;·&nbsp; ') +
      '<br/>chains:<br/>' + chains + 'load factor &alpha; = n/m = ' + fmt(keys.length / m, 3));
  };

  drawers.graphviz = function () {
    var algo = get('graphAlgo') || 'bfs';
    var adj = { 1: [2, 3], 2: [1, 4, 5], 3: [1, 6], 4: [2, 5], 5: [2, 4, 7], 6: [3, 8], 7: [5, 8], 8: [6, 7] };
    var order = [];
    if (algo === 'bfs') {
      var q = [1], seen = { 1: true };
      while (q.length) { var v = q.shift(); order.push(v); var nb = adj[v].slice().sort(function (a, b) { return a - b; }); for (var i = 0; i < nb.length; i++) if (!seen[nb[i]]) { seen[nb[i]] = true; q.push(nb[i]); } }
    } else {
      var st = [1], sn = { 1: true };
      while (st.length) { var u = st.pop(); order.push(u); var nb2 = adj[u].slice().sort(function (a, b) { return b - a; }); for (var j = 0; j < nb2.length; j++) if (!sn[nb2[j]]) { sn[nb2[j]] = true; st.push(nb2[j]); } }
    }
    var cv = document.querySelector('[data-canvas="graphviz"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    var pos = { 1: [0.5, 0.12], 2: [0.28, 0.32], 3: [0.72, 0.32], 4: [0.14, 0.58], 5: [0.42, 0.58], 6: [0.86, 0.58], 7: [0.28, 0.85], 8: [0.72, 0.85] };
    var rank = {}; for (var r = 0; r < order.length; r++) rank[order[r]] = r;
    var edges = [];
    for (var a in adj) for (var b = 0; b < adj[a].length; b++) { var to = adj[a][b]; if (+a < to) edges.push([+a, to]); }
    for (var e = 0; e < edges.length; e++) {
      var p1 = pos[edges[e][0]], p2 = pos[edges[e][1]];
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(p1[0] * w, p1[1] * h); ctx.lineTo(p2[0] * w, p2[1] * h); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '13px system-ui';
    for (var v2 in pos) {
      var idx = rank[v2], t = order.length > 1 ? idx / (order.length - 1) : 0;
      var col = 'rgba(37,87,214,' + (0.18 + 0.5 * t) + ')';
      ctx.fillStyle = col; ctx.strokeStyle = pal.blue; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(pos[v2][0] * w, pos[v2][1] * h, 17, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.ink; ctx.fillText(v2, pos[v2][0] * w, pos[v2][1] * h);
      ctx.fillStyle = pal.muted; ctx.font = '10px system-ui';
      ctx.fillText('#' + (idx + 1), pos[v2][0] * w, pos[v2][1] * h + 27);
      ctx.font = '13px system-ui';
    }
    setOut('graphviz', (algo === 'bfs' ? 'BFS (queue)' : 'DFS (stack)') + ' from vertex 1:<br/>order = <span class="big">' + order.join(', ') + '</span>' +
      '<br/>both are &Theta;(V+E) with adjacency lists.');
  };

  function bstInsert(root, key) {
    if (!root) return { key: key, left: null, right: null };
    if (key < root.key) root.left = bstInsert(root.left, key); else if (key > root.key) root.right = bstInsert(root.right, key);
    return root;
  }
  function bstInorder(root, acc) { if (!root) return; bstInorder(root.left, acc); acc.push(root.key); bstInorder(root.right, acc); }
  function bstHeight(root) { if (!root) return -1; return 1 + Math.max(bstHeight(root.left), bstHeight(root.right)); }

  drawers.bstviz = function () {
    var keys = parseData(get('bstSeq'));
    var cv = document.querySelector('[data-canvas="bstviz"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    if (!keys.length) { setOut('bstviz', 'Enter an insertion sequence.'); return; }
    var root = null; for (var i = 0; i < keys.length; i++) root = bstInsert(root, keys[i]);
    var inorder = []; bstInorder(root, inorder);
    var xmap = {}; for (var k = 0; k < inorder.length; k++) xmap[inorder[k]] = k;
    var n = inorder.length, margin = 30, top = 24, levelGap = (h - top - 20) / (bstHeight(root) + 1);
    function xy(node) { return [margin + (xmap[node.key] + 0.5) * (w - 2 * margin) / n, top + (bstHeight(root) - bstHeight(node)) * levelGap + 14]; }
    function draw(node) {
      if (!node) return;
      var p = xy(node);
      if (node.left) { var c = xy(node.left); ctx.strokeStyle = pal.line; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); draw(node.left); }
      if (node.right) { var d = xy(node.right); ctx.strokeStyle = pal.line; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(d[0], d[1]); ctx.stroke(); draw(node.right); }
      ctx.fillStyle = 'rgba(37,87,214,0.14)'; ctx.strokeStyle = pal.blue; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '12px system-ui';
      ctx.fillText(String(node.key), p[0], p[1]);
    }
    draw(root);
    setOut('bstviz', 'insertion: ' + keys.join(' ') + '<br/>inorder (sorted) = <span class="big">' + inorder.join(', ') + '</span>' +
      '<br/>height h = ' + bstHeight(root) + ' &nbsp;(balanced would be &Theta;(log n) = about ' + Math.ceil(Math.log2(n + 1) - 1) + ')' +
      (keys.every(function (v, i2) { return i2 === 0 || v > keys[i2 - 1]; }) ? '<br/>sorted input &rarr; the tree degenerated into a chain (h = n-1).' : ''));
  };

  function heapifyArr(a, i, n) {
    var r = i;
    while (r <= Math.floor(n / 2)) {
      var l = 2 * r, rr = 2 * r + 1, big = r;
      if (l <= n && a[l - 1] > a[big - 1]) big = l;
      if (rr <= n && a[rr - 1] > a[big - 1]) big = rr;
      if (big === r) break;
      var t = a[r - 1]; a[r - 1] = a[big - 1]; a[big - 1] = t; r = big;
    }
  }
  drawers.heapviz = function () {
    var arr = parseData(get('heapArr'));
    var cv = document.querySelector('[data-canvas="heapviz"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    if (arr.length < 2) { setOut('heapviz', 'Enter at least two numbers.'); return; }
    var a = arr.slice();
    for (var i = Math.floor(a.length / 2); i >= 1; i--) heapifyArr(a, i, a.length);
    var n = a.length, top = 24, levelGap = (h - top - 20) / (Math.floor(Math.log2(n)) + 1);
    function depth(j) { return Math.floor(Math.log2(j)); }
    function pos(j) {
      var d = depth(j), start = Math.pow(2, d), idxInLevel = j - start;
      var frac = (idxInLevel + 0.5) / start;
      return [frac * w, top + d * levelGap + 14];
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '12px system-ui';
    for (var j = 1; j <= n; j++) {
      var p = pos(j);
      if (j > 1) { var pp = pos(Math.floor(j / 2)); ctx.strokeStyle = pal.line; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
      ctx.fillStyle = 'rgba(8,127,120,0.14)'; ctx.strokeStyle = pal.teal; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.ink; ctx.fillText(String(a[j - 1]), p[0], p[1]);
    }
    var sorted = a.slice().sort(function (x, y) { return x - y; });
    setOut('heapviz', 'max-heap array = [' + a.join(', ') + '] (root A[1]=' + a[0] + ' is the max)<br/>' +
      'heap sort result = <span class="big">[' + sorted.join(', ') + ']</span><br/>' +
      'find-max O(1) · delete-max O(log n) · heap sort O(n log n).');
  };

  drawers.sortviz = function () {
    var algo = get('sortAlgo') || 'bubble';
    var n = Math.max(4, Math.min(24, +get('sortN') || 12));
    var cv = document.querySelector('[data-canvas="sortviz"]'); var P = prep(cv); if (!P) return;
    var pal = palette(), ctx = P.ctx, w = P.w, h = P.h;
    if (cv._sortTimer) { clearInterval(cv._sortTimer); cv._sortTimer = null; }
    var base = []; for (var i = 0; i < n; i++) base.push(Math.floor(Math.random() * 90) + 10);
    var frames = [base.slice()];
    var a = base.slice();
    function snap() { frames.push(a.slice()); }
    if (algo === 'bubble') {
      for (var p = n - 1; p >= 1; p--) for (var j = 0; j < p; j++) if (a[j] > a[j + 1]) { var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; snap(); }
    } else if (algo === 'insertion') {
      for (var ii = 1; ii < n; ii++) { var jj = ii; while (jj > 0 && a[jj - 1] > a[jj]) { var t2 = a[jj]; a[jj] = a[jj - 1]; a[jj - 1] = t2; jj--; snap(); } }
    } else {
      for (var s = n - 1; s >= 1; s--) { var mx = s; for (var j2 = 0; j2 < s; j2++) if (a[j2] > a[mx]) mx = j2; if (mx !== s) { var t3 = a[s]; a[s] = a[mx]; a[mx] = t3; snap(); } }
    }
    var total = frames.length, f = 0;
    function paint() {
      var cur = frames[f], bw = (w - 40) / n;
      ctx.clearRect(0, 0, w, h);
      for (var b = 0; b < n; b++) {
        var bh = (h - 40) * cur[b] / 100;
        ctx.fillStyle = 'rgba(37,87,214,0.55)'; ctx.fillRect(40 + b * bw + 1, h - 20 - bh, bw - 2, bh);
      }
      f++;
      if (f < total) { cv._sortTimer = setTimeout(paint, 25); }
      else { cv._sortTimer = null; }
    }
    paint();
    var info = { bubble: ['Bubble sort', 'O(n^2) worst', 'stable', 'in-place'], insertion: ['Insertion sort', 'O(n^2) worst', 'stable', 'in-place'], selection: ['Selection sort', 'O(n^2) worst', 'not stable', 'in-place'] }[algo];
    setOut('sortviz', '<span class="big">' + info[0] + '</span> · n = ' + n + ' · ' + info[1] + ' · ' + info[2] + ' · ' + info[3] +
      '<br/>the bars animate from the random start to sorted order.');
  };

  /* ---------------- Widget plumbing ---------------- */
  function get(name) {
    var el = document.querySelector('[data-bind="' + name + '"]');
    return el ? el.value : '';
  }
  function setOut(name, html) {
    var el = document.querySelector('[data-out="' + name + '"]');
    if (el) el.innerHTML = html;
  }
  function out(name, html) { setOut(name, html); }
  function parseData(str) {
    if (!str) return [];
    var parts = str.split(/[\s,;]+/).filter(Boolean);
    var nums = [];
    for (var i = 0; i < parts.length; i++) { var v = Number(parts[i]); if (isFinite(v)) nums.push(v); }
    return nums;
  }
  function countLE(sorted, x) { var c = 0; for (var i = 0; i < sorted.length; i++) { if (sorted[i] <= x) c++; else break; } return c; }
  function sumLogFact(data) { var s = 0; for (var i = 0; i < data.length; i++) s += logFact(data[i]); return s; }
  function logFact(n) { var r = 0; for (var i = 2; i <= n; i++) r += Math.log(i); return r; }
  function typeset() {
    if (window.MathJax && MathJax.typesetPromise) {
      MathJax.typesetPromise([document.querySelector('main')]).catch(function () {});
    }
  }

  function bindWidgets() {
    // range value labels
    var binds = document.querySelectorAll('[data-bind]');
    for (var i = 0; i < binds.length; i++) {
      (function (el) {
        var name = el.getAttribute('data-bind');
        var outEl = document.querySelector('[data-bind="' + name + 'Out"]');
        function upd() {
          if (outEl) {
            var v = el.value;
            if (name === 'ciConf') outEl.textContent = v + '%';
            else if (name === 'tAlpha') outEl.textContent = (+v).toFixed(3);
            else outEl.textContent = v;
          }
        }
        upd();
        el.addEventListener('input', function () {
          upd();
          var wname = el.getAttribute('data-widget-root');
          // find enclosing widget and redraw
          var root = el.closest('.widget');
          if (root) redrawWidget(root);
        });
      })(binds[i]);
    }
    var actions = document.querySelectorAll('[data-action]');
    for (var j = 0; j < actions.length; j++) {
      actions[j].addEventListener('click', function () {
        var root = this.closest('.widget');
        if (root) redrawWidget(root);
      });
    }
  }
  function redrawWidget(root) {
    var map = { normal: 'normal', empirical: 'empirical', histogram: 'histogram', mgf: 'mgf', clt: 'clt', mle: 'mle', ci: 'ci', test: 'test', recursion: 'recursion', listviz: 'listviz', hashviz: 'hashviz', graphviz: 'graphviz', bstviz: 'bstviz', heapviz: 'heapviz', sortviz: 'sortviz' };
    var key = null;
    for (var k in map) { if (root.querySelector('[data-canvas="' + k + '"]') || root.querySelector('[data-out="' + k + '"]')) { if (root.querySelector('[data-bind="mgfDist"]')) key = 'mgf'; else if (root.querySelector('[data-bind="mleModel"]')) key = 'mle'; else key = k; break; } }
    if (key && drawers[key]) drawers[key]();
  }
  function redrawAll() {
    var roots = document.querySelectorAll('.widget');
    for (var i = 0; i < roots.length; i++) redrawWidget(roots[i]);
  }
  function initWidgets() {
    bindWidgets();
    // initial draw of every widget
    var roots = document.querySelectorAll('.widget');
    for (var i = 0; i < roots.length; i++) {
      // only draw widgets in the active chapter to avoid heavy work; draw all is fine at this size
      redrawWidget(roots[i]);
    }
  }

  /* ---------------- Boot ---------------- */
  function boot() {
    initTheme();
    initNav();
    initSearch();
    initStatus();
    initWidgets();
    buildSearchIndex();
    typeset();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  window.addEventListener('load', function () { typeset(); });
})();