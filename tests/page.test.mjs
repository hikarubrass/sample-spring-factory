/* 公開するファイルの確かめ。HTML に書いてある図と数字が、計算とずれていないかも見る */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SpringMath, MeasureFigure } from './helpers.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const pages = { 'index.html': read('index.html'), '404.html': read('404.html') };
const index = pages['index.html'];

test('共有用の URL と画像は、公開している場所を指す', () => {
  const site = 'https://hikarubrass.github.io/sample-spring-factory/';
  const meta = (name) => index.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))?.[1] ?? '';
  assert.equal(meta('og:url'), site);
  assert.ok(index.includes(`<link rel="canonical" href="${site}">`));
  assert.ok(meta('og:image').startsWith(site));
  assert.ok(existsSync(new URL(meta('og:image').slice(site.length), root)));
  assert.ok(meta('og:title') && meta('og:description'));
  assert.equal(meta('twitter:card'), 'summary_large_image');
});

/* リンクの点検は canonical を外して見るので、404 に入っていないことをここで見る */
test('404.html: canonical がない', () => {
  assert.doesNotMatch(pages['404.html'], /canonical/i);
});

test('最初の図は、もとの寸法で計算した図と同じ', () => {
  const figure = index.match(/<svg id="figure"[^>]*>([\s\S]*?)<\/svg>/)[1];
  assert.equal(figure, MeasureFigure.render(SpringMath.BASE, 0, false));
});

test('本文の「約2.2倍」は、計算と同じ', () => {
  const number = SpringMath.ratioNumber({ wire: 1.2, outer: 12, coils: 8 });
  assert.ok(index.includes(`1.0mmから1.2mmに変えると、かたさは約${number}倍です。`));
});

/* autocomplete="off" がないと、別のページから戻ったときに、ブラウザーが前の選択だけを
   page.js の初めの処理のあとで戻し、選んだ値と図が食いちがう */
test('寸法の選択とフォームは、戻ったときに前の入力を復元させない', () => {
  const sizes = index.match(/<input type="radio" name="(wire|outer|coils)"[^>]*>/g);
  assert.equal(sizes.length, 12);
  for (const input of sizes) assert.ok(input.includes(' autocomplete="off"'), input);
  assert.match(index, /<form id="form" autocomplete="off"/);
});

test('設計には使えないという断りがある', () => {
  assert.ok(index.includes('計算上の目安です。'));
  assert.ok(index.includes('ばねを選んだり、作れるかを決めたりする数字には使えません。'));
});

test('金額の表は、足し算と1個あたりが合う', () => {
  const yen = (text) => Number(text.replace(/[,円]/g, ''));
  const rows = [...index.matchAll(/<tr role="row"[^>]*>(<th scope="row"[\s\S]*?)<\/tr>/g)].map((row) =>
    [...row[1].matchAll(/<td[^>]*>([^<]+)<\/td>/g)].map((cell) => yen(cell[1])),
  );
  const [drawing, setup, winding, total, each] = rows;
  const repeat = [...index.matchAll(/<dd>([\d,]+円)<\/dd>/g)].map((cell) => yen(cell[1]));
  [1, 10, 100].forEach((count, i) => {
    assert.equal(winding[i], 300 * count);
    assert.equal(total[i], drawing[i] + setup[i] + winding[i]);
    assert.equal(each[i], total[i] / count);
    assert.equal(repeat[i], total[i] - drawing[i]);
  });
});

for (const [name, html] of Object.entries(pages)) {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((id) => id[1]);

  test(`${name}: id が重ならず、参照する先が全部ある`, () => {
    assert.equal(new Set(ids).size, ids.length);
    const targets = [
      ...html.matchAll(/href="#([^"]+)"/g),
      ...html.matchAll(/url\(#([^)]+)\)/g),
      ...html.matchAll(/\sfor="([^"]+)"/g),
      ...html.matchAll(/aria-describedby="([^"]+)"/g),
    ].flatMap((match) => match[1].split(' '));
    for (const target of targets) assert.ok(ids.includes(target), target);
  });

  test(`${name}: 読み込むファイルが全部あり、外からは読み込まない`, () => {
    for (const [, path] of html.replace(/<link rel="canonical"[^>]*>/, '').matchAll(/(?:src|href)="([^"#]+)"/g)) {
      assert.doesNotMatch(path, /^(https?:)?\/\//);
      if (!path.startsWith('data:')) assert.ok(existsSync(new URL(path, root)), path);
    }
  });

  test(`${name}: 検索に出さない。通信と送信を止める。架空だと最初に書く`, () => {
    assert.ok(html.includes('<meta name="robots" content="noindex">'));
    assert.match(html, /Content-Security-Policy" content="connect-src 'none'; form-action 'none'/);
    assert.ok(html.replace(/<[^>]+>/g, '').includes('制作サンプル・架空の会社です'));
    assert.equal(html.match(/<h1>/g).length, 1);
  });

  test(`${name}: 読み上げる名前に空白が入る区切り方（wbr・見出しの br・inline-block の nb）をしない`, () => {
    assert.doesNotMatch(html, /<wbr/);
    for (const [, inner] of html.matchAll(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/g)) assert.doesNotMatch(inner, /<br/);
    const css = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? readFileSync(new URL('style.css', root), 'utf8');
    assert.match(css, /\.nb \{\s*white-space: nowrap;\s*\}/);
  });
}
