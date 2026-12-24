/* 押しばねの図を描く。計算の説明は design-guide.md「ばねの描き方」 */
(function (root) {
  'use strict';
  var BASE = { d: 1.0, Do: 12, Nt: 8 }, LEN = 40;

  /* かたさの倍率（もとのばね = 1） */
  function ratio(v) {
    return Math.pow(v.d, 4) * Math.pow(11 / (v.Do - v.d), 3) * (6 / (v.Nt - 2));
  }
  /* 同じ重さでの縮み（mm）。縮みきる長さ Nt×d で止める */
  function shrink(v) {
    var want = 3 / ratio(v), max = LEN - v.Nt * v.d;
    return { mm: Math.min(want, max), solid: want > max };
  }
  function ratioText(v) {
    if (v.d === BASE.d && v.Do === BASE.Do && v.Nt === BASE.Nt) return 'もとと同じ';
    var k = ratio(v);
    return '約' + (k >= 10 ? k.toFixed(0) : k >= 1 ? k.toFixed(1) : k.toFixed(2)) + '倍';
  }
  /* n 巻き目の、軸方向の位置（mm）。両端の1巻きは線どうしが接し、残りを等分する */
  function axial(n, v, len) {
    if (n <= 1) return n * v.d;
    if (n >= v.Nt - 1) return len - (v.Nt - n) * v.d;
    return v.d + (n - 1) * (len - 2 * v.d) / (v.Nt - 2);
  }
  function f(x) { return Math.round(x * 100) / 100; }

  /* o: id, v{d,Do,Nt}, len(mm), s(1mmの大きさ), axis('x'|'y'), look('steel'|'line'),
        from,to(巻きの範囲), cutFrom,cutTo(折れ口があるか), ink(輪郭の太さ), shadow */
  function draw(o) {
    var v = o.v, s = o.s, len = o.len == null ? LEN : o.len, R = (v.Do - v.d) / 2, w = v.d * s;
    var from = o.from || 0, to = o.to == null ? v.Nt : o.to, X = o.axis === 'x';
    var ink = o.ink || 1.5, steel = o.look !== 'line', id = o.id, h = v.Do / 2 * s;
    function pt(n, off) {
      var a = axial(n, v, len) * s + (off || 0) * w, r = R * Math.cos(2 * Math.PI * n) * s;
      return X ? [a, -r] : [r, -a];
    }
    function path(a, b, off) {
      var N = Math.max(3, Math.ceil((b - a) * 44)), q = [];
      for (var i = 0; i <= N; i++) { var p = pt(a + (b - a) * i / N, off); q.push(f(p[0]) + ' ' + f(p[1])); }
      return 'M' + q.join('L');
    }
    function st(d, width, color, cap) {
      return '<path d="' + d + '" stroke="' + color + '" stroke-width="' + f(Math.max(width, .4)) + '" stroke-linecap="' + cap + '"/>';
    }
    /* 半巻きずつに分ける。前半（0〜0.5）が手前、後半が奥 */
    var front = [], back = [];
    for (var k = Math.floor(from * 2); k < to * 2; k++) {
      var a = Math.max(k / 2, from), b = Math.min((k + 1) / 2, to);
      if (b - a > .001) (k % 2 ? back : front).push([a, b, (o.cutFrom && a === from) || (o.cutTo && b === to)]);
    }
    /* 光の側。横向きは左、縦向きは上 */
    var L = X ? -1 : 1, out = '', sh = '';
    function strand(g, isFront) {
      var a = g[0], b = g[1], cap = g[2] ? 'butt' : 'round', p = path(a, b), t = '';
      if (g[2]) { /* 折れ口の反対側だけ、少し重ねて継ぎ目を消す */
        if (o.cutTo && b === to) p = path(Math.max(a - .012, 0), b); else p = path(a, b + .012);
      }
      if (!steel) {
        return st(p, w, isFront ? 'var(--steel-line)' : 'var(--steel-line-back)', cap) +
          st(p, w - ink * 2, 'var(--sheet)', cap);
      }
      t += st(p, w, 'var(--steel-edge)', cap);
      t += st(p, w - (isFront ? ink * 2 : ink * 1.5), 'url(#' + id + (isFront ? 'f' : 'b') + ')', cap);
      var m = (b - a) * .1, a2 = a + m, b2 = b - m;
      if (isFront) {
        t += st(path(a2, b2, .13 * L), w * .5, 'url(#' + id + 'm)', 'round');
        t += st(path(a2 + m, b2 - m, .2 * L), w * .16, 'url(#' + id + 'h)', 'round');
      } else t += st(path(a2 + m, b2 - m, .16 * L), w * .2, 'url(#' + id + 'g)', 'round');
      return t;
    }
    back.forEach(function (g) { out += strand(g, false); });
    front.forEach(function (g) { out += strand(g, true); });
    /* 手前から奥へ回りこむ所の輪郭を消して、1本の針金につなげる */
    if (steel) front.forEach(function (g) {
      [[g[0], -1], [g[1], 1]].forEach(function (j) {
        var n = j[0], dir = j[1], m = n, L0 = 0, a = pt(n), b;
        if (n * 2 % 1 || n <= from || n >= to) return;
        while (L0 < w * (n <= 1 || n >= v.Nt - 1 ? .3 : .62) && Math.abs(m - n) < .12) { m += dir * .004; b = pt(m); L0 += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }
        out += st(path(Math.min(n - dir * .01, m), Math.max(n - dir * .01, m)), w - ink * 2, 'url(#' + id + 'b)', 'butt');
      });
    });
    if (o.shadow) {
      sh = '<path d="' + path(from, to) + '" stroke="var(--steel-edge)" stroke-opacity=".3" stroke-width="' + f(w) +
        '" transform="translate(' + (X ? f(w * .5) + ' ' + f(w) : f(w) + ' ' + f(w * .5)) + ')" filter="url(#' + id + 's)"/>';
    }
    /* 平らにけずった端 */
    var A0 = 0, A1 = len * s, c = 200, box, ends = '';
    var lo = o.cutFrom ? -c : A0, hi = o.cutTo ? A1 + c : A1, e = steel ? 'var(--steel-edge)' : 'var(--steel-line)';
    box = X ? [lo, -h - c, hi - lo, 2 * h + 2 * c] : [-h - c, -hi, 2 * h + 2 * c, hi - lo];
    function face(A) {
      var r0 = R * s, hh = h - ink / 2; /* 端の針金は、巻き始めの側だけ外側まで届く */
      return '<path stroke-width="' + ink + '" stroke="' + e + '" d="' + (X ? 'M' + f(A) + ' ' + f(-hh) + 'V' + f(r0) : 'M' + f(-r0) + ' ' + f(-A) + 'H' + f(hh)) + '"/>';
    }
    if (!o.cutFrom) ends += face(ink / 2);
    if (!o.cutTo) ends += face(A1 - ink / 2);
    /* 折れ口。線に直角な断面を、だ円とぎざぎざの線で見せる */
    function crack(n, dir) {
      var p = pt(n), q = pt(n - .01 * dir), an = Math.atan2(p[1] - q[1], p[0] - q[0]) * 180 / Math.PI, r = w / 2 - ink / 2;
      return '<g transform="translate(' + f(p[0]) + ' ' + f(p[1]) + ') rotate(' + f(an) + ')">' +
        '<path d="M0 ' + f(-r) + 'L' + f(r * .5) + ' ' + f(-r * .62) + 'L' + f(r * .34) + ' ' + f(-r * .2) + 'L' + f(r * .85) + ' ' + f(r * .22) +
        'L' + f(r * .42) + ' ' + f(r * .7) + 'L0 ' + f(r) + 'Q' + f(-r * .5) + ' 0 0 ' + f(-r) + 'Z" fill="var(--steel-cut)" stroke="var(--steel-edge)" stroke-width="' + ink + '" stroke-linejoin="round"/>' +
        '<path d="M' + f(r * .02) + ' ' + f(-r * .5) + 'L' + f(r * .22) + ' ' + f(r * .1) + 'L' + f(r * .06) + ' ' + f(r * .55) + '" stroke="var(--steel-3)" stroke-width="' + f(ink * .7) + '"/></g>';
    }
    if (o.cutFrom) ends += crack(from, -1);
    if (o.cutTo) ends += crack(to, 1);

    /* 奥と手前の色は、上下の端で同じ色にそろえる。そうしないと継ぎ目が見える */
    function grad(k, stops) {
      return '<linearGradient id="' + id + k + '" gradientUnits="userSpaceOnUse" ' +
        (X ? 'x1="0" x2="0" y1="' + f(-h) + '" y2="' + f(h) + '"' : 'y1="0" y2="0" x1="' + f(-h) + '" x2="' + f(h) + '"') + '>' +
        stops.map(function (t) { return '<stop offset="' + t[0] + '" style="stop-color:var(--steel-' + t[1] + ')"' + (t[2] == null ? '' : ' stop-opacity="' + t[2] + '"') + '/>'; }).join('') + '</linearGradient>';
    }
    var defs = '<defs><clipPath id="' + id + 'c"><rect x="' + f(box[0]) + '" y="' + f(box[1]) + '" width="' + f(box[2]) + '" height="' + f(box[3]) + '"/></clipPath>';
    var P = f(Math.min(w * 1.2 / (2 * h), .3)), Q = f(1 - P); /* 折り返しの色を平らにする幅 */
    if (steel) defs += grad('f', [[0, 3], [P, 3], [P + .16, 2], [.6, 2], [Q, 4], [1, 4]]) +
      grad('b', [[0, 3], [P, 3], [P + .14, 4], [Math.min(.72, Q - .05), 5], [Q, 4], [1, 4]]) +
      grad('m', [[P, 1, 0], [P + .14, 1, .9], [.6, 1, .75], [Q, 1, 0]]) + grad('h', [[P, 0, 0], [P + .16, 0, 1], [.6, 0, .9], [Q, 0, 0]]) +
      grad('g', [[P, 2, 0], [.35, 2, .5], [.65, 2, .3], [Q, 2, 0]]);
    if (o.shadow) defs += '<filter id="' + id + 's" x="-10%" y="-20%" width="120%" height="150%"><feGaussianBlur stdDeviation="' + f(w * .3) + '"/></filter>';
    defs += '</defs>';
    return defs + '<g fill="none" stroke-linejoin="round">' + sh + '<g clip-path="url(#' + id + 'c)">' + out + '</g>' + ends + '</g>';
  }

  root.Spring = { BASE: BASE, LEN: LEN, ratio: ratio, ratioText: ratioText, shrink: shrink, axial: axial, draw: draw };
})(typeof window === 'undefined' ? globalThis : window);
