/* 押しばねを真横から見た絵を、SVG の文字列で作る。
   絵は全部 SpringMath の寸法から計算する。太さや幅だけを、見ばえのために変えない。

   描く順番:
   1. 1本の針金を半巻きずつに分け、奥の半巻き → 手前の半巻きの順に重ねる
   2. 手前から奥へ折り返す所の輪郭を消し、1本の針金につなげる
   3. 平らにけずった端と、折れ口をかく */
globalThis.SpringDrawing = (() => {
  'use strict';

  const { FREE_LENGTH, centerWidth, heightAt } = globalThis.SpringMath;
  const STEPS_PER_COIL = 44; // 1巻きを何本の直線でかくか
  const EDGE = 'var(--steel-edge)';

  const round = (x) => Math.round(x * 100) / 100;
  const stroke = (d, width, color, cap) =>
    `<path d="${d}" stroke="${color}" stroke-width="${round(Math.max(width, 0.4))}" stroke-linecap="${cap}"/>`;

  /* options
     id       図ごとにちがう名前。グラデーションの名前に使う
     size     { wire, outer, coils }
     scale    1mm の大きさ
     length   今の長さ（mm）
     axis     'y' 縦に立てる / 'x' 横に寝かせる
     look     'steel' 鋼 / 'line' 白い線の図
     outline  輪郭の太さ
     from,to  かく巻きの範囲。折れたばねを分けてかくときに使う
     brokenStart, brokenEnd  その端が折れ口か
     shadow   影を付けるか */
  function draw(options) {
    const {
      id,
      size,
      scale,
      length = FREE_LENGTH,
      axis = 'y',
      look = 'steel',
      outline = 1.5,
      from = 0,
      to = size.coils,
      brokenStart = false,
      brokenEnd = false,
      shadow = false,
    } = options;

    const lying = axis === 'x';
    const isSteel = look === 'steel';
    const radius = (centerWidth(size) / 2) * scale;
    const halfWidth = (size.outer / 2) * scale;
    const wire = size.wire * scale;
    const paint = (name) => `url(#${id}${name})`;

    /* turn 巻き目の線の中心。shift は、光を軸の方向へずらす量（線の太さが 1） */
    function point(turn, shift = 0) {
      const along = heightAt(turn, size, length) * scale + shift * wire;
      const across = radius * Math.cos(2 * Math.PI * turn);
      return lying ? [along, -across] : [across, -along];
    }

    function wirePath(start, end, shift = 0) {
      const steps = Math.max(3, Math.ceil((end - start) * STEPS_PER_COIL));
      const points = [];
      for (let i = 0; i <= steps; i++) {
        const [x, y] = point(start + ((end - start) * i) / steps, shift);
        points.push(`${round(x)} ${round(y)}`);
      }
      return `M${points.join('L')}`;
    }

    /* ---- 半巻きずつに分ける。小数が 0〜0.5 は手前、0.5〜1 は奥 ---- */
    const front = [];
    const back = [];
    for (let half = Math.floor(from * 2); half < to * 2; half++) {
      const start = Math.max(half / 2, from);
      const end = Math.min((half + 1) / 2, to);
      if (end - start <= 0.001) continue;
      const atBreakStart = brokenStart && start === from;
      const atBreakEnd = brokenEnd && end === to;
      (half % 2 ? back : front).push({ start, end, atBreakStart, atBreakEnd });
    }

    const lightSide = lying ? -1 : 1; // 光が当たる側。横は左、縦は上

    function strand({ start, end, atBreakStart, atBreakEnd }, isFront) {
      const isBroken = atBreakStart || atBreakEnd;
      const cap = isBroken ? 'butt' : 'round';
      let body = wirePath(start, end);
      // 折れ口の反対側だけを少し伸ばし、となりの半巻きとの継ぎ目を消す
      if (atBreakEnd) body = wirePath(Math.max(start - 0.012, 0), end);
      else if (atBreakStart) body = wirePath(start, end + 0.012);

      if (!isSteel) {
        return (
          stroke(body, wire, isFront ? 'var(--steel-line)' : 'var(--steel-line-back)', cap) +
          stroke(body, wire - outline * 2, 'var(--sheet)', cap)
        );
      }

      const inset = (end - start) * 0.1;
      const light = (ends, shift, width, name) =>
        stroke(
          wirePath(start + inset * ends, end - inset * ends, shift * lightSide),
          wire * width,
          paint(name),
          'round',
        );
      const base =
        stroke(body, wire, EDGE, cap) +
        stroke(body, wire - outline * (isFront ? 2 : 1.5), paint(isFront ? 'f' : 'b'), cap);
      return isFront
        ? base + light(1, 0.13, 0.5, 'm') + light(2, 0.2, 0.16, 'h')
        : base + light(2, 0.16, 0.2, 'g');
    }

    /* ---- 折り返しに残る輪郭を、地の色を短く重ねて消す ---- */
    function joint(turn, direction) {
      const isInside = turn > from && turn < to;
      if ((turn * 2) % 1 || !isInside) return '';
      const isEndCoil = turn <= 1 || turn >= size.coils - 1;
      const wanted = wire * (isEndCoil ? 0.3 : 0.62);
      let reach = turn;
      let drawn = 0;
      let last = point(turn);
      while (drawn < wanted && Math.abs(reach - turn) < 0.12) {
        reach += direction * 0.004;
        const next = point(reach);
        drawn += Math.hypot(next[0] - last[0], next[1] - last[1]);
        last = next;
      }
      const overlap = turn - direction * 0.01;
      return stroke(
        wirePath(Math.min(overlap, reach), Math.max(overlap, reach)),
        wire - outline * 2,
        paint('b'),
        'butt',
      );
    }

    /* ---- 端 ---- */
    /* 平らにけずった端。針金は、巻き始めの側だけ外側まで届く */
    function flatEnd(at) {
      const outer = round(halfWidth - outline / 2);
      const inner = round(radius);
      const d = lying ? `M${round(at)} ${-outer}V${inner}` : `M${-inner} ${round(-at)}H${outer}`;
      return `<path stroke-width="${outline}" stroke="${isSteel ? EDGE : 'var(--steel-line)'}" d="${d}"/>`;
    }

    /* 折れ口。線に直角な断面を、だ円とぎざぎざの線で見せる */
    function brokenFace(turn, direction) {
      const [x, y] = point(turn);
      const [px, py] = point(turn - 0.01 * direction);
      const angle = (Math.atan2(y - py, x - px) * 180) / Math.PI;
      const r = wire / 2 - outline / 2;
      const at = (a, b) => `${round(a * r)} ${round(b * r)}`;
      const jagged = [at(0.5, -0.62), at(0.34, -0.2), at(0.85, 0.22), at(0.42, 0.7), at(0, 1)];
      const crack = [at(0.02, -0.5), at(0.22, 0.1), at(0.06, 0.55)];
      return (
        `<g transform="translate(${round(x)} ${round(y)}) rotate(${round(angle)})">` +
        `<path d="M${at(0, -1)}L${jagged.join('L')}Q${at(-0.5, 0)} ${at(0, -1)}Z" fill="var(--steel-cut)" stroke="${EDGE}" stroke-width="${outline}" stroke-linejoin="round"/>` +
        `<path d="M${crack.join('L')}" stroke="var(--steel-3)" stroke-width="${round(outline * 0.7)}"/></g>`
      );
    }

    /* ---- 色 ---- */
    /* stops は [位置, 鋼の色の番号, すけ具合]。軸に直角な向きに色を変える */
    function gradient(name, stops) {
      const direction = lying
        ? `x1="0" x2="0" y1="${round(-halfWidth)}" y2="${round(halfWidth)}"`
        : `y1="0" y2="0" x1="${round(-halfWidth)}" x2="${round(halfWidth)}"`;
      const colors = stops.map(([offset, steel, opacity]) => {
        const alpha = opacity === undefined ? '' : ` stop-opacity="${opacity}"`;
        return `<stop offset="${offset}" style="stop-color:var(--steel-${steel})"${alpha}/>`;
      });
      return `<linearGradient id="${id}${name}" gradientUnits="userSpaceOnUse" ${direction}>${colors.join('')}</linearGradient>`;
    }

    /* 手前と奥は、両はし（0〜near と far〜1）の色を同じにする。ちがうと折り返しに継ぎ目が見える */
    function steelGradients() {
      const near = round(Math.min((wire * 1.2) / (2 * halfWidth), 0.3));
      const far = round(1 - near);
      return (
        gradient('f', [[0, 3], [near, 3], [near + 0.16, 2], [0.6, 2], [far, 4], [1, 4]]) +
        gradient('b', [[0, 3], [near, 3], [near + 0.14, 4], [Math.min(0.72, far - 0.05), 5], [far, 4], [1, 4]]) +
        gradient('m', [[near, 1, 0], [near + 0.14, 1, 0.9], [0.6, 1, 0.75], [far, 1, 0]]) +
        gradient('h', [[near, 0, 0], [near + 0.16, 0, 1], [0.6, 0, 0.9], [far, 0, 0]]) +
        gradient('g', [[near, 2, 0], [0.35, 2, 0.5], [0.65, 2, 0.3], [far, 2, 0]])
      );
    }

    /* 平らな端で切り取る枠。折れ口の側は切らない */
    function clip() {
      const room = 200;
      const top = length * scale;
      const low = brokenStart ? -room : 0;
      const high = brokenEnd ? top + room : top;
      const across = [-halfWidth - room, 2 * halfWidth + 2 * room];
      const [x, y, width, height] = lying
        ? [low, across[0], high - low, across[1]]
        : [across[0], -high, across[1], high - low];
      return `<clipPath id="${id}c"><rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}"/></clipPath>`;
    }

    /* ---- まとめる ---- */
    let defs = clip();
    let wires =
      back.map((half) => strand(half, false)).join('') +
      front.map((half) => strand(half, true)).join('');
    if (isSteel) {
      defs += steelGradients();
      wires += front.map(({ start, end }) => joint(start, -1) + joint(end, 1)).join('');
    }

    let shade = '';
    if (shadow) {
      defs += `<filter id="${id}s" x="-10%" y="-20%" width="120%" height="150%"><feGaussianBlur stdDeviation="${round(wire * 0.3)}"/></filter>`;
      const [x, y] = lying ? [wire * 0.5, wire] : [wire, wire * 0.5];
      shade = `<path d="${wirePath(from, to)}" stroke="${EDGE}" stroke-opacity=".3" stroke-width="${round(wire)}" transform="translate(${round(x)} ${round(y)})" filter="${paint('s')}"/>`;
    }

    const ends =
      (brokenStart ? '' : flatEnd(outline / 2)) +
      (brokenEnd ? '' : flatEnd(length * scale - outline / 2)) +
      (brokenStart ? brokenFace(from, -1) : '') +
      (brokenEnd ? brokenFace(to, 1) : '');

    return (
      `<defs>${defs}</defs><g fill="none" stroke-linejoin="round">${shade}` +
      `<g clip-path="${paint('c')}">${wires}</g>${ends}</g>`
    );
  }

  return { draw };
})();
