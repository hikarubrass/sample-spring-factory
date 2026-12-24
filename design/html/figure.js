/* 「3か所を測る」の図の中身。viewBox 560×590、1mm = 10.5 */
(function (root) {
  'use strict';
  var S = 10.5, BASE_Y = 500, X0 = 116, X1 = 356, TOP = BASE_Y - 40 * S;
  function f(x) { return Math.round(x * 100) / 100; }
  function arrow(x, y, dir) { /* dir: u d l r。先端が x,y */
    var p = { u: [-3.5, 10, 3.5, 10], d: [-3.5, -10, 3.5, -10], l: [10, -3.5, 10, 3.5], r: [-10, -3.5, -10, 3.5] }[dir];
    return '<path class="ar" d="M' + f(x) + ' ' + f(y) + 'l' + p[0] + ' ' + p[1] + 'L' + f(x + p[2]) + ' ' + f(y + p[3]) + 'Z"/>';
  }
  function weight(cx, y, on) {
    return '<g class="weight' + (on ? ' on' : '') + '"><path class="w-body" d="M' + (cx - 62) + ' ' + f(y - 6) + 'v-30q0-4 4-4h116q4 0 4 4v30z"/>' +
      '<path class="w-top" d="M' + (cx - 56) + ' ' + f(y - 34) + 'h112"/>' +
      '<path class="w-plate" d="M' + (cx - 90) + ' ' + f(y - 6) + 'h180v6h-180z"/></g>';
  }
  /* v: 選んだ寸法、t: 重さをのせた割合（0〜1。行きすぎて戻る間は1を少し超える） */
  function render(v, t) {
    var B = Spring.BASE, a = Spring.shrink(B), b = Spring.shrink(v), on = t > 0;
    var la = 40 - a.mm * t, lb = Math.max(40 - b.mm * t, v.Nt * v.d), ya = BASE_Y - la * S, yb = BASE_Y - lb * S, o = '';
    var h = v.Do / 2 * S, i, hang = on ? 0 : 20;
    o += '<path class="ref" d="M20 ' + TOP + 'H540"/>';
    o += '<path class="axis" d="M' + X0 + ' ' + (TOP - 14) + 'V' + (BASE_Y + 22) + 'M' + X1 + ' ' + (TOP - 14) + 'V' + (BASE_Y + 12) + '"/>';
    o += '<g transform="translate(' + X0 + ' ' + BASE_Y + ')">' + Spring.draw({ id: 'so', v: B, len: la, s: S, axis: 'y', look: 'line', ink: 1.2 }) + '</g>';
    o += '<g transform="translate(' + X1 + ' ' + BASE_Y + ')">' + Spring.draw({ id: 'sc', v: v, len: lb, s: S, axis: 'y', ink: 1.5 }) + '</g>';
    o += '<path class="floor" d="M20 ' + (BASE_Y + 1) + 'H540"/>';
    o += weight(X0, ya - hang, on) + weight(X1, yb - hang, on);
    /* 幅 */
    var y = BASE_Y + 24;
    o += '<g class="dim dim-w"><path d="M' + f(X1 - h) + ' ' + (BASE_Y + 6) + 'V' + (y + 6) + 'M' + f(X1 + h) + ' ' + (BASE_Y + 6) + 'V' + (y + 6) + 'M' + f(X1 - h) + ' ' + y + 'H' + f(X1 + h) + '"/>' +
      arrow(X1 - h, y, 'l') + arrow(X1 + h, y, 'r') + '<text x="' + f(X1 + h + 10) + '" y="' + (y + 6) + '">幅' + v.Do + 'mm</text></g>';
    /* 太さ。右の端に来る巻き（整数の巻き目）の上下にあてる */
    var low = lb < 14, n = low ? Math.floor(v.Nt / 3) : v.Nt / 2, yc = BASE_Y - Spring.axial(n, v, lb) * S, w = v.d * S, xr = X1 + h - w * .4, xd = X1 + 84 + 24;
    o += '<g class="dim dim-d"><path d="M' + f(xr) + ' ' + f(yc - w / 2) + 'H' + (xd + 6) + 'M' + f(xr) + ' ' + f(yc + w / 2) + 'H' + (xd + 6) +
      'M' + xd + ' ' + f(yc - w / 2 - 26) + 'V' + f(yc - w / 2) + 'M' + xd + ' ' + f(yc + w / 2) + 'V' + f(yc + w / 2 + 26) + '"/>' +
      arrow(xd, yc - w / 2, 'd') + arrow(xd, yc + w / 2, 'u') + '<text text-anchor="end" x="556" y="' + f(low ? yc - w / 2 - 34 : yc + w / 2 + 48) + '">太さ' + v.d.toFixed(1) + 'mm</text></g>';
    /* 巻き数。左の端に来る巻きごとに1本ずつ目盛り */
    var xn = X1 - 84 - 20, tick = '';
    for (i = 0; i < v.Nt; i++) tick += 'M' + (xn - 5) + ' ' + f(BASE_Y - Spring.axial(i + .5, v, lb) * S) + 'h10';
    o += '<g class="dim dim-n"><path d="M' + xn + ' ' + BASE_Y + 'V' + f(yb) + tick + '"/><text text-anchor="end" x="' + (xn - 10) + '" y="' + f(BASE_Y - lb * S / 2 + 6) + '">' + v.Nt + '巻き</text></g>';
    /* 縮んだ長さ */
    if (on) {
      o += '<g class="sink"><path d="M' + (X0 + 78) + ' ' + TOP + 'V' + f(ya) + 'M' + (X1 + 102) + ' ' + TOP + 'V' + f(yb) + '"/>' +
        '<text x="' + (X0 + 70) + '" y="' + (TOP - 10) + '">' + a.mm.toFixed(1) + 'mm</text>' +
        '<text x="' + (X1 + 98) + '" y="' + (TOP - 10) + '">' + b.mm.toFixed(1) + 'mm</text></g>';
    }
    o += '<g class="cap"><text x="' + X0 + '" y="574" text-anchor="middle">もとのばね</text><text x="' + X1 + '" y="574" text-anchor="middle" class="cap-main">選んだばね</text></g>';
    return o;
  }
  root.Figure = { render: render };
})(typeof window === 'undefined' ? globalThis : window);
