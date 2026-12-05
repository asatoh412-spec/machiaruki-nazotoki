// 答えの判定。
// アプリが機械的に吸収するのは、全角と半角、ひらがなとカタカナ、空白と記号、旧字体と新字体、ヶ・ケの違いだけ。
// 別名・通称・号などは、パックの accept に出典で確かめたものだけを書く（姓だけ・名だけは書かない）。

// 旧字体→新字体（地名・人名・寺社名で出やすいもの）
const KYUJI: Record<string, string> = {
  國: '国', 萬: '万', 藏: '蔵', 遙: '遥', 學: '学', 會: '会', 澤: '沢', 濱: '浜', 邊: '辺', 邉: '辺',
  齋: '斎', 齊: '斉', 廣: '広', 櫻: '桜', 舊: '旧', 驛: '駅', 寳: '宝', 寶: '宝', 圓: '円', 龍: '竜',
  鐵: '鉄', 靜: '静', 德: '徳', 惠: '恵', 眞: '真', 髙: '高', 﨑: '崎', 曾: '曽', 條: '条', 莊: '荘',
  縣: '県', 區: '区', 豐: '豊', 禮: '礼', 傳: '伝', 對: '対', 兒: '児', 圖: '図', 團: '団', 臺: '台',
  樂: '楽', 戰: '戦', 實: '実', 體: '体', 營: '営', 榮: '栄', 黑: '黒', 澁: '渋', 嶋: '島', 嶌: '島',
  瀧: '滝', 增: '増', 淺: '浅', 邨: '村', 冨: '富',
};

export function normalize(s: string): string {
  let t = s.normalize('NFKC').toLowerCase();
  t = [...t].map((c) => KYUJI[c] ?? c).join('');
  // カタカナ→ひらがな（ヶ・ヵは「け」「か」にそろえる）
  t = t.replace(/[ヶヵ]/g, (c) => (c === 'ヶ' ? 'け' : 'か'));
  t = t.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  t = t.replace(/ゖ/g, 'け').replace(/ゕ/g, 'か');
  // 空白・中黒・句読点・かっこを除く
  t = t.replace(/[\s・･·、。,.「」『』（）()〈〉【】"'”“’‘-]/g, '');
  return t;
}

export function isCorrect(input: string, accept: string[]): boolean {
  const x = normalize(input);
  if (!x) return false;
  return accept.some((a) => normalize(a) === x);
}

// 文字ごとに normalize と同じ変換をかけ、変換後の各文字が元の文のどこから来たかを残す。
// 半角カナの濁点・半濁点（ﾞﾟ）や結合文字の濁点は、直前の文字とまとめて1文字として扱う（NFKC で合成されるため）。
export function normalizeWithMap(s: string): { text: string; from: number[]; to: number[] } {
  let text = '';
  const from: number[] = [];
  const to: number[] = [];
  for (let i = 0; i < s.length; ) {
    let end = i + (s.codePointAt(i)! > 0xffff ? 2 : 1);
    while (end < s.length && /[゙゚ﾞﾟ]/.test(s[end])) end++;
    // from/to は text の UTF-16 の1単位ごとに積む（𠮷・絵文字・異体字セレクターのようなサロゲートペアは2単位）
    const n = normalize(s.slice(i, end));
    text += n;
    for (let j = 0; j < n.length; j++) {
      from.push(i);
      to.push(end);
    }
    i = end;
  }
  return { text, from, to };
}

// 現地のヒントの文から、答え（accept の表記）を〇〇に伏せる。
// 仕様（2026-11-12、あきの希望）：現地のヒントでは答えの文字を〇〇で伏せる。パックの文に伏せ漏れがあっても、表示の前にここで伏せる。
// 表記ゆれ（全角半角、かなの種類、旧字体、空白・記号）は判定と同じ規則で吸収して探す。1文字の答えは伏せない（ほかの語まで消えるため）。
export function maskAnswer(text: string, accept: string[], mask = '〇〇'): string {
  const { text: t, from, to } = normalizeWithMap(text);
  const keys = [...new Set(accept.map(normalize))].filter((k) => [...k].length >= 2);
  const hit = new Array<boolean>(t.length).fill(false);
  for (const k of keys) {
    for (let i = t.indexOf(k); i >= 0; i = t.indexOf(k, i + 1)) hit.fill(true, i, i + k.length);
  }
  // 伏せる範囲（元の文の位置）。続いて当たった文字は1つの〇〇にまとめる（間の空白・記号も含めて伏せる）
  const ranges: [number, number][] = [];
  for (let i = 0; i < t.length; i++) {
    if (!hit[i]) continue;
    if (i > 0 && hit[i - 1]) ranges[ranges.length - 1][1] = to[i];
    else ranges.push([from[i], to[i]]);
  }
  let out = '';
  let pos = 0;
  for (const [a, b] of ranges) {
    out += text.slice(pos, a) + mask;
    pos = b;
  }
  return out + text.slice(pos);
}
