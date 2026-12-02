// IME simples de romaji → hiragana (estilo "wāpuro"). Converte o que o aluno
// digita no teclado comum em hiragana ao vivo. Fonético, como um IME de verdade:
// as partículas são digitadas pelo som (は = "ha", を = "wo", へ = "he").
//
// `toKana` é idempotente sobre kana já convertido e, no modo IME (padrão), deixa
// visível a cauda ainda incompleta ("k", "ky", "n" final) enquanto se digita.
// `normalizarResposta`/`respostaCerta` servem para corrigir a resposta.

// Tabela de sílabas. Dígrafos e alternativas (si=shi, tu=tsu, hu=fu, zi=ji…).
const TABELA = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', si: 'し', shi: 'し', su: 'す', se: 'せ', so: 'そ',
  za: 'ざ', zi: 'じ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', ti: 'ち', chi: 'ち', tu: 'つ', tsu: 'つ', te: 'て', to: 'と',
  da: 'だ', di: 'ぢ', du: 'づ', dzu: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', hu: 'ふ', fu: 'ふ', he: 'へ', ho: 'ほ',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wi: 'ゐ', we: 'ゑ', wo: 'を', vu: 'ゔ',
  n: 'ん', nn: 'ん', "n'": 'ん', 'xn': 'ん',
  // yōon (dígrafos)
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
  gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ',
  dya: 'ぢゃ', dyu: 'ぢゅ', dyo: 'ぢょ',
  nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
  pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
  // kana pequenos soltos (x/l + vogal), úteis para formar combinações à mão
  xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ', la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ',
  xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', xtu: 'っ', xtsu: 'っ', ltu: 'っ',
  '-': 'ー',
};

const VOGAIS = new Set(['a', 'i', 'u', 'e', 'o']);
// Consoantes que geminam (dobradas → っ). 'n' fica de fora (vira ん).
const GEMINA = new Set('kstphmyrwgzdbcjfv'.split(''));
const ehLetra = (c) => c >= 'a' && c <= 'z';

// Maior token da tabela que casa a partir de i (até 4 letras). Retorna [kana, tam].
function casar(s, i) {
  for (let len = 4; len >= 1; len--) {
    const trecho = s.slice(i, i + len);
    if (TABELA[trecho] !== undefined) return [TABELA[trecho], len];
  }
  return null;
}

// Converte romaji → hiragana. ime=true (padrão): deixa a cauda incompleta visível
// e mantém um "n" final como "n" (ainda pode virar な… ou ん). ime=false: fecha
// o "n" final em ん (para corrigir a resposta).
export function toKana(entrada, { ime = true } = {}) {
  const s = String(entrada).toLowerCase();
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (!ehLetra(c) && c !== "'" && c !== '-') { out += c; i += 1; continue; }

    // 'n' silábico (ん). O apóstrofo força o fim do ん (hon'ya → ほんや). Antes de
    // consoante (inclusive outro n) vira ん consumindo só um n, então "nni" = ん+に.
    if (c === 'n') {
      const prox = s[i + 1];
      if (prox === "'") { out += 'ん'; i += 2; continue; }
      if (prox && ehLetra(prox) && prox !== 'y' && !VOGAIS.has(prox)) { out += 'ん'; i += 1; continue; }
      if (!prox) { // fim: no IME deixa "n"; na correção fecha em ん
        out += ime ? 'n' : 'ん'; i += 1; continue;
      }
      // prox é vogal ou 'y' → na/ni/nya…: cai no casamento normal abaixo
    }

    // Sokuon: consoante que gemina seguida da mesma consoante (ou "tc" de "tch").
    const prox = s[i + 1];
    if (GEMINA.has(c) && prox && (prox === c || (c === 't' && prox === 'c'))) {
      out += 'っ'; i += 1; continue;
    }

    const m = casar(s, i);
    if (m) { out += m[0]; i += m[1]; continue; }

    // Sem token (cauda parcial, ex.: "k", "ky"): mostra a letra crua.
    out += c; i += 1;
  }
  return out;
}

// Normaliza uma resposta digitada para comparar: converte romaji→kana fechando o
// "n" final, tira espaços das pontas e espaços internos.
export function normalizarResposta(entrada) {
  return toKana(String(entrada).trim(), { ime: false }).replace(/\s+/g, '');
}

// A resposta digitada está certa? Compara contra a leitura-alvo (kana) e, se
// houver, contra uma lista de leituras também aceitas. Aceita digitar em romaji
// ou já em kana.
export function respostaCerta(digitado, alvo, aceitas = []) {
  const n = normalizarResposta(digitado);
  if (!n) return false;
  const alvos = [alvo, ...aceitas].filter(Boolean).map((a) => normalizarResposta(a));
  return alvos.includes(n);
}
