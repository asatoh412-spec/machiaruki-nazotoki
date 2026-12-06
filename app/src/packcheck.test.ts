// パックの形式の検査：アプリが読む前提の項目が欠けたパックを読み込まないこと（欠けたまま保存すると画面が開けなくなる）
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { validatePackShape } from './packcheck.ts';

const base = JSON.parse(readFileSync(new URL('../public/packs/shinjuku-ushigome.json', import.meta.url), 'utf8'));
assert.deepEqual(validatePackShape(base), [], '同梱のパックは通る');
const broken: [string, (p: any) => void][] = [
  ['area', (p) => delete p.area],
  ['bbox の数', (p) => (p.area.bbox = [35.7, 139.7])],
  ['attribution', (p) => delete p.attribution],
  ['rules', (p) => delete p.rules],
  ['駅の座標', (p) => delete p.stations[0].lat],
  ['地点ID', (p) => delete p.points[0].id],
  ['hints', (p) => delete p.points[0].hints],
  ['hints の半径', (p) => delete p.points[0].hints[1].radius_m],
  ['seasonal', (p) => delete p.points[0].seasonal],
  ['地点が null', (p) => p.points.push(null)],
];
for (const [name, f] of broken) {
  const p = structuredClone(base);
  f(p);
  let errs: string[];
  assert.doesNotThrow(() => (errs = validatePackShape(p)), `${name}: 検査が例外を出さない`);
  assert.ok(errs!.length > 0, `${name}: 読み込まない`);
}
console.log('packcheck ok');
