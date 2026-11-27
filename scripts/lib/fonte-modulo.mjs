// Fonte compacta de módulo → JSON do app. Lógica pura (sem disco).
//
// Formato (uma linha por item; '#' inicia comentário):
//   id: transporte            titulo: Transporte      tema: forma て
//   cenario: estrada          prefixo: tr             nivel: N4
//   gramatica: Título | explicação em português
//   ## Título da lição        (exatamente 3 lições)
//   漢字|かな|português[|emoji]                   palavra
//   漢|かな|significado|ON,ON|kun,kun             kanji (módulo de kanji)
//   ## frases
//   朝（あさ）、{0}を食（た）べます。|ごはん|De manhã, como arroz.
//   次（つぎ）で{0}ください。|降りて|Desça na próxima.|乗って,待って,急いで
// A frase é escrita com furigana entre （）; o template sai sem ela. As
// alternativas erradas vêm do 4º campo ou, sem ele, das outras palavras da
// mesma lição da resposta.
import { kanaToRomaji } from '../../app/src/ui/ruby.js';

const CAMPOS = ['id', 'titulo', 'tema', 'cenario', 'prefixo', 'nivel', 'gramatica', 'dividir', 'tofugu', 'cena'];

export function parseFonte(texto) {
  const meta = {};
  const licoes = [];
  const frases = [];
  let secao = null;
  for (const bruta of texto.split(/\r?\n/)) {
    const linha = bruta.replace(/\s+#.*$/, '').trim();
    if (!linha || linha.startsWith('#') && !linha.startsWith('##')) continue;
    if (linha.startsWith('##')) {
      const t = linha.slice(2).trim();
      if (t.toLowerCase() === 'frases') secao = 'frases';
      else { secao = 'licao'; licoes.push({ titulo: t, itens: [] }); }
      continue;
    }
    const m = linha.match(/^([a-z]+):\s*(.*)$/);
    if (!secao && m && CAMPOS.includes(m[1])) { meta[m[1]] = m[2].trim(); continue; }
    // Blocos especiais dentro de uma lição: montar, leitura e as perguntas (q:).
    if (secao === 'licao') {
      const lic = licoes[licoes.length - 1];
      if (linha.startsWith('montar:')) {
        const [dir, prompt, blocos, extras] = linha.slice(7).split('|').map((s) => s.trim());
        (lic.montar = lic.montar || []).push({ direcao: dir, prompt, blocos: (blocos || '').split('/').map((s) => s.trim()).filter(Boolean), extras: (extras || '').split('/').map((s) => s.trim()).filter(Boolean) });
        continue;
      }
      if (linha.startsWith('leitura:')) {
        const [texto, furigana] = linha.slice(8).split('|').map((s) => s.trim());
        (lic.leitura = lic.leitura || []).push({ texto, furigana: furigana || texto, perguntas: [] });
        continue;
      }
      if (linha.startsWith('q:')) {
        const le = (lic.leitura || [])[lic.leitura.length - 1];
        if (!le) throw new Error(`"q:" sem "leitura:" antes na lição "${lic.titulo}"`);
        const [pergunta, resposta, opcoes] = linha.slice(2).split('|').map((s) => s.trim());
        le.perguntas.push({ pergunta, resposta, opcoes: (opcoes || '').split('/').map((s) => s.trim()).filter(Boolean) });
        continue;
      }
    }
    const p = linha.split('|').map((s) => s.trim());
    if (secao === 'licao') licoes[licoes.length - 1].itens.push(p);
    else if (secao === 'frases') frases.push(p);
    else throw new Error(`linha fora de seção: "${linha}"`);
  }
  return { meta, licoes, frases };
}

// Embaralhamento determinístico (mesma fonte → mesmo JSON).
function semente(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
}

const semFurigana = (s) => s.replace(/（[^）]*）/g, '');

// "dividir: 5" quebra cada seção em lições de até 5 itens, de tamanhos
// equilibrados (19 → 5+5+5+4), com título "Seção (1/4)".
function dividirLicoes(licoes, n) {
  return licoes.flatMap((l) => {
    const partes = Math.ceil(l.itens.length / n);
    if (partes <= 1) return [l];
    const tam = Math.ceil(l.itens.length / partes);
    return Array.from({ length: partes }, (_, k) => ({
      titulo: `${l.titulo} (${k + 1}/${partes})`,
      itens: l.itens.slice(k * tam, (k + 1) * tam),
    })).filter((p) => p.itens.length);
  });
}

export function montarModulo(texto) {
  const parsed = parseFonte(texto);
  const { meta, frases } = parsed;
  const licoes = meta.dividir ? dividirLicoes(parsed.licoes, Number(meta.dividir)) : parsed.licoes;
  for (const c of ['id', 'titulo', 'prefixo']) if (!meta[c]) throw new Error(`campo "${c}" obrigatório`);
  const nivel = meta.nivel || 'N4';
  const usados = new Set();
  const novoId = (base) => {
    let id = `${meta.prefixo}-${base}`, n = 2;
    while (usados.has(id)) id = `${meta.prefixo}-${base}${n++}`;
    usados.add(id);
    return id;
  };

  const vocab = [];
  const porForma = {}; // forma escrita → { item, licao }
  const licoesJson = licoes.map((l, i) => {
    const ids = l.itens.map(([kanji, kana, pt, a, b]) => {
      if (!kana || !pt) throw new Error(`item incompleto na lição "${l.titulo}": ${kanji}`);
      const romaji = kanaToRomaji(kana);
      const v = { id: novoId(romaji.replace(/[^a-z]/g, '') || 'x'), kanji: kanji && /[一-鿿々]/.test(kanji) ? kanji : undefined, kana, romaji, pt, nivel, tags: [meta.id] };
      if (a && /^[ァ-ヿ,、]+$/.test(a)) { v.onyomi = a.split(/[,、]/); v.kunyomi = b ? b.split(/[,、]/) : []; }
      else if (a) v.emoji = a;
      vocab.push(v);
      porForma[kanji || kana] = { v, licao: i };
      return v.id;
    });
    // Kanji ensinados nesta aula = linhas de kanji (com on'yomi) da aula.
    const kanji = ids.map((id) => vocab.find((v) => v.id === id)).filter((v) => v.onyomi && v.kanji).map((v) => v.kanji);
    const licJson = { id: `${meta.id}-${i + 1}`, titulo: l.titulo, vocab: ids, frases: [], kanji };
    if (l.montar && l.montar.length) {
      licJson.montar = l.montar.map((mo, j) => ({ id: `${meta.id}-${i + 1}-m${j + 1}`, direcao: mo.direcao, prompt: mo.prompt, blocos: mo.blocos, extras: mo.extras }));
    }
    if (l.leitura && l.leitura.length) {
      licJson.leitura = l.leitura.map((le, j) => ({ id: `${meta.id}-${i + 1}-l${j + 1}`, nivel, texto: le.texto, furigana: le.furigana, perguntas: le.perguntas }));
    }
    return licJson;
  });

  const rng = semente(meta.id);
  const frasesJson = frases.map(([furi, resposta, pt, erradas], k) => {
    const alvo = porForma[resposta];
    const lic = alvo ? alvo.licao : k % licoesJson.length;
    const vocabLic = () => vocab
      .filter((v) => licoesJson[lic].vocab.includes(v.id) && (v.kanji || v.kana) !== resposta)
      .map((v) => v.kanji || v.kana);
    const baralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let outros;
    if (erradas) {
      outros = erradas.split(/[,、]/).map((s) => s.trim()).filter(Boolean);
      // Menos de 3 distratores do autor → completa com vocabulário da lição, para
      // sempre fechar 4 opções (necessário nos simulados). Os do autor vêm antes.
      if (outros.length < 3) outros = [...outros, ...baralhar(vocabLic().filter((x) => x && !outros.includes(x)))];
      else baralhar(outros);
    } else {
      outros = baralhar(vocabLic());
    }
    const opcoes = [resposta, ...outros.slice(0, 3)];
    for (let i = opcoes.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opcoes[i], opcoes[j]] = [opcoes[j], opcoes[i]]; }
    const id = `${meta.prefixo}-frase-${k + 1}`;
    licoesJson[lic].frases.push(id);
    // Leitura em kana das alternativas que são palavras do vocabulário com
    // kanji: o app mostra a kana enquanto o kanji não foi ensinado.
    const leituras = {};
    for (const o of opcoes) {
      const w = vocab.find((v) => v.kanji === o);
      if (w) leituras[o] = w.kana;
    }
    return { id, template: semFurigana(furi), furigana: furi, resposta, opcoes, leituras, pt, nivel, usa: alvo ? [alvo.v.id] : [] };
  });

  const modulo = { id: meta.id, licoes: licoesJson, vocab, frases: frasesJson };
  if (meta.nivel) modulo.nivel = meta.nivel;
  if (meta.cena) modulo.cena = meta.cena;
  if (meta.gramatica) {
    const [titulo, ...resto] = meta.gramatica.split('|');
    modulo.gramatica = { titulo: titulo.trim(), explicacao_pt: resto.join('|').trim(), exemplos: frasesJson.slice(0, 3).map((f) => f.id) };
    if (meta.tofugu) modulo.gramatica.link = meta.tofugu;
  }
  // JSON não guarda campos undefined; limpa para comparar em testes.
  const json = JSON.parse(JSON.stringify(modulo));
  const curriculo = { id: meta.id, titulo: meta.titulo, tema: meta.tema || '', tipo: 'tronco', cenario: meta.cenario || 'estrada', arquivo: `mod-${meta.id}.json`, ...(meta.cena ? { cena: meta.cena } : {}) };
  return { modulo: json, curriculo };
}
