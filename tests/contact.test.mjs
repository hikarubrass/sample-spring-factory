import test from 'node:test';
import assert from 'node:assert/strict';
import { ContactCheck } from './helpers.mjs';

const good = { place: 'ポンプの中', person: '見本 太郎', mail: 'taro@example.com' };
const check = (change) => ContactCheck.check({ ...good, ...change });

test('全部入っていれば、まちがいの言葉は出ない', () => {
  assert.deepEqual(check({}), { place: '', person: '', mail: '' });
});

test('空と空白だけは、同じように扱う', () => {
  for (const blank of ['', ' 　\n']) {
    const errors = check({ place: blank, person: blank, mail: blank });
    assert.equal(errors.place, '使っている所を書いてください。「ポンプの中」のように短くても大丈夫です。');
    assert.equal(errors.person, 'お名前を入れてください。例）見本 太郎');
    assert.equal(errors.mail, 'メールアドレスを入れてください。例）taro@example.com');
  }
});

test('文字数は、ちょうどまではよく、1字こえると知らせる', () => {
  assert.equal(check({ place: 'あ'.repeat(500) }).place, '');
  assert.equal(check({ place: 'あ'.repeat(501) }).place, '500字までで書いてください。今は501字です。');
  assert.equal(check({ person: '𠮷'.repeat(50) }).person, '');
  assert.equal(check({ person: 'あ'.repeat(51) }).person, 'お名前は50字までで入れてください。');
});

test('メールアドレスの形', () => {
  for (const mail of ['taro@', '@example.com', 'taro@example', 'ta ro@example.com', 'taro']) {
    assert.equal(check({ mail }).mail, 'メールアドレスの形を確かめてください。例）taro@example.com', mail);
  }
  assert.equal(check({ mail: ' taro@example.com ' }).mail, '');
});
