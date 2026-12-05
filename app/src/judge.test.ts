import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isCorrect, maskAnswer, normalize, normalizeWithMap } from './judge.ts';
import { hintCircle } from './hints.ts';
import { haversine } from './geo.ts';
import type { Pack } from './types.ts';

assert.equal(normalize('ﾌﾞﾝｹｲ 　・ジ'), normalize('ぶんけいじ'));
assert.ok(isCorrect('柳田國男', ['柳田国男']));
assert.ok(isCorrect('やなぎだ くにお', ['やなぎだくにお']));
assert.ok(isCorrect('ヤナギダクニオ', ['やなぎだくにお']));
assert.ok(isCorrect('市ヶ谷', ['市ケ谷']));
assert.ok(isCorrect('ＤＯＯＬＩＴＴＬＥ', ['Doolittle']));
assert.ok(!isCorrect('柳田', ['柳田國男', 'やなぎだくにお']), '姓だけは不正解');
assert.ok(!isCorrect('', ['善国寺']));
assert.ok(isCorrect('善國寺', ['善国寺']));

const pack: Pack = JSON.parse(readFileSync(new URL('../public/packs/shinjuku-ushigome.json', import.meta.url), 'utf8'));
// 正式な表記・読み（ひらがな）が必ず通ること
for (const p of pack.points) {
  assert.ok(isCorrect(p.answer.display, p.answer.accept), `${p.name}: 正式表記`);
  for (let i = 0; i < p.hints.length; i++) {
    for (const run of ['r-a', 'r-b', 'r-c']) {
      const c = hintCircle(p, i, run);
      assert.ok(haversine(c.lat, c.lon, p.lat, p.lon) < c.radius, `${p.name}: ヒント${i + 1}の円に地点が入る`);
    }
  }
}
// 現地のヒントの答えを〇〇に伏せる（仕様：答えの文字は〇〇で伏せる）
assert.equal(maskAnswer('探す物は延命子育地蔵尊の祠', ['延命子育地蔵尊']), '探す物は〇〇の祠');
assert.equal(maskAnswer('交差点脇にシロハナヤブツバキの古木がある', ['しろはなやぶつばき']), '交差点脇に〇〇の古木がある', 'かなの種類');
assert.equal(maskAnswer('区のページに「華藏院山門」の写真がある', ['華蔵院']), '区のページに「〇〇山門」の写真がある', '旧字体');
assert.equal(maskAnswer('和食店「和食 板垣」として営業', ['和食板垣']), '和食店「〇〇」として営業', '間の空白ごと伏せる');
assert.equal(maskAnswer('ﾌﾞﾝｹｲｼﾞの山門', ['ぶんけいじ']), '〇〇の山門', '半角カナの濁点');
assert.equal(maskAnswer('「京橋」と「きやうはし」の文字', ['京橋', 'きやうはし']), '「〇〇」と「〇〇」の文字', '2か所');
assert.equal(maskAnswer('築土神社と世継稲荷神社の中間', ['築土神社', '築土']), '〇〇と世継稲荷神社の中間', '長い表記と短い表記が重なる');
assert.equal(maskAnswer('探す物は区の説明板', ['善国寺']), '探す物は区の説明板', '答えがなければそのまま');
assert.equal(maskAnswer('寺の門の前', ['寺']), '寺の門の前', '1文字の答えは伏せない');
// サロゲートペア（UTF-16 で2単位の文字）の後ろでも位置がずれない
assert.equal(maskAnswer('𠮷野家の前に善国寺がある', ['善国寺']), '𠮷野家の前に〇〇がある', 'サロゲートペアの後ろ');
assert.equal(maskAnswer('🏯の先に善国寺がある🙂', ['善国寺']), '🏯の先に〇〇がある🙂', '絵文字');
assert.equal(maskAnswer('葛\u{E0100}飾の善国寺', ['善国寺']), '葛\u{E0100}飾の〇〇', '異体字セレクター');
assert.equal(maskAnswer('𠮷野家の前', ['𠮷野家']), '〇〇の前', 'サロゲートペアの答え');
{
  const m = normalizeWithMap('𠮷野家🏯ﾌﾞﾝｹｲｼﾞ');
  assert.equal(m.from.length, m.text.length);
  assert.equal(m.to.length, m.text.length);
}

// 同梱の全パック：文字ごとの変換が normalize と一致し、表示する現地のヒントに答えが残らないこと
const all: string[] = JSON.parse(readFileSync(new URL('../public/packs/index.json', import.meta.url), 'utf8'));
let masked = 0;
for (const f of all) {
  const pk: Pack = JSON.parse(readFileSync(new URL(`../public/packs/${f}`, import.meta.url), 'utf8'));
  for (const p of pk.points) {
    const keys = p.answer.accept.map(normalize).filter((k) => [...k].length >= 2);
    for (const h of p.onsite_hints ?? []) {
      const nm = normalizeWithMap(h.text);
      assert.equal(nm.text, normalize(h.text), `${p.name}: 文字ごとの変換`);
      assert.ok(nm.from.length === nm.text.length && nm.to.length === nm.text.length, `${p.name}: 位置の対応の長さ`);
      const m = maskAnswer(h.text, p.answer.accept);
      if (m !== h.text) masked++;
      assert.ok(!keys.some((k) => normalize(m).includes(k)), `${p.name}: 現地のヒントに答えが残る：${m}`);
    }
  }
}
console.log(`現地のヒントで答えを伏せた項目 ${masked}`);
console.log('judge ok');
