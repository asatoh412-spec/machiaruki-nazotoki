// 位置情報の監視：開始（番号が返る）より先に片付けても、監視が残らないこと
import assert from 'node:assert/strict';
import { guardedWatch } from './watch.ts';

// 偽の Geolocation：watchPosition は少し遅れて番号を返す
function fakeGeo() {
  const active = new Set<string>();
  let n = 0;
  return {
    active,
    watchPosition: () => new Promise<string>((res) => setTimeout(() => { const id = `w${++n}`; active.add(id); res(id); }, 20)),
    clearWatch: ({ id }: { id: string }) => { active.delete(id); },
  };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 0.15.6 までの run.ts と同じ形（番号が入る前の片付けは何もしない）では監視が残る
{
  const g = fakeGeo();
  let watchId: string | null = null;
  g.watchPosition().then((id) => (watchId = id));
  if (watchId) g.clearWatch({ id: watchId }); // 番号が返る前に画面を離れた
  await wait(50);
  assert.equal(g.active.size, 1, '古い形では監視が残る（再現）');
}
// guardedWatch：番号が返る前に片付けても、返った時点で止める
{
  const g = fakeGeo();
  const w = guardedWatch(() => g.watchPosition(), (id) => g.clearWatch({ id }));
  w.stop();
  await w.done;
  assert.equal(g.active.size, 0, '開始の前に片付けても残らない');
}
// guardedWatch：番号が返ったあとに片付ければ、すぐ止める。2回呼んでもよい
{
  const g = fakeGeo();
  const w = guardedWatch(() => g.watchPosition(), (id) => g.clearWatch({ id }));
  await w.done;
  assert.equal(g.active.size, 1);
  w.stop();
  w.stop();
  assert.equal(g.active.size, 0, '開始のあとに片付ければ止まる');
}
// 開始に失敗しても、片付けで例外にならない（失敗は done で受け取る）
{
  const w = guardedWatch(() => Promise.reject(new Error('許可なし')), () => assert.fail('呼ばれない'));
  w.stop();
  await assert.rejects(w.done);
}
console.log('watch ok');
