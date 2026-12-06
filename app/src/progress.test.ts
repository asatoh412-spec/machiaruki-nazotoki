// コースの進み具合：パックの新しい版で地点が外れても、飛ばし・重複・「n / 全体」のずれが起きないこと
import assert from 'node:assert/strict';
import { nextIndex, resultsIn } from './progress.ts';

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
