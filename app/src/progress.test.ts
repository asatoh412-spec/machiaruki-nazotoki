// コースの進み具合：パックの新しい版で地点が外れても、飛ばし・重複・「n / 全体」のずれが起きないこと
import assert from 'node:assert/strict';
import { nextIndex, oneShot, resultsIn } from './progress.ts';

const P = (ids: string[]) => ids.map((id) => ({ id }));
const R = (ids: string[], outcome = 'correct') => ids.map((pointId) => ({ pointId, outcome }));
// 0.15.7 までの作り：答えた件数をそのまま pts の番号に使う
const oldIndex = (_pts: unknown[], results: unknown[]) => results.length;

// コース a,b,c,d で a,b を答えたあと、新しい版で b が外れた → pts は a,c,d
{
  const pts = P(['a', 'c', 'd']);
  const res = R(['a', 'b']);
  assert.equal(pts[oldIndex(pts, res)].id, 'd', '古い作りでは c を飛ばして d を出す（再現）');
  assert.equal(pts[nextIndex(pts, res)].id, 'c', 'まだ答えていない c を出す');
  assert.equal(nextIndex(pts, res), 1, '「n / 全体」は 2 / 3（答えた a の次）');
  // d まで答えると、古い作りは c を残したまま終わる
  assert.ok(oldIndex(pts, R(['a', 'b', 'd'])) >= pts.length, '古い作りでは c を出さずに完了（再現）');
  assert.equal(nextIndex(pts, R(['a', 'b', 'c'])), 2);
  assert.equal(nextIndex(pts, R(['a', 'b', 'c', 'd'])), 3, '全部答えたら完了');
  assert.equal(resultsIn(pts, R(['a', 'b', 'c', 'd'])).length, 3, '外れた b の結果は「正解 n / 全体」に数えない');
}
// コース a,b,c,d で a を答えたあと、まだの c が外れた → pts は a,b,d。古い作りでも b なのでずれない
{
  const pts = P(['a', 'b', 'd']);
  assert.equal(pts[nextIndex(pts, R(['a']))].id, 'b');
  assert.equal(pts[nextIndex(pts, R(['a', 'b']))].id, 'd');
}
// コース a,b,c で a,b を答えたあと、新しい版で a が外れた → pts は b,c。古い作りは pts[2] がなく完了扱い
{
  const pts = P(['b', 'c']);
  const res = R(['a', 'b']);
  assert.ok(oldIndex(pts, res) >= pts.length, '古い作りでは c を出さずに完了（再現）');
  assert.equal(pts[nextIndex(pts, res)].id, 'c');
}
// 地点が外れていなければ、これまでと同じ番号（答えた件数）
{
  const pts = P(['a', 'b', 'c']);
  for (let k = 0; k <= 3; k++) {
    const res = R(['a', 'b', 'c'].slice(0, k), 'notfound');
    assert.equal(nextIndex(pts, res), oldIndex(pts, res));
  }
}
console.log('progress ok');

// 地点を終える処理：結果を保存し終える前に重ねて押されても、結果は1つだけ
{
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  // 0.15.8 までの作り：押すたびに保存（少し時間がかかる）してから画面を切り替える
  const results: string[] = [];
  const finish = async (id: string) => { results.push(id); await wait(10); };
  await Promise.all([finish('a'), finish('a')]);
  assert.equal(results.length, 2, '古い作りでは同じ地点の結果が2つ（再現）');
  const results2: string[] = [];
  const once = oneShot(async (id: string) => { results2.push(id); await wait(10); });
  await Promise.all([once('a'), once('a'), once('a')]);
  assert.equal(results2.length, 1, '重ねて押しても1つ');
  // 保存に失敗したら、もう一度押せる
  let n = 0;
  const flaky = oneShot(async () => { n++; if (n === 1) throw new Error('保存に失敗'); });
  await assert.rejects(flaky());
  await flaky();
  assert.equal(n, 2);
}
console.log('oneShot ok');

// ヒントのボタン：保存と描き直しの前に2度押しされても、ヒントは1つだけ進む
{
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const run = { hintsShown: 0 };
  // 0.15.9 までの作り：押すたびに1つ進めて保存してから描き直す
  const oldClick = async () => { run.hintsShown += 1; await wait(10); };
  await Promise.all([oldClick(), oldClick()]);
  assert.equal(run.hintsShown, 2, '古い作りではヒント1を飛ばしてヒント2まで進む（再現）');
  const run2 = { hintsShown: 0 };
  const click = oneShot(async () => { run2.hintsShown += 1; await wait(10); });
  await Promise.all([click(), click()]);
  assert.equal(run2.hintsShown, 1, '2度押しでも1つ');
}
console.log('hint ok');

// 出発のボタン：途中の実施がないことを確かめてから実施を作るまでの間に2度押しされても、実施は1つ
{
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const makeDb = () => {
    const runs: { id: string; finishedAt: string | null }[] = [];
    let n = 0;
    return {
      runs,
      listRuns: async () => { await wait(5); return [...runs]; },
      startRun: async () => { await wait(5); runs.push({ id: `r${++n}`, finishedAt: null }); },
    };
  };
  const go = (db: ReturnType<typeof makeDb>) => async () => {
    if ((await db.listRuns()).some((r) => !r.finishedAt)) return;
    await db.startRun();
  };
  const a = makeDb();
  const oldGo = go(a);
  await Promise.all([oldGo(), oldGo()]);
  assert.equal(a.runs.length, 2, '古い作りでは途中の実施が2つできる（再現）');
  const b = makeDb();
  const newGo = oneShot(go(b));
  await Promise.all([newGo(), newGo()]);
  assert.equal(b.runs.length, 1, '2度押しでも実施は1つ');
}
console.log('go ok');
