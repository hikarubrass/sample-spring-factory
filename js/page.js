/* 画面を動かす。計算は spring.js、図は spring-drawing.js と measure-figure.js、
   入力の確かめは contact-check.js にある。通信も保存もしない。 */
(() => {
  'use strict';

  const { BASE, shrink, ratioNumber } = globalThis.SpringMath;
  const byId = (id) => document.getElementById(id);

  /* ==== 3か所を測る ==== */

  const figure = byId('figure');
  const loadButton = byId('load');
  const sizeInputs = [...document.querySelectorAll('.options input')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const MOVE_MS = 620;

  let hasPicked = false; // 一度でも寸法を選んだか。選ぶまで、相談には寸法を出さない
  let wantsLoad = false; // 重さをのせるボタンの状態
  let isLoaded = false; // 図の中で、重さがばねにのっているか
  let progress = 0; // 縮みの進み具合。0 が重さなし、1 が縮み終わり
  let frame = 0;

  function currentSize() {
    const value = (name) => Number(document.querySelector(`input[name="${name}"]:checked`).value);
    return { wire: value('wire'), outer: value('outer'), coils: value('coils') };
  }

  /* 「太さ1.0mm・幅12mm・8巻き」。せまい画面でも「幅12mm」の途中で折れないよう、3つに分けて包む */
  function writeSize(target, size) {
    const parts = [`太さ${size.wire.toFixed(1)}mm・`, `幅${size.outer}mm・`, `${size.coils}巻き`];
    target.replaceChildren(
      ...parts.map((words) => {
        const part = document.createElement('span');
        part.className = 'nb';
        part.textContent = words;
        return part;
      }),
    );
  }

  function drawFigure() {
    figure.innerHTML = globalThis.MeasureFigure.render(currentSize(), progress, isLoaded);
  }

  function showRatio(size) {
    const number = ratioNumber(size);
    const ratio = byId('ratio');
    ratio.classList.toggle('is-same', number === null);
    if (number === null) {
      ratio.textContent = '基準と同じ';
      return;
    }
    const strong = document.createElement('b');
    strong.textContent = number;
    ratio.replaceChildren('約', strong, '倍');
  }

  function showLoad(size) {
    const base = shrink(BASE);
    const pick = shrink(size);
    const baseMm = `${base.mm.toFixed(1)}mm`;
    const pickMm = `${pick.mm.toFixed(1)}mm`;
    const write = (id, words) => {
      byId(id).textContent = wantsLoad ? words : '';
    };
    // ふつうの文と、上に残す帯の短い文。画面に合わせて、CSS がどちらか片方だけを出す
    loadButton.querySelector('.in-full').textContent = wantsLoad ? '重さをおろす' : '同じ重さをのせる';
    loadButton.querySelector('.in-band').textContent = wantsLoad ? '重さをおろす' : '重さをのせる';
    write('shrink-words', `基準のばねは${baseMm}、選んだばねは${pickMm}縮みました。`);
    write('solid-words', pick.isSolid ? 'すき間がなくなり、縮みきりました。' : '');
    write('shrink-short', pick.isSolid ? `${pickMm}で縮みきり` : `縮み ${pickMm}`);
    write('base-short', `基準は ${baseMm}`);
  }

  function showSizeInContact(size) {
    byId('size-picked').hidden = !hasPicked;
    byId('size-none').hidden = hasPicked;
    writeSize(byId('size-words'), size);
    const spring = globalThis.SpringDrawing.draw({ id: 'mini', size, scale: 2.1, outline: 0.8 });
    byId('size-figure').innerHTML = `<g transform="translate(22 88)">${spring}</g>`;
  }

  function update() {
    const size = currentSize();
    figure.setAttribute(
      'aria-label',
      `線の太さ${size.wire.toFixed(1)}mm、外側の幅${size.outer}mm、${size.coils}巻きの押しばね。`,
    );
    showRatio(size);
    showLoad(size);
    showSizeInContact(size);
    drawFigure();
  }

  function pickBaseSize() {
    for (const input of sizeInputs) input.checked = Number(input.value) === BASE[input.name];
  }

  /* 少し行きすぎてから止まる、ばねらしい動き。途中で押しても、今の所から動きなおす */
  function moveTo(target) {
    cancelAnimationFrame(frame);
    if (target > 0) isLoaded = true;
    if (reducedMotion.matches) {
      progress = target;
      isLoaded = target > 0;
      drawFigure();
      return;
    }
    const from = progress;
    const startedAt = performance.now();
    const step = (now) => {
      const time = Math.min(Math.max((now - startedAt) / MOVE_MS, 0), 1);
      const eased = time === 1 ? 1 : 1 - Math.exp(-6.2 * time) * Math.cos(8.4 * time);
      progress = from + (target - from) * eased;
      // おろすときは、ばねがもとの長さに戻った所で重さが離れる
      if (target === 0 && progress <= 0) isLoaded = false;
      if (time === 1) isLoaded = target > 0;
      drawFigure();
      if (time < 1) frame = requestAnimationFrame(step);
    };
    step(startedAt);
  }

  for (const input of sizeInputs) {
    input.addEventListener('change', () => {
      hasPicked = true;
      update();
    });
  }

  loadButton.addEventListener('click', () => {
    wantsLoad = !wantsLoad;
    showLoad(currentSize());
    moveTo(wantsLoad ? 1 : 0);
  });

  byId('reset').addEventListener('click', () => {
    pickBaseSize();
    hasPicked = false;
    update();
  });

  for (const link of document.querySelectorAll('.with-size')) {
    link.addEventListener('click', () => {
      hasPicked = true;
      update();
      showForm();
    });
  }

  /* ==== 相談（見本） ==== */

  const form = byId('form');
  const done = byId('done');
  const fields = { place: byId('place'), person: byId('person'), mail: byId('mail') };
  const pickedCount = () => form.querySelector('[name="count"]:checked');

  const checkForm = () =>
    globalThis.ContactCheck.check({
      place: fields.place.value,
      person: fields.person.value,
      mail: fields.mail.value,
    });

  function showError(name, words) {
    const error = byId(`${name}-error`);
    error.textContent = words;
    error.hidden = !words;
    if (words) fields[name].setAttribute('aria-invalid', 'true');
    else fields[name].removeAttribute('aria-invalid');
  }

  function showForm() {
    form.hidden = false;
    done.hidden = true;
  }

  function showResult() {
    const answers = {
      'done-place': fields.place.value.trim(),
      'done-count': pickedCount()?.value,
      'done-person': fields.person.value.trim(),
      'done-mail': fields.mail.value.trim(),
    };
    for (const [id, answer] of Object.entries(answers)) {
      byId(id).textContent = answer || '書いていません';
    }
    if (hasPicked) writeSize(byId('done-size'), currentSize());
    else byId('done-size').textContent = '書いていません';
    form.hidden = true;
    done.hidden = false;
    byId('done-title').focus();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const errors = checkForm();
    for (const [name, words] of Object.entries(errors)) showError(name, words);
    const firstWrong = Object.keys(errors).find((name) => errors[name]);
    if (firstWrong) fields[firstWrong].focus();
    else showResult();
  });

  /* まちがいの言葉は、直した欄を離れたときに消す。新しい言葉は、押したときだけ出す */
  for (const [name, field] of Object.entries(fields)) {
    field.addEventListener('change', () => {
      if (!checkForm()[name]) showError(name, '');
    });
  }

  byId('again').addEventListener('click', () => {
    showForm();
    fields.place.focus();
  });

  byId('fill').addEventListener('click', () => {
    const sample = {
      place: '古い包装機の、ふたを押し戻すところ',
      person: '見本 太郎',
      mail: 'taro@example.com',
    };
    for (const [name, field] of Object.entries(fields)) {
      if (!field.value.trim()) field.value = sample[name];
      if (!checkForm()[name]) showError(name, '');
    }
    if (!pickedCount()) form.querySelector('[value="2〜10個"]').checked = true;
    // 欄が埋まったことを、読み上げにも伝える
    byId('filled-words').textContent = [
      `使っている所 ${fields.place.value}`,
      `欲しい数 ${pickedCount().value}`,
      `お名前 ${fields.person.value}`,
      `メールアドレス ${fields.mail.value}`,
    ].join('、');
  });

  /* ==== 始める ==== */

  // JavaScript がないと効かない部品は、HTML では隠すか、使えなくしてある
  for (const part of document.querySelectorAll('[data-needs-js]')) {
    part.hidden = false;
    part.disabled = false;
  }
  // 前の選択の復元は、HTML の autocomplete="off" でも止めている（戻るボタンでは、この処理のあとに復元されるため）
  pickBaseSize();
  update();
})();
