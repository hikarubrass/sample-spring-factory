import test from 'node:test';
import assert from 'node:assert/strict';
import { SpringMath, MeasureFigure, allSizes } from './helpers.mjs';

const { BASE, FREE_LENGTH, centerWidth, stiffnessRatio, ratioNumber, solidLength, shrink, heightAt } =
  SpringMath;

/* 手で計算した値。倍率・画面の数字・縮み（mm）・縮みきるか */
const examples = [
  [{ wire: 1.0, outer: 12, coils: 8 }, 1, null, '3.0', false],
  [{ wire: 1.2, outer: 12, coils: 8 }, 2.19, '2.2', '1.4', false],
  [{ wire: 1.6, outer: 12, coils: 8 }, 7.75, '7.8', '0.4', false],
  [{ wire: 1.0, outer: 14, coils: 8 }, 0.606, '0.61', '5.0', false],
  [{ wire: 1.0, outer: 12, coils: 10 }, 0.75, '0.75', '4.0', false],
  [{ wire: 1.6, outer: 10, coils: 6 }, 22.1, '22', '0.1', false],
  [{ wire: 0.8, outer: 16, coils: 12 }, 0.093, '0.09', '30.4', true],
];

for (const [size, ratio, number, shrinkMm, isSolid] of examples) {
  test(`太さ${size.wire}・幅${size.outer}・${size.coils}巻き`, () => {
    assert.ok(Math.abs(stiffnessRatio(size) / ratio - 1) < 0.005, `倍率 ${stiffnessRatio(size)}`);
    assert.equal(ratioNumber(size), number);
    assert.equal(shrink(size).mm.toFixed(1), shrinkMm);
    assert.equal(shrink(size).isSolid, isSolid);
  });
}

test('64通りとも、ばね定数の式を直接計算した比と同じになる', () => {
  const constant = ({ wire, outer, coils }) => wire ** 4 / (8 * (coils - 2) * (outer - wire) ** 3);
  assert.equal(allSizes.length, 64);
  for (const size of allSizes) {
    const expected = constant(size) / constant(BASE);
    assert.ok(Math.abs(stiffnessRatio(size) / expected - 1) < 1e-9, JSON.stringify(size));
  }
});

test('64通りとも、くっつく長さより短くならない。縮みきるのは1通りだけ', () => {
  for (const size of allSizes) {
    assert.ok(FREE_LENGTH - shrink(size).mm >= solidLength(size) - 1e-9, JSON.stringify(size));
  }
  assert.deepEqual(
    allSizes.filter((size) => shrink(size).isSolid),
    [{ wire: 0.8, outer: 16, coils: 12 }],
  );
});

test('64通りとも、式を当てはめてよい形（幅÷太さが4〜22、働く巻き数が3以上）', () => {
  for (const size of allSizes) {
    const index = centerWidth(size) / size.wire;
    assert.ok(index >= 4 && index <= 22, JSON.stringify(size));
    assert.ok(size.coils - 2 >= 3);
  }
});

test('線の高さは、下の端から上の端まで下がらずに続く', () => {
  for (const size of allSizes) {
    const length = FREE_LENGTH - shrink(size).mm;
    assert.equal(heightAt(0, size, length), 0);
    assert.ok(Math.abs(heightAt(size.coils, size, length) - length) < 1e-9);
    for (let turn = 0.1; turn <= size.coils; turn += 0.1) {
      assert.ok(heightAt(turn, size, length) >= heightAt(turn - 0.1, size, length) - 1e-9);
    }
  }
});

test('64通りとも、重さなし・縮む途中・縮み終わりの図に、寸法と巻き数の目盛りがそろう', () => {
  for (const size of allSizes) {
    for (const [progress, isLoaded] of [[0, false], [0.5, true], [1.13, true], [1, true], [-0.13, false]]) {
      const svg = MeasureFigure.render(size, progress, isLoaded);
      const name = `${JSON.stringify(size)} ${progress}`;
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, name);
      for (const words of [`太さ${size.wire.toFixed(1)}mm`, `幅${size.outer}mm`, `${size.coils}巻き`]) {
        assert.ok(svg.includes(`>${words}</text>`), `${name} ${words}`);
      }
      const ticks = svg.match(/class="dim dim-coils"><path d="([^"]+)"/)[1].match(/h10/g);
      assert.equal(ticks.length, size.coils, name);
      assert.equal(svg.includes('class="shrink"'), isLoaded, name);
    }
  }
});
