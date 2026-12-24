/* 「3か所を測る」の図の中身を作る。もとのばねと選んだばねを、同じ倍率で並べる。
   座標は index.html の <svg id="figure" viewBox="0 0 560 590"> に合わせてある。 */
globalThis.MeasureFigure = (() => {
  'use strict';

  const { BASE, FREE_LENGTH, solidLength, shrink, heightAt } = globalThis.SpringMath;
  const { draw } = globalThis.SpringDrawing;

  const SCALE = 10.5; // 1mm の大きさ
  const FLOOR = 500; // ばねを置く床の高さ
  const TOP = FLOOR - FREE_LENGTH * SCALE; // 重さをのせる前の、ばねの上の端
  const BASE_X = 116; // もとのばねの中心
  const PICK_X = 356; // 選んだばねの中心
  const WIDEST = 84; // いちばん太いばね（幅16mm）の半分。寸法線はこの外に置く
  const REST_GAP = 20; // のせる前の重さを、ばねから浮かせる高さ
  const MAX_STRETCH = 1.5; // 重さをおろした勢いで伸びる長さの上限（mm）。浮いた重さに届かせない

  const round = (x) => Math.round(x * 100) / 100;

  /* 寸法線の矢印。先が x,y に当たる */
  const ARROW = { up: [-3.5, 10, 3.5, 10], down: [-3.5, -10, 3.5, -10], left: [10, -3.5, 10, 3.5], right: [-10, -3.5, -10, 3.5] };
  function arrow(x, y, direction) {
    const [ax, ay, bx, by] = ARROW[direction];
    return `<path class="arrow" d="M${round(x)} ${round(y)}l${ax} ${ay}L${round(x + bx)} ${round(y + by)}Z"/>`;
  }

  /* 重さと、それを受ける板。bottom は板の下の高さ */
  function weight(x, bottom, isLoaded) {
    const y = round(bottom - 6);
    return (
      `<g class="weight${isLoaded ? ' is-loaded' : ''}">` +
      `<path class="weight-body" d="M${x - 62} ${y}v-30q0-4 4-4h116q4 0 4 4v30z"/>` +
      `<path class="weight-light" d="M${x - 56} ${round(bottom - 34)}h112"/>` +
      `<path class="weight-plate" d="M${x - 90} ${y}h180v6h-180z"/></g>`
    );
  }

  function widthDimension(size) {
    const y = FLOOR + 24;
    const left = round(PICK_X - (size.outer / 2) * SCALE);
    const right = round(PICK_X + (size.outer / 2) * SCALE);
    return (
      `<g class="dim dim-outer"><path d="M${left} ${FLOOR + 6}V${y + 6}M${right} ${FLOOR + 6}V${y + 6}M${left} ${y}H${right}"/>` +
      arrow(left, y, 'left') +
      arrow(right, y, 'right') +
      `<text x="${round(right + 10)}" y="${y + 6}">幅${size.outer}mm</text></g>`
    );
  }

  /* 太さは、右の端に来る巻き（整数の巻き目）の上下に当てる。
     ばねが短いときは、下の寸法と重ならないよう、文字を矢印の上に置く */
  function wireDimension(size, length) {
    const isShort = length < 14;
    const turn = isShort ? Math.floor(size.coils / 3) : size.coils / 2;
    const wire = size.wire * SCALE;
    const center = FLOOR - heightAt(turn, size, length) * SCALE;
    const above = center - wire / 2;
    const below = center + wire / 2;
    const start = round(PICK_X + (size.outer / 2) * SCALE - wire * 0.4);
    const x = PICK_X + WIDEST + 24;
    const textY = round(isShort ? above - 34 : below + 48);
    return (
      `<g class="dim dim-wire"><path d="M${start} ${round(above)}H${x + 6}M${start} ${round(below)}H${x + 6}` +
      `M${x} ${round(above - 26)}V${round(above)}M${x} ${round(below)}V${round(below + 26)}"/>` +
      arrow(x, above, 'down') +
      arrow(x, below, 'up') +
      `<text text-anchor="end" x="556" y="${textY}">太さ${size.wire.toFixed(1)}mm</text></g>`
    );
  }

  /* 左の端に来る巻きごとに、目盛りを1本。目盛りの数が巻き数になる */
  function coilDimension(size, length) {
    const x = PICK_X - WIDEST - 20;
    let ticks = '';
    for (let coil = 0; coil < size.coils; coil++) {
      ticks += `M${x - 5} ${round(FLOOR - heightAt(coil + 0.5, size, length) * SCALE)}h10`;
    }
    return (
      `<g class="dim dim-coils"><path d="M${x} ${FLOOR}V${round(FLOOR - length * SCALE)}${ticks}"/>` +
      `<text text-anchor="end" x="${x - 10}" y="${round(FLOOR - (length * SCALE) / 2 + 6)}">${size.coils}巻き</text></g>`
    );
  }

  function shrinkDimension(baseTop, pickTop, size) {
    const label = (x, value) => `<text x="${x}" y="${TOP - 10}">${value.mm.toFixed(1)}mm</text>`;
    return (
      `<g class="shrink"><path d="M${BASE_X + 78} ${TOP}V${round(baseTop)}M${PICK_X + 102} ${TOP}V${round(pickTop)}"/>` +
      label(BASE_X + 70, shrink(BASE)) +
      label(PICK_X + 98, shrink(size)) +
      '</g>'
    );
  }

  /* 縮む途中の長さ。progress は 0 が重さなし、1 が縮み終わり。勢いで少し行きすぎる */
  function lengthAt(size, progress) {
    const length = FREE_LENGTH - shrink(size).mm * progress;
    return Math.min(Math.max(length, solidLength(size)), FREE_LENGTH + MAX_STRETCH);
  }

  /* isLoaded は、重さがばねにのっているか。のっていないときは、上に浮かせてかく */
  function render(size, progress, isLoaded) {
    const baseLength = lengthAt(BASE, progress);
    const pickLength = lengthAt(size, progress);
    const baseTop = FLOOR - baseLength * SCALE;
    const pickTop = FLOOR - pickLength * SCALE;
    const plateAt = (springTop) => (isLoaded ? springTop : TOP - REST_GAP);
    const place = (x, drawing) => `<g transform="translate(${x} ${FLOOR})">${drawing}</g>`;

    return (
      `<path class="free-line" d="M20 ${TOP}H540"/>` +
      `<path class="axis" d="M${BASE_X} ${TOP - 14}V${FLOOR + 22}M${PICK_X} ${TOP - 14}V${FLOOR + 12}"/>` +
      place(BASE_X, draw({ id: 'base', size: BASE, length: baseLength, scale: SCALE, look: 'line', outline: 1.2 })) +
      place(PICK_X, draw({ id: 'pick', size, length: pickLength, scale: SCALE, outline: 1.5 })) +
      `<path class="floor" d="M20 ${FLOOR + 1}H540"/>` +
      weight(BASE_X, plateAt(baseTop), isLoaded) +
      weight(PICK_X, plateAt(pickTop), isLoaded) +
      widthDimension(size) +
      wireDimension(size, pickLength) +
      coilDimension(size, pickLength) +
      (isLoaded ? shrinkDimension(baseTop, pickTop, size) : '') +
      `<g class="caption"><text x="${BASE_X}" y="574" text-anchor="middle">もとのばね</text>` +
      `<text class="caption-main" x="${PICK_X}" y="574" text-anchor="middle">選んだばね</text></g>`
    );
  }

  return { render };
})();
