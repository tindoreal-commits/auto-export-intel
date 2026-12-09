/* 轻量图表：全部输出 SVG / HTML 字符串，无第三方依赖 */
(function () {
  'use strict';
  const UI = window.UI = window.UI || {};
  const esc = (s) => window.AEI.esc(s);
  const fmt = (n) => window.AEI.fmtNum(n);

  function niceMax(value) {
    if (!value) return 1;
    const exp = Math.pow(10, Math.floor(Math.log10(value)));
    const base = value / exp;
    const step = base <= 1.2 ? 1.2 : base <= 2 ? 2 : base <= 2.5 ? 2.5 : base <= 5 ? 5 : 10;
    return step * exp;
  }

  UI.barChart = function (labels, values, opts) {
    const o = Object.assign({ height: 220, color: 'var(--accent)', unit: '', showValues: true, highlightLast: true, name: '' }, opts);
    const W = 720, H = o.height, padL = 44, padR = 12, padT = 18, padB = 30;
    const max = niceMax(Math.max.apply(null, values.concat([1])));
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const step = innerW / Math.max(values.length, 1);
    const bw = Math.min(38, step * 0.56);
    let bars = '';
    let grid = '';
    for (let i = 0; i <= 3; i += 1) {
      const y = padT + (innerH / 3) * i;
      const v = max - (max / 3) * i;
      grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" class="grid"/>';
      grid += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" class="axis" text-anchor="end">' + fmt(Math.round(v * 10) / 10) + '</text>';
    }
    values.forEach((v, i) => {
      const h = Math.max(2, (v / max) * innerH);
      const x = padL + step * i + (step - bw) / 2;
      const y = padT + innerH - h;
      const isLast = i === values.length - 1;
      const fill = o.color;
      const opacity = isLast && o.highlightLast ? 1 : 0.55;
      bars += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + fill + '" opacity="' + opacity + '"><title>' + esc(labels[i]) + '：' + fmt(v) + ' ' + esc(o.unit) + '</title></rect>';
      if (o.showValues && (values.length <= 12 || isLast)) {
        bars += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" class="val" text-anchor="middle">' + fmt(v) + '</text>';
      }
      bars += '<text x="' + (padL + step * i + step / 2).toFixed(1) + '" y="' + (H - 9) + '" class="axis" text-anchor="middle">' + esc(labels[i]) + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.name || '柱状图') + '">' + grid + bars + '</svg>';
  };

  UI.comboChart = function (labels, bars, line, opts) {
    const o = Object.assign({ height: 240, barColor: 'var(--accent)', lineColor: 'var(--green)', barName: '', lineName: '', unit: '' }, opts);
    const W = 720, H = o.height, padL = 44, padR = 44, padT = 20, padB = 32;
    const maxBar = niceMax(Math.max.apply(null, bars.concat(line).concat([1])));
    const maxLine = maxBar;
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const step = innerW / Math.max(bars.length, 1);
    const bw = Math.min(34, step * 0.5);
    let out = '';
    for (let i = 0; i <= 3; i += 1) {
      const y = padT + (innerH / 3) * i;
      out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" class="grid"/>';
      out += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" class="axis" text-anchor="end">' + fmt(Math.round((maxBar - (maxBar / 3) * i) * 10) / 10) + '</text>';
    }
    bars.forEach((v, i) => {
      const h = Math.max(2, (v / maxBar) * innerH);
      const x = padL + step * i + (step - bw) / 2;
      const y = padT + innerH - h;
      out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + o.barColor + '" opacity="0.55"><title>' + esc(labels[i]) + ' 出口 ' + fmt(v) + ' 万辆</title></rect>';
      out += '<text x="' + (padL + step * i + step / 2).toFixed(1) + '" y="' + (H - 10) + '" class="axis" text-anchor="middle">' + esc(labels[i]) + '</text>';
    });
    const pts = line.map((v, i) => {
      const x = padL + step * i + step / 2;
      const y = padT + innerH - (v / maxLine) * innerH;
      return [x, y];
    });
    out += '<polyline points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="none" stroke="' + o.lineColor + '" stroke-width="2.4" stroke-linejoin="round"/>';
    pts.forEach((p, i) => {
      out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4" fill="var(--panel)" stroke="' + o.lineColor + '" stroke-width="2"><title>' + esc(labels[i]) + ' 新能源 ' + fmt(line[i]) + ' 万辆</title></circle>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">' + out + '</svg>' +
      '<div class="legend"><span><i style="background:' + o.barColor + ';opacity:.55"></i>' + esc(o.barName) + '</span><span><i style="background:' + o.lineColor + '"></i>' + esc(o.lineName) + '</span></div>';
  };

  UI.lineChart = function (labels, series, opts) {
    const o = Object.assign({ height: 200, unit: '' }, opts);
    const W = 720, H = o.height, padL = 44, padR = 16, padT = 16, padB = 28;
    const all = series.reduce((a, s) => a.concat(s.values), []);
    const max = niceMax(Math.max.apply(null, all.concat([1])));
    const innerW = W - padL - padR, innerH = H - padT - padB;
    const step = innerW / Math.max(labels.length - 1, 1);
    let out = '';
    for (let i = 0; i <= 3; i += 1) {
      const y = padT + (innerH / 3) * i;
      out += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" class="grid"/>';
      out += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" class="axis" text-anchor="end">' + fmt(Math.round((max - (max / 3) * i) / 100) / 10) + 'k</text>';
    }
    series.forEach((s) => {
      const pts = s.values.map((v, i) => [padL + step * i, padT + innerH - (v / max) * innerH]);
      out += '<polyline points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" opacity="0.9"/>';
    });
    const tick = Math.ceil(labels.length / 8);
    labels.forEach((l, i) => {
      if (i % tick !== 0 && i !== labels.length - 1) return;
      out += '<text x="' + (padL + step * i).toFixed(1) + '" y="' + (H - 8) + '" class="axis" text-anchor="middle">' + esc(String(l).slice(5)) + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">' + out + '</svg>' +
      '<div class="legend">' + series.map((s) => '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>').join('') + '</div>';
  };

  UI.donut = function (items, opts) {
    const o = Object.assign({ size: 180, thickness: 22 }, opts);
    const total = items.reduce((a, b) => a + b.value, 0) || 1;
    const r = (o.size - o.thickness) / 2;
    const c = 2 * Math.PI * r;
    let offset = 0;
    let circles = '';
    items.forEach((it) => {
      const len = (it.value / total) * c;
      circles += '<circle cx="' + o.size / 2 + '" cy="' + o.size / 2 + '" r="' + r + '" fill="none" stroke="' + it.color + '" stroke-width="' + o.thickness + '" stroke-dasharray="' + (len - 2).toFixed(2) + ' ' + (c - len + 2).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + o.size / 2 + ' ' + o.size / 2 + ')" stroke-linecap="butt"><title>' + esc(it.name) + '：' + it.value + '%</title></circle>';
      offset += len;
    });
    return '<svg class="donut" viewBox="0 0 ' + o.size + ' ' + o.size + '" style="width:' + o.size + 'px;height:' + o.size + 'px">' + circles +
      '<text x="50%" y="47%" text-anchor="middle" class="donut-main">' + Math.round(total) + '%</text>' +
      '<text x="50%" y="60%" text-anchor="middle" class="donut-sub">动力结构</text></svg>';
  };

  UI.sparkline = function (values, opts) {
    const o = Object.assign({ width: 120, height: 32, color: 'var(--accent)' }, opts);
    const max = Math.max.apply(null, values.concat([1]));
    const min = Math.min.apply(null, values.concat([0]));
    const span = max - min || 1;
    const pts = values.map((v, i) => [
      (i / Math.max(values.length - 1, 1)) * o.width,
      o.height - 3 - ((v - min) / span) * (o.height - 6)
    ]);
    return '<svg class="spark" viewBox="0 0 ' + o.width + ' ' + o.height + '" style="width:' + o.width + 'px;height:' + o.height + 'px"><polyline points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="none" stroke="' + o.color + '" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  };

  UI.hBars = function (items, opts) {
    const o = Object.assign({ unit: '', max: null }, opts);
    const max = o.max || Math.max.apply(null, items.map((i) => i.value).concat([1]));
    return '<div class="hbars">' + items.map((it) => {
      const w = Math.max(2, (it.value / max) * 100);
      return '<div class="hbar"><div class="hbar-label">' + esc(it.name) + '</div>' +
        '<div class="hbar-track"><span style="width:' + w.toFixed(1) + '%;background:' + (it.color || 'var(--accent)') + '"></span></div>' +
        '<div class="hbar-value">' + fmt(it.value) + esc(o.unit) + '</div></div>';
    }).join('') + '</div>';
  };
})();
