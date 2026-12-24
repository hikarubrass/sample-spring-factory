/* 相談のフォームの入力を確かめる。画面には触らない。
   返すのは、欄の名前ごとのまちがいの言葉。よければ空の文字。 */
globalThis.ContactCheck = (() => {
  'use strict';

  const PLACE_LIMIT = 500;
  const NAME_LIMIT = 50;
  const MAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* 絵文字なども、見た目どおりに近い1字として数える */
  const countLetters = (text) => Array.from(text).length;

  function checkPlace(text) {
    if (!text) return '使っている所を書いてください。「ポンプの中」のように短くても大丈夫です。';
    const letters = countLetters(text);
    return letters > PLACE_LIMIT ? `500字までで書いてください。今は${letters}字です。` : '';
  }

  function checkName(text) {
    if (!text) return 'お名前を入れてください。例）見本 太郎';
    return countLetters(text) > NAME_LIMIT ? 'お名前は50字までで入れてください。' : '';
  }

  function checkMail(text) {
    if (!text) return 'メールアドレスを入れてください。例）taro@example.com';
    return MAIL_SHAPE.test(text) ? '' : 'メールアドレスの形を確かめてください。例）taro@example.com';
  }

  const check = ({ place, person, mail }) => ({
    place: checkPlace(place.trim()),
    person: checkName(person.trim()),
    mail: checkMail(mail.trim()),
  });

  return { check };
})();
