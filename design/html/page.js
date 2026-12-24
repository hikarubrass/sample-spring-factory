/* 画面の見本を動かす。?state= で代表の状態を開ける（一覧は design-guide.md） */
(function () {
  'use strict';
  var $ = function (q) { return document.querySelector(q); }, form = $('#form'), fig = $('#fig'), touched = false, on = false, t = 0, raf = 0;
  var still = matchMedia('(prefers-reduced-motion:reduce)');
  function v() {
    var g = function (n) { return +$('input[name=' + n + ']:checked').value; };
    return { d: g('d'), Do: g('w'), Nt: g('n') };
  }
  function words(x) { return '太さ' + x.d.toFixed(1) + 'mm・幅' + x.Do + 'mm・' + x.Nt + '巻き'; }
  function paint() { fig.innerHTML = Figure.render(v(), t); }
  function sync() {
    var x = v(), r = Spring.ratioText(x), box = $('#ratio'), m = r.match(/^(約)(.+)(倍)$/);
    box.classList.toggle('same', !m); box.textContent = '';
    if (m) { var b = document.createElement('b'); b.textContent = m[2]; box.append(m[1], b, m[3]); } else box.textContent = r;
    fig.setAttribute('aria-label', '線の太さ' + x.d.toFixed(1) + 'mm、外側の幅' + x.Do + 'mm、' + x.Nt + '巻きの押しばね。');
    $('#solid').textContent = on && Spring.shrink(x).solid ? 'すき間がなくなり、縮みきりました。' : '';
    $('#drop').textContent = on ? '重さをおろす' : '同じ重さをのせる';
    $('#size-on').hidden = !touched; $('#size-off').hidden = touched;
    $('#size-v').textContent = words(x);
    $('#size-svg').innerHTML = '<g transform="translate(22 88)">' + Spring.draw({ id: 'mini', v: x, s: 2.1, axis: 'y', ink: .8 }) + '</g>';
    paint();
  }
  /* ばねの動き。行きすぎて1度だけ戻る。いちばん行きすぎた所で約1.1 */
  function move(to) {
    cancelAnimationFrame(raf);
    if (still.matches) { t = to; paint(); return; }
    var from = t, s = performance.now();
    (function step(now) {
      var p = Math.min(Math.max((now - s) / 620, 0), 1), e = p === 1 ? 1 : 1 - Math.exp(-6.2 * p) * Math.cos(8.4 * p);
      t = Math.max(from + (to - from) * e, 0); paint();
      if (p < 1) raf = requestAnimationFrame(step);
    })(s);
  }
  document.querySelectorAll('.ops input').forEach(function (i) { i.addEventListener('change', function () { touched = true; sync(); }); });
  $('#drop').addEventListener('click', function () { on = !on; sync(); move(on ? 1 : 0); });
  function pick(d, w, n) { [['d', d], ['w', w], ['n', n]].forEach(function (k) { $('input[name=' + k[0] + '][value="' + k[1] + '"]').checked = true; }); }
  $('#reset').addEventListener('click', function () { pick('1.0', 12, 8); touched = false; sync(); });
  document.querySelectorAll('.m-go,.m-go-sp').forEach(function (a) { a.addEventListener('click', function () { touched = true; sync(); }); });

  /* 相談 */
  var len = function (s) { return Array.from(s).length; };
  function check() {
    var p = form.place.value.trim(), n = form.name_.value.trim(), m = form.mail.value.trim();
    return [['place', !p ? '使っている所を書いてください。「ポンプの中」のように短くても大丈夫です。' : len(p) > 500 ? '500字までで書いてください。今は' + len(p) + '字です。' : ''],
      ['name_', !n ? 'お名前を入れてください。例）見本 太郎' : len(n) > 50 ? 'お名前は50字までで入れてください。' : ''],
      ['mail', !m ? 'メールアドレスを入れてください。例）taro@example.com' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) ? 'メールアドレスの形を確かめてください。例）taro@example.com' : '']];
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var bad = null;
    check().forEach(function (c) {
      var i = form[c[0]], er = $('#e-' + c[0]);
      er.hidden = !c[1]; er.textContent = c[1]; i.setAttribute('aria-invalid', String(!!c[1])); if (c[1] && !bad) bad = i;
    });
    if (bad) { bad.focus(); return; }
    var q = form.querySelector('[name=qty]:checked');
    [['o-size', touched ? words(v()) : ''], ['o-place', form.place.value.trim()], ['o-qty', q ? q.value : ''], ['o-name', form.name_.value.trim()], ['o-mail', form.mail.value.trim()]]
      .forEach(function (k) { $('#' + k[0]).textContent = k[1] || '書いていません'; });
    form.hidden = true; $('#done').hidden = false; $('#done h3').focus();
  });
  $('#again').addEventListener('click', function () { form.hidden = false; $('#done').hidden = true; form.place.focus(); });
  $('#fill').addEventListener('click', function () {
    if (!form.place.value) form.place.value = '古い包装機の、ふたを押し戻すところ';
    if (!form.name_.value) form.name_.value = '見本 太郎';
    if (!form.mail.value) form.mail.value = 'taro@example.com';
    if (!form.querySelector('[name=qty]:checked')) form.querySelector('[value="2〜10個"]').checked = true;
  });

  var q = new URLSearchParams(location.search), s = q.get('state'), sz = (q.get('size') || '').split(',');
  if (sz.length === 3) { pick(sz[0], sz[1], sz[2]); touched = true; }
  if (q.get('load')) { on = true; t = 1; }
  sync();
  if (s === 'error') { form.name_.value = '見本 太郎'; form.mail.value = 'taro@'; form.requestSubmit(); }
  if (s === 'done') { $('#fill').click(); form.requestSubmit(); }
})();
