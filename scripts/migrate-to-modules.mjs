// Reorganiza o conteúdo das Aulas 1–3 em módulos da jornada (execução única).
// Lê app/content/aula-0X.json e escreve curriculo.json + mod-*.json.
// Itens que não couberam nos módulos 1–5 vão para scripts/pendentes-plano-b.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const DIR = join(AQUI, '..', 'app', 'content');
const ler = (n) => JSON.parse(readFileSync(join(DIR, n), 'utf8'));
const gravar = (n, d) => writeFileSync(join(DIR, n), JSON.stringify(d, null, 2) + '\n');

const aulas = [ler('aula-01.json'), ler('aula-02.json'), ler('aula-03.json')];
const vocab = Object.fromEntries(aulas.flatMap((a) => a.vocab).map((v) => [v.id, v]));
const frases = Object.fromEntries(aulas.flatMap((a) => a.frases).map((f) => [f.id, f]));
const gram = Object.fromEntries(aulas.flatMap((a) => a.gramatica).map((g) => [g.id, g]));
const usados = new Set();
const pegar = (ids) => ids.map((id) => {
  if (!vocab[id]) throw new Error('vocab inexistente: ' + id);
  usados.add(id);
  return vocab[id];
});
// Frase existente com ajustes (para não usar palavra ainda não ensinada).
const frase = (id, ajustes = {}) => ({ ...frases[id], ...ajustes });

function modulo(id, gramatica, licoes, listaFrases) {
  return {
    id,
    gramatica,
    licoes: licoes.map((l, i) => ({ id: `${id}-${i + 1}`, titulo: l.titulo, vocab: l.vocab, frases: l.frases || [] })),
    vocab: pegar(licoes.flatMap((l) => l.vocab)),
    frases: listaFrases,
  };
}

// ---------- Kana ----------
const licoesKana = (id) => [
  { id: `${id}-1`, titulo: 'Vogais e linhas K, S, T', grupos: ['vogais', 'k', 's', 't'] },
  { id: `${id}-2`, titulo: 'Linhas N, H, M, Y, R, W e ん', grupos: ['n', 'h', 'm', 'y', 'r', 'w', 'n-final'] },
  { id: `${id}-3`, titulo: 'Sons sonoros e combinações', grupos: ['g', 'z', 'd', 'b', 'p', 'ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'by', 'py'] },
];
gravar('mod-hiragana.json', { id: 'hiragana', fonte: 'kana', tipoKana: 'hiragana', licoes: licoesKana('hiragana') });
gravar('mod-katakana.json', { id: 'katakana', fonte: 'kana', tipoKana: 'katakana', licoes: licoesKana('katakana') });

// ---------- 3. Apresentações (は, です) ----------
gravar('mod-apresentacoes.json', modulo(
  'apresentacoes',
  {
    titulo: 'は e です',
    explicacao_pt: 'A partícula は (escrita "ha", lida "wa") marca o tema da frase: mostra sobre o que se está falando. です fecha a frase de forma educada, como o nosso "ser". Estrutura: A は B です. Para dizer do que você gosta: [coisa] が好きです.',
    exemplos: ['a1-frase-nome', 'a1-frase-nacionalidade', 'a1-frase-gosto'],
  },
  [
    { titulo: 'Quem sou eu', frases: ['a1-frase-nome', 'a1-frase-nacionalidade'],
      vocab: ['a2-watashi', 'a2-namae', 'a2-gakusei', 'a2-nihonjin', 'a3-suki', 'a1-anime', 'a1-ongaku', 'a1-hon'] },
    { titulo: 'Do que eu gosto', frases: ['a1-frase-gosto'],
      vocab: ['a1-tabemono', 'a1-ryokou', 'a1-game', 'a1-eiga', 'a1-supootsu', 'a1-ryouri', 'a1-koohii', 'a1-e', 'a1-uta', 'a1-dokusho'] },
    { titulo: 'Mais gostos',
      vocab: ['a1-doubutsu', 'a1-manga', 'a1-sakkaa', 'a1-neko', 'a1-inu', 'a1-kamera', 'a1-shashin', 'a1-dansu', 'a1-okashi', 'a1-fasshon'] },
  ],
  [
    frase('a1-frase-nome', { opcoes: ['マリア', '本', '猫', '映画'], usa: ['a2-watashi'] }),
    frase('a1-frase-nacionalidade', { usa: ['a2-watashi'] }),
    frase('a1-frase-gosto', { opcoes: ['アニメ', '私', '名前', '学生'], usa: ['a2-watashi', 'a3-suki', 'a1-anime'] }),
  ]
));

// ---------- Ramo: Profissões (ですか, じゃない) ----------
gravar('mod-profissoes.json', modulo(
  'profissoes',
  {
    titulo: 'Perguntas com ですか e a negativa じゃない',
    explicacao_pt: 'Colocar か no fim transforma a frase em pergunta: A は B ですか. Para negar de forma informal usa-se じゃない no lugar de です (a forma educada é ではありません).',
    exemplos: ['pf-f1', 'pf-f2'],
  },
  [
    { titulo: 'Saúde e ensino', frases: ['pf-f1'],
      vocab: ['a1-sensei', 'a1-isha', 'a1-kangoshi', 'a1-yakuzaishi', 'a1-haisha', 'a1-bengoshi'] },
    { titulo: 'Serviço público e lojas', frases: ['pf-f2'],
      vocab: ['a1-keisatsukan', 'a1-shouboushi', 'a1-koumuin', 'a1-ginkouin', 'a1-tenin', 'a1-ryourinin'] },
    { titulo: 'Ofícios e tecnologia', frases: ['pf-f3'],
      vocab: ['a1-biyoushi', 'a1-untenshu', 'a1-kenchikuka', 'a1-enjinia', 'a1-puroguramaa', 'a1-nouka'] },
  ],
  [
    { id: 'pf-f1', template: '田中さんは{0}ですか。', furigana: 'たなかさんは{0}ですか。', resposta: '先生',
      opcoes: ['先生', '本', '音楽', '映画'], pt: 'O Sr. Tanaka é professor?', romaji: 'Tanaka-san wa sensei desu ka.', usa: ['a1-sensei'] },
    { id: 'pf-f2', template: '私は店員{0}。', furigana: 'わたしはてんいん{0}。', resposta: 'じゃない',
      opcoes: ['じゃない', 'ですか', 'が好き', 'は'], pt: 'Eu não sou funcionário de loja.', romaji: 'Watashi wa ten\'in janai.', usa: ['a2-watashi', 'a1-tenin'] },
    { id: 'pf-f3', template: '私は{0}です。', furigana: 'わたしは{0}です。', resposta: 'プログラマー',
      opcoes: ['プログラマー', 'コーヒー', 'サッカー', 'アニメ'], pt: 'Eu sou programador.', romaji: 'Watashi wa puroguramaa desu.', usa: ['a2-watashi', 'a1-puroguramaa'] },
  ]
));

// ---------- 4. Pessoas (pronomes, ではありません, か) ----------
gravar('mod-pessoas.json', modulo(
  'pessoas',
  {
    titulo: 'Pronomes, ではありません e か',
    explicacao_pt: `${gram['a2-desu'].explicacao_pt} ${gram['a2-ka'].explicacao_pt}`,
    exemplos: ['a2-frase-01', 'a2-frase-neg', 'a2-frase-02'],
  },
  [
    { titulo: 'Gente', frases: ['a2-frase-01'],
      vocab: ['a2-hito', 'a2-otoko', 'a2-onna', 'a2-kodomo', 'a2-tomodachi', 'a2-otona'] },
    { titulo: 'Você, ele, ela', frases: ['a2-frase-02'],
      vocab: ['a2-anata', 'a2-kare', 'a2-kanojo', 'a2-dare', 'a2-minna', 'a2-jibun'] },
    { titulo: 'Outros jeitos de dizer "eu"', frases: ['a2-frase-neg'],
      vocab: ['a2-boku', 'a2-ore', 'a2-kimi', 'a2-myouji', 'a2-yuumei', 'a2-kaishain'] },
  ],
  [
    frase('a2-frase-01', { opcoes: ['学生', '友達', '子供', '大人'], usa: ['a2-watashi', 'a2-gakusei'] }),
    frase('a2-frase-02', { resposta: '学生', opcoes: ['学生', '男', '名前', '子供'], pt: 'Ela é estudante.',
      romaji: 'Kanojo wa gakusei desu.', usa: ['a2-kanojo', 'a2-gakusei'] }),
    frase('a2-frase-neg', { template: '田中さんは学生{0}。', furigana: 'たなかさんはがくせい{0}。',
      opcoes: ['ではありません', 'ですか', 'が好き', 'は'], pt: 'O Sr. Tanaka não é estudante.',
      romaji: 'Tanaka-san wa gakusei dewa arimasen.', usa: ['a2-gakusei'] }),
  ]
));

// ---------- 5. Família (と, も, を) ----------
gravar('mod-familia.json', modulo(
  'familia',
  {
    titulo: 'と, も e を',
    explicacao_pt: `${gram['a3-to'].explicacao_pt} ${gram['a3-mo'].explicacao_pt} ${gram['a3-o'].explicacao_pt}`,
    exemplos: ['a3-frase-to', 'a3-frase-mo', 'a3-frase-o'],
  },
  [
    { titulo: 'Minha família', frases: ['a3-frase-familia'],
      vocab: ['a2-kazoku', 'a3-chichi', 'a3-haha', 'a3-ani', 'a3-ane', 'a3-otouto', 'a3-imouto', 'a3-sofu', 'a3-sobo'] },
    { titulo: 'A família dos outros', frases: ['a3-frase-mo'],
      vocab: ['a3-otousan', 'a3-okaasan', 'a3-oniisan', 'a3-oneesan', 'a3-otto', 'a3-tsuma', 'a3-ie', 'a3-gakkou'] },
    { titulo: 'O dia em família', frases: ['a3-frase-to', 'a3-frase-o'],
      vocab: ['a3-gohan', 'a3-mainichi', 'a3-ikimasu', 'a3-mimasu', 'a3-isshoni', 'a3-tanoshii', 'a3-jikan', 'a3-shuumatsu', 'a3-taisetsu'] },
  ],
  [
    frase('a3-frase-familia', { opcoes: ['五人', '学校', '毎日', '家'], usa: ['a2-watashi', 'a2-kazoku'] }),
    frase('a3-frase-to', { usa: ['a2-watashi', 'a2-tomodachi', 'a3-gakkou', 'a3-ikimasu'] }),
    frase('a3-frase-mo', { usa: ['a2-watashi', 'a2-gakusei'] }),
    frase('a3-frase-o', { usa: ['a1-hon'] }),
  ]
));

// ---------- Currículo ----------
gravar('curriculo.json', {
  titulo: 'Nihongo — a jornada do samurai',
  modulos: [
    { id: 'hiragana', titulo: 'Hiragana', tema: 'Os sons do japonês', tipo: 'tronco', cenario: 'vila', arquivo: 'mod-hiragana.json' },
    { id: 'katakana', titulo: 'Katakana', tema: 'Palavras estrangeiras', tipo: 'tronco', requer: 'hiragana', cenario: 'vila', arquivo: 'mod-katakana.json' },
    { id: 'apresentacoes', titulo: 'Apresentações', tema: 'は e です', tipo: 'tronco', requer: 'katakana', cenario: 'vila', arquivo: 'mod-apresentacoes.json' },
    { id: 'profissoes', titulo: 'Profissões', tema: 'ですか e じゃない', tipo: 'ramo', requer: 'apresentacoes', lado: 'direita', cenario: 'vila', arquivo: 'mod-profissoes.json' },
    { id: 'pessoas', titulo: 'Pessoas', tema: 'Pronomes, ではありません, か', tipo: 'tronco', requer: 'apresentacoes', cenario: 'arrozal', arquivo: 'mod-pessoas.json' },
    { id: 'familia', titulo: 'Família', tema: 'と, も e を', tipo: 'tronco', requer: 'pessoas', cenario: 'arrozal', arquivo: 'mod-familia.json' },
  ],
});

// ---------- Sobras para o Plano B ----------
const pendentes = Object.values(vocab).filter((v) => !usados.has(v.id));
writeFileSync(join(AQUI, 'pendentes-plano-b.json'), JSON.stringify(pendentes, null, 2) + '\n');
console.log(`módulos gravados; ${usados.size} itens usados, ${pendentes.length} pendentes para o Plano B`);
