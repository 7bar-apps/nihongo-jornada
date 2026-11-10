// Gera kana.json e numeros.json (conteúdo sistemático) de forma determinística.
// Rode: node scripts/build-content.mjs
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'content');

// ---------------- KANA ----------------
// Cada linha: [grupo, romaji[], hiragana[], katakana[]]
const linhas = [
  ['vogais', ['a', 'i', 'u', 'e', 'o'], 'あいうえお', 'アイウエオ'],
  ['k', ['ka', 'ki', 'ku', 'ke', 'ko'], 'かきくけこ', 'カキクケコ'],
  ['s', ['sa', 'shi', 'su', 'se', 'so'], 'さしすせそ', 'サシスセソ'],
  ['t', ['ta', 'chi', 'tsu', 'te', 'to'], 'たちつてと', 'タチツテト'],
  ['n', ['na', 'ni', 'nu', 'ne', 'no'], 'なにぬねの', 'ナニヌネノ'],
  ['h', ['ha', 'hi', 'fu', 'he', 'ho'], 'はひふへほ', 'ハヒフヘホ'],
  ['m', ['ma', 'mi', 'mu', 'me', 'mo'], 'まみむめも', 'マミムメモ'],
  ['y', ['ya', 'yu', 'yo'], 'やゆよ', 'ヤユヨ'],
  ['r', ['ra', 'ri', 'ru', 're', 'ro'], 'らりるれろ', 'ラリルレロ'],
  ['w', ['wa', 'wo'], 'わを', 'ワヲ'],
  ['n-final', ['n'], 'ん', 'ン'],
  // dakuten / handakuten
  ['g', ['ga', 'gi', 'gu', 'ge', 'go'], 'がぎぐげご', 'ガギグゲゴ'],
  ['z', ['za', 'ji', 'zu', 'ze', 'zo'], 'ざじずぜぞ', 'ザジズゼゾ'],
  ['d', ['da', 'di', 'du', 'de', 'do'], 'だぢづでど', 'ダヂヅデド'],
  ['b', ['ba', 'bi', 'bu', 'be', 'bo'], 'ばびぶべぼ', 'バビブベボ'],
  ['p', ['pa', 'pi', 'pu', 'pe', 'po'], 'ぱぴぷぺぽ', 'パピプペポ'],
  // yōon (combinações)
  ['ky', ['kya', 'kyu', 'kyo'], 'きゃきゅきょ', 'キャキュキョ'],
  ['sh', ['sha', 'shu', 'sho'], 'しゃしゅしょ', 'シャシュショ'],
  ['ch', ['cha', 'chu', 'cho'], 'ちゃちゅちょ', 'チャチュチョ'],
  ['ny', ['nya', 'nyu', 'nyo'], 'にゃにゅにょ', 'ニャニュニョ'],
  ['hy', ['hya', 'hyu', 'hyo'], 'ひゃひゅひょ', 'ヒャヒュヒョ'],
  ['my', ['mya', 'myu', 'myo'], 'みゃみゅみょ', 'ミャミュミョ'],
  ['ry', ['rya', 'ryu', 'ryo'], 'りゃりゅりょ', 'リャリュリョ'],
  ['gy', ['gya', 'gyu', 'gyo'], 'ぎゃぎゅぎょ', 'ギャギュギョ'],
  ['j', ['ja', 'ju', 'jo'], 'じゃじゅじょ', 'ジャジュジョ'],
  ['by', ['bya', 'byu', 'byo'], 'びゃびゅびょ', 'ビャビュビョ'],
  ['py', ['pya', 'pyu', 'pyo'], 'ぴゃぴゅぴょ', 'ピャピュピョ'],
];

// Divide uma string de kana em "letras" (yōon = 2 code points visuais, mas aqui
// cada combinação já vem como par; tratamos por índice de romaji).
function splitKana(str, romajiList) {
  const chars = [...str];
  // para yōon, cada item tem 2 chars (base + ゃ/ゅ/ょ)
  if (chars.length === romajiList.length) return chars;
  const out = [];
  for (let i = 0; i < chars.length; i += 2) out.push(chars[i] + chars[i + 1]);
  return out;
}

const kana = [];
for (const [grupo, romajiList, hira, kata] of linhas) {
  const h = splitKana(hira, romajiList);
  const k = splitKana(kata, romajiList);
  romajiList.forEach((r, i) => {
    kana.push({ id: `hira-${r}`, char: h[i], romaji: r, tipo: 'hiragana', grupo });
    kana.push({ id: `kata-${r}`, char: k[i], romaji: r, tipo: 'katakana', grupo });
  });
}

// ---------------- NÚMEROS ----------------
// Conforme a tabela do material (pág. 139): unidades, dezenas, centenas,
// milhares e dezenas de milhar — os blocos que a aula ensina.
const numeros = [
  [0, 'ぜろ', 'zero'], [1, 'いち', 'ichi'], [2, 'に', 'ni'], [3, 'さん', 'san'],
  [4, 'よん', 'yon'], [5, 'ご', 'go'], [6, 'ろく', 'roku'], [7, 'なな', 'nana'],
  [8, 'はち', 'hachi'], [9, 'きゅう', 'kyuu'], [10, 'じゅう', 'juu'],
  [20, 'にじゅう', 'nijuu'], [30, 'さんじゅう', 'sanjuu'], [40, 'よんじゅう', 'yonjuu'],
  [50, 'ごじゅう', 'gojuu'], [60, 'ろくじゅう', 'rokujuu'], [70, 'ななじゅう', 'nanajuu'],
  [80, 'はちじゅう', 'hachijuu'], [90, 'きゅうじゅう', 'kyuujuu'],
  [100, 'ひゃく', 'hyaku'], [200, 'にひゃく', 'nihyaku'], [300, 'さんびゃく', 'sanbyaku'],
  [400, 'よんひゃく', 'yonhyaku'], [500, 'ごひゃく', 'gohyaku'], [600, 'ろっぴゃく', 'roppyaku'],
  [700, 'ななひゃく', 'nanahyaku'], [800, 'はっぴゃく', 'happyaku'], [900, 'きゅうひゃく', 'kyuuhyaku'],
  [1000, 'せん', 'sen'], [2000, 'にせん', 'nisen'], [3000, 'さんぜん', 'sanzen'],
  [4000, 'よんせん', 'yonsen'], [5000, 'ごせん', 'gosen'], [6000, 'ろくせん', 'rokusen'],
  [7000, 'ななせん', 'nanasen'], [8000, 'はっせん', 'hassen'], [9000, 'きゅうせん', 'kyuusen'],
  [10000, 'いちまん', 'ichiman'], [20000, 'にまん', 'niman'], [30000, 'さんまん', 'sanman'],
  [40000, 'よんまん', 'yonman'], [50000, 'ごまん', 'goman'], [60000, 'ろくまん', 'rokuman'],
  [70000, 'ななまん', 'nanaman'], [80000, 'はちまん', 'hachiman'], [90000, 'きゅうまん', 'kyuuman'],
].map(([valor, kanaStr, romaji]) => ({ id: `num-${valor}`, valor, kana: kanaStr, romaji }));

writeFileSync(join(OUT, 'kana.json'), JSON.stringify(kana, null, 2) + '\n');
writeFileSync(join(OUT, 'numeros.json'), JSON.stringify(numeros, null, 2) + '\n');
console.log(`kana.json: ${kana.length} itens`);
console.log(`numeros.json: ${numeros.length} itens`);
