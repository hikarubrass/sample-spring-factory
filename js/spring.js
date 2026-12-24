/* 押しばねの計算。画面には触らない。
   寸法は { wire: 線の太さmm, outer: 外側の幅mm, coils: 巻き数（端まで全部） } で受けとる。
   どれも、もとのばねと比べた目安を出すためのもので、設計や部品選びには使えない。 */
globalThis.SpringMath = (() => {
  'use strict';

  const BASE = Object.freeze({ wire: 1.0, outer: 12, coils: 8 }); // もとのばね
  const FREE_LENGTH = 40; // 重さをのせる前の長さ（mm）。どのばねも同じ
  const BASE_SHRINK = 3; // もとのばねが縮む長さ（mm）
  const END_COILS = 2; // 両端の1巻きずつは、ばねとして働かない

  const centerWidth = (size) => size.outer - size.wire; // 線の中心で測った幅
  const activeCoils = (size) => size.coils - END_COILS;

  /* ばね定数 k = G × d^4 ÷ (8 × Na × D^3) を、もとのばねの k で割った値。
     同じ材料なら G は消えるので、寸法の比だけで決まる */
  function stiffnessRatio(size) {
    return (
      (size.wire / BASE.wire) ** 4 *
      (centerWidth(BASE) / centerWidth(size)) ** 3 *
      (activeCoils(BASE) / activeCoils(size))
    );
  }

  const isBase = (size) =>
    size.wire === BASE.wire && size.outer === BASE.outer && size.coils === BASE.coils;

  /* 画面に出す倍率の数字。もとのばねと同じ寸法なら null */
  function ratioNumber(size) {
    if (isBase(size)) return null;
    const ratio = stiffnessRatio(size);
    if (ratio >= 10) return ratio.toFixed(0);
    if (ratio >= 1) return ratio.toFixed(1);
    return ratio.toFixed(2);
  }

  /* 線どうしが全部くっついたときの長さ */
  const solidLength = (size) => size.coils * size.wire;

  /* もとのばねが3mm縮む重さをのせたときの縮み。くっつく所より先へは縮まない */
  function shrink(size) {
    const wanted = BASE_SHRINK / stiffnessRatio(size);
    const limit = FREE_LENGTH - solidLength(size);
    return { mm: Math.min(wanted, limit), isSolid: wanted > limit };
  }

  /* 巻き始めから turn 巻き目の線が、下から何mmの高さにあるか。
     両端の1巻きは線どうしが接し、残りの巻きは間を等分する */
  function heightAt(turn, size, length) {
    if (turn <= 1) return turn * size.wire;
    if (turn >= size.coils - 1) return length - (size.coils - turn) * size.wire;
    return size.wire + ((turn - 1) * (length - 2 * size.wire)) / activeCoils(size);
  }

  return {
    BASE,
    FREE_LENGTH,
    centerWidth,
    stiffnessRatio,
    ratioNumber,
    solidLength,
    shrink,
    heightAt,
  };
})();
