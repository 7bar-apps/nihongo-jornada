// Furigana: monta <ruby> com a leitura em cima do kanji. Puro.

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ruby(texto, leitura): <ruby>texto<rt>leitura</rt></ruby>.
// Sem leitura (ou igual ao texto), devolve só o texto escapado.
export function ruby(texto, leitura) {
  const t = escapeHtml(texto);
  if (!leitura || leitura === texto) return t;
  return `<ruby>${t}<rt>${escapeHtml(leitura)}</rt></ruby>`;
}

// romajiHint(texto, romaji): envolve o texto num span que mostra o romaji
// num balão (hover no PC, toque/foco no celular). Sem romaji, ou igual ao
// texto, devolve só o texto escapado — sem marcação nem balão vazio.
export function romajiHint(texto, romaji) {
  const t = escapeHtml(texto);
  if (!romaji || romaji === texto) return t;
  return `<span class="romaji-hint" data-romaji="${escapeHtml(romaji)}" tabindex="0">${t}</span>`;
}

// ---- Leitura (kana→romaji e dica no hover) ----

const KANA_BASE = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', を: 'wo', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ゔ: 'vu',
};
const SMALL_Y = { ゃ: 'a', ゅ: 'u', ょ: 'o' };

const paraHiragana = (ch) => {
  const c = ch.codePointAt(0);
  return c >= 0x30a1 && c <= 0x30f6 ? String.fromCodePoint(c - 0x60) : ch;
};
const EH_KANA = (ch) => /[ぁ-ゖァ-ヺーヽヾゝゞ]/.test(ch);

// Converte uma sequência de hiragana/katakana em romaji (Hepburn simples).
// Trata yoon (きょ), sokuon (っ) e vogal longa (ー). Não-kana passa inalterado.
// Partículas gramaticais: は→wa, へ→e, を→o quando fecham um token (seguidas de
// espaço, pontuação ou fim) e não são o 1º caractere. Evita falsos positivos
// como はな (ha), へや (he), mantendo これは→kore wa, がっこうへ→gakkou e.
const PARTICULA = { は: 'wa', へ: 'e', を: 'o' };
const FIM_TOKEN = /[\s、。，．・！？「」『』（）〜…_＿]/;

export function kanaToRomaji(texto) {
  const chars = [...String(texto)].map((ch) => (ch === 'ー' ? 'ー' : paraHiragana(ch)));
  let out = '';
  let sokuon = false;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === 'っ') { sokuon = true; continue; }
    if (ch === 'ー') { const v = (out.match(/[aeiou]$/) || [''])[0]; out += v; continue; }
    if (PARTICULA[ch] && i > 0) {
      const prox = chars[i + 1];
      if (prox === undefined || FIM_TOKEN.test(prox)) { out += PARTICULA[ch]; continue; }
    }
    let r = KANA_BASE[ch];
    if (r === undefined) { out += ch; continue; }
    const prox = chars[i + 1];
    if (prox && SMALL_Y[prox] && r.endsWith('i') && ch !== 'い') {
      const base = r.slice(0, -1);
      r = base + (/(sh|ch|j)$/.test(base) ? '' : 'y') + SMALL_Y[prox];
      i += 1;
    }
    if (sokuon) { r = r[0] + r; sokuon = false; }
    out += r;
  }
  return out;
}

// leituraHint(texto, {kana, romaji}): revela a leitura no hover/toque.
// Palavra com kanji (kana presente e ≠ texto) → dica = kana (furigana legível).
// Palavra só de kana → dica = romaji (de `romaji` ou de kanaToRomaji).
// Sem leitura útil → texto escapado, sem marcação.
export function leituraHint(texto, { kana, romaji } = {}) {
  const t = escapeHtml(texto);
  const temKanji = kana && kana !== texto;
  if (temKanji) {
    return `<span class="leitura-hint leitura-furi" data-hint="${escapeHtml(kana)}" tabindex="0">${t}</span>`;
  }
  const rom = romaji || ([...String(texto)].some(EH_KANA) ? kanaToRomaji(texto) : '');
  if (!rom || rom === texto) return t;
  return `<span class="leitura-hint leitura-romaji" data-hint="${escapeHtml(rom)}" tabindex="0">${t}</span>`;
}

// temKanji(s): a string tem ao menos um ideograma (kanji)?
export function temKanji(s) {
  return /[一-鿿々]/.test(String(s));
}

// rotuloOpcao(texto, { kana, esconder }): rótulo de uma OPÇÃO de resposta com a
// dica de leitura no hover — kanji → hiragana (quando a leitura `kana` é
// conhecida), kana → romaji. `esconder` (quando a leitura seria a própria
// resposta, ex.: a pergunta já é o romaji/kana) devolve só o texto, sem entregar
// nada. Sem leitura útil, também devolve só o texto escapado.
export function rotuloOpcao(texto, { kana, esconder } = {}) {
  if (esconder) return escapeHtml(texto);
  return leituraHint(texto, { kana });
}

// marcarKana(texto): envolve cada sequência de kana com leituraHint (romaji no
// hover) e escapa o restante (português, pontuação, kanji solto).
export function marcarKana(texto) {
  const s = String(texto);
  const re = /[ぁ-ゖァ-ヺー]+/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(s))) {
    out += escapeHtml(s.slice(last, m.index)) + leituraHint(m[0], {});
    last = m.index + m[0].length;
  }
  return out + escapeHtml(s.slice(last));
}
