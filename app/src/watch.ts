// 位置情報の監視の開始と片付け（Capacitor に依存しない部分。テストで偽の監視を渡せるように分けた）。
// watchPosition は番号を非同期で返すので、番号が返る前に画面を離れると clearWatch を呼べず、監視が残っていた。
// 片付けが先に来たら印を付けておき、番号が返った時点で止める。
export function guardedWatch(start: () => Promise<string>, clear: (id: string) => unknown): { done: Promise<string>; stop: () => void } {
  let id: string | null = null;
  let stopped = false;
  const done = start().then((x) => {
    if (stopped) clear(x);
    else id = x;
    return x;
  });
  return {
    done,
    stop: () => {
      if (stopped) return;
      stopped = true;
      if (id !== null) clear(id);
    },
  };
}
