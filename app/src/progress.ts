// コースの進み具合（Capacitor に依存しない部分）。
// パックが新しい版に入れ替わって地点が外れると、コースの地点の並び（pts）が詰まる。
// 答えた件数（results の数）を pts の番号に使うと、地点を飛ばしたり「n / 全体」がずれたりするので、
// まだ答えていない最初の地点を地点IDで探す。返す番号は、それより前にある（答えた）地点の数でもある。
export function nextIndex(pts: { id: string }[], results: { pointId: string }[]): number {
  const done = new Set(results.map((r) => r.pointId));
  const i = pts.findIndex((p) => !done.has(p.id));
  return i < 0 ? pts.length : i;
}

// いまのコースの地点のうち、答えた地点の結果だけ（外れた地点の結果は数えない）
export function resultsIn<R extends { pointId: string }>(pts: { id: string }[], results: R[]): R[] {
  const ids = new Set(pts.map((p) => p.id));
  return results.filter((r) => ids.has(r.pointId));
}
