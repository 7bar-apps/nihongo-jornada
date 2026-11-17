// Conteúdo do currículo: indexação (pura) + carregamento via fetch (navegador).
import { kanjiPermitidos } from './engine/kanji-gate.js';
import { piores } from './engine/estatisticas.js';

// Indexa um bundle { curriculo, modulos, kana } já carregado.
//   modulo(id)            -> módulo cru | undefined
//   stopItems(stop)       -> { novos, revisao, frases } da parada
//   moduleItems(moduloId) -> todos os itens estudáveis do módulo
//   byId(id)              -> vocab, frase ou kana | undefined
//   gramatica(moduloId)   -> gramática do módulo | undefined
export function indexContent(bundle) {
  const modulos = bundle.modulos || {};
  const kana = bundle.kana || [];

  const porId = {};
  for (const k of kana) porId[k.id] = k;
  for (const mod of Object.values(modulos)) {
    for (const v of mod.vocab || []) porId[v.id] = v;
    for (const f of mod.frases || []) porId[f.id] = f;
  }

  // Itens de uma lição (lista de vocabulário, ou kana filtrado por grupo).
  // Caracteres de uma lição (kana filtrado por grupo) ou vocabulário da lição temática.
  function itensDaLicao(mod, licao) {
    if (mod.fonte === 'kana') {
      const grupos = licao.grupos || [];
      return kana.filter((k) => k.tipo === mod.tipoKana && grupos.includes(k.grupo));
    }
    return (licao.vocab || []).map((id) => porId[id]).filter(Boolean);
  }
  const palavrasDaLicao = (licao) => (licao.palavras || []).map((id) => porId[id]).filter(Boolean);
  const frasesDaLicao = (licao) => (licao.frases || []).map((id) => porId[id]).filter(Boolean);

  function stopItems(stop) {
    const mod = modulos[stop.moduloId];
    if (!mod) return { novos: [], revisao: [], frases: [] };
    const licoes = mod.licoes || [];

    if (stop.tipo === 'desafio') {
      const palavras = mod.fonte === 'kana' ? mod.vocab || [] : [];
      return {
        novos: [],
        revisao: [...licoes.flatMap((l) => itensDaLicao(mod, l)), ...palavras],
        frases: mod.frases || [],
      };
    }
    const licao = licoes[stop.indice];
    if (!licao) return { novos: [], revisao: [], frases: [] };

    // Paradas laterais de kana: só escrita (caracteres) ou só palavras.
    if (stop.tipo === 'escrita') return { novos: itensDaLicao(mod, licao), revisao: [], frases: [] };
    if (stop.tipo === 'palavras') return { novos: palavrasDaLicao(licao), revisao: [], frases: [] };

    // Lição na trilha principal. Em kana, também as palavras desta lição e das
    // anteriores (todas formadas só com sílabas já estudadas), para a lição mista.
    return {
      novos: itensDaLicao(mod, licao),
      revisao: licoes.slice(0, stop.indice).flatMap((l) => itensDaLicao(mod, l)),
      // Frases desta aula e, como revisão, as das aulas anteriores do módulo.
      frases: [...frasesDaLicao(licao), ...licoes.slice(0, stop.indice).flatMap(frasesDaLicao)],
      palavras: mod.fonte === 'kana' ? licoes.slice(0, stop.indice + 1).flatMap(palavrasDaLicao) : [],
    };
  }

  function moduleItems(moduloId) {
    const mod = modulos[moduloId];
    if (!mod) return [];
    return (mod.licoes || []).flatMap((l) => itensDaLicao(mod, l));
  }

  // Listas para as estatísticas, na ordem do currículo (módulos da trilha).
  const daTrilha = () => (bundle.curriculo.modulos || []).map((m) => modulos[m.id]).filter((m) => m && m.nivel);
  const itensKanji = () => daTrilha().flatMap((m) => (m.vocab || []).filter((v) => v.onyomi && v.kanji));
  const itensVocab = () => daTrilha().flatMap((m) => (m.vocab || []).filter((v) => !v.onyomi));

  // Treino dos erros: os itens que você mais erra (palavras, kanji e kana), com
  // os kanji liberados até a parada mais avançada já concluída.
  function treinoItems(progress, stops) {
    const todos = [...kana, ...Object.values(modulos).flatMap((m) => m.vocab || [])];
    const revisao = piores(progress.cards || {}, todos, 15);
    const feitas = stops.filter((s) => !s.lateral && progress.paradas && progress.paradas[s.id] && progress.paradas[s.id].concluida);
    const ate = feitas[feitas.length - 1];
    const permitidos = ate ? kanjiPermitidos(bundle.curriculo, modulos, ate) : new Set();
    return { novos: [], revisao, frases: [], palavras: [], permitidos };
  }

  return {
    curriculo: bundle.curriculo,
    kana,
    itensKanji,
    itensVocab,
    treinoItems,
    modulos,
    strokes: bundle.strokes || {},
    modulo: (id) => modulos[id],
    // Itens da parada + os kanji já ensinados até ela (porta de kanji).
    stopItems: (stop) => ({ ...stopItems(stop), permitidos: kanjiPermitidos(bundle.curriculo, modulos, stop) }),
    moduleItems,
    byId: (id) => porId[id],
    gramatica: (moduloId) => modulos[moduloId] && modulos[moduloId].gramatica,
  };
}

// Carrega o currículo, os módulos e o kana a partir de /content. Só no navegador.
export async function loadBundle(base = 'content') {
  const ler = (nome) => fetch(`${base}/${nome}`).then((r) => r.json());
  const curriculo = await ler('curriculo.json');
  const arquivos = await Promise.all(curriculo.modulos.map((m) => ler(m.arquivo)));
  const modulos = Object.fromEntries(curriculo.modulos.map((m, i) => [m.id, arquivos[i]]));
  const kana = await ler('kana.json');
  const strokes = await ler('strokes.json').catch(() => ({})); // sem traços → app segue sem escrita
  return { curriculo, modulos, kana, strokes };
}
