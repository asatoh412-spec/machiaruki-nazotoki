// パックの形式の検査（端末内とテストで共用）
import type { Pack } from './types.ts';

export function validatePackShape(x: unknown): string[] {
  const errs: string[] = [];
  const p = x as Partial<Pack>;
  if (!p || typeof p !== 'object') return ['JSONの形式ではありません'];
  if (p.schema !== 'machiaruki-pack/1') errs.push(`形式が違います（schema: ${String(p.schema)}）`);
  if (!p.pack_id) errs.push('pack_id がありません');
  if (!Array.isArray(p.points) || p.points.length === 0) errs.push('地点がありません');
  if (!Array.isArray(p.stations) || p.stations.length === 0) errs.push('駅がありません');
  // 以下はアプリが読む前提の項目。欠けたまま保存すると、コースの組み立て・パックの一覧・出題の画面が開けなくなる
  const bbox = p.area?.bbox;
  if (!Array.isArray(bbox) || bbox.length !== 4 || bbox.some((v) => typeof v !== 'number')) errs.push('地区の範囲（area.bbox）がありません');
  if (!Array.isArray(p.attribution)) errs.push('出典の表示（attribution）がありません');
  if (!p.rules || typeof p.rules !== 'object') errs.push('決まり（rules）がありません');
  for (const st of Array.isArray(p.stations) ? p.stations : []) {
    if (!st || typeof st.lat !== 'number' || typeof st.lon !== 'number') errs.push(`駅 ${st?.name ?? ''}: 座標がありません`);
  }
  for (const pt of Array.isArray(p.points) ? p.points : []) {
    if (!pt || typeof pt !== 'object') {
      errs.push('地点の形式が違います');
      continue;
    }
    if (typeof pt.id !== 'string' || !pt.id) errs.push(`${pt.name}: 地点IDがありません`);
    if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number') errs.push(`${pt.name}: 座標がありません`);
    if (!Array.isArray(pt.hints) || pt.hints.length === 0 || pt.hints.some((h) => typeof h?.text !== 'string' || typeof h?.radius_m !== 'number')) errs.push(`${pt.name}: ヒントの形式が違います`);
    if (!Array.isArray(pt.seasonal)) errs.push(`${pt.name}: 季節の見どころ（seasonal）がありません`);
    if (!pt.answer?.accept?.length) errs.push(`${pt.name}: 答えがありません`);
    if (!pt.sources?.length) errs.push(`${pt.name}: 出典がありません`);
    if ((pt.onsite_hints ?? []).some((h) => typeof h?.text !== 'string')) errs.push(`${pt.name}: 現地のヒントの形式が違います`);
    if ((pt.images ?? []).some((im) => !im?.image_url || !im?.file_page)) errs.push(`${pt.name}: 画像の形式が違います`);
  }
  return errs;
}

