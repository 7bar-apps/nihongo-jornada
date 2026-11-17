// Uso único: monta conteudo/trilha/n4-*.txt a partir de (a) cabeçalho e
// frases escritos aqui, (b) vocabulário das fontes temáticas antigas de
// conteudo/n4 e (c) kanji da meta N4 tirados de kanji-n4a/b/c, 2 por aula.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = process.argv[2];
const n4 = join(raiz, 'conteudo/n4');
const alvo = new Set(JSON.parse(readFileSync(join(raiz, 'conteudo/kanji-alvo.json'), 'utf8')).N4);

const linhas = (f) => readFileSync(join(n4, f), 'utf8').split(/\r?\n/);
// Kanji: linhas com on'yomi em katakana, só os da meta, sem repetir.
const vistos = new Set();
const kanji = ['kanji-n4a.txt', 'kanji-n4b.txt', 'kanji-n4c.txt'].flatMap(linhas)
  .filter((l) => /^[一-鿿]\|[^|]+\|[^|]+\|[ァ-ヿ,、]+/.test(l))
  .filter((l) => { const k = l[0]; if (!alvo.has(k) || vistos.has(k)) return false; vistos.add(k); return true; });
const faltam = [...alvo].filter((k) => !vistos.has(k));
if (faltam.length) throw new Error('kanji da meta sem linha de origem: ' + faltam.join(''));

// Vocabulário de um tema antigo: [titulo da seção, linha].
function vocabDe(tema) {
  let sec = '';
  const out = [];
  for (const l of linhas(`n4-${tema}.txt`)) {
    if (l.startsWith('## ')) { sec = l.slice(3).trim(); continue; }
    if (sec && sec.toLowerCase() !== 'frases' && l.includes('|') && !/^[a-z]+:/.test(l)) out.push([sec, l.trim()]);
  }
  return out;
}

const T = 'https://www.tofugu.com/japanese-grammar/';
const M = [
  ['nai', 'Não faço', 'forma ない', 'vida', 'vila', 'verb-negative-nai-form', 'De volta à vila, você conta o que NÃO faz mais no dia a dia.',
    'Forma ない | É o negativo informal: 食べない (não como). Grupo 2: troque る por ない (見る → 見ない). Grupo 1: troque o som final -u por -a + ない (書く → 書かない, 飲む → 飲まない; う vira わ: 買う → 買わない). Irregulares: する → しない, 来る → こない. ある vira simplesmente ない.',
    [['毎朝（まいあさ）コーヒーを飲（の）{0}。|まない|Não bebo café toda manhã.|みます,んで,もう', 'まない'],
     ['今日（きょう）は何（なに）もし{0}。|ない|Hoje não faço nada.|ます,て,た'],
     ['肉（にく）は食（た）べ{0}。|ない|Não como carne.|ます,て,る'],
     ['時間（じかん）が{0}。|ない|Não tenho tempo.|ある,あって,あり'],
     ['あしたは学校（がっこう）へ行（い）か{0}。|ない|Amanhã não vou à escola.|ます,て,った'],
     ['テレビはあまり見（み）{0}。|ない|Quase não vejo TV.|ます,て,た']]],
  ['ta', 'Eu fiz', 'forma た', 'viagem', 'estrada', 'verb-past-ta-form', 'Voltando de viagem, você conta para um amigo, sem formalidade, o que fez.',
    'Forma た | É o passado informal. Monte igual à forma て, trocando て por た e で por だ: 食べて → 食べた, 読んで → 読んだ, 行って → 行った. Negativo passado: ない → なかった (食べなかった).',
    [['京都（きょうと）へ行（い）っ{0}。|た|Fui a Quioto.|て,たい,ない'],
     ['おいしいすしを食（た）べ{0}。|た|Comi um sushi gostoso.|て,る,ない'],
     ['本（ほん）を読（よ）ん{0}。|だ|Li um livro.|で,た,だろう'],
     ['写真（しゃしん）をたくさん撮（と）っ{0}。|た|Tirei muitas fotos.|て,たら,ない'],
     ['ホテルは高（たか）くな{0}。|かった|O hotel não foi caro.|い,くて,った'],
     ['電車（でんしゃ）に乗（の）ら{0}。|なかった|Não peguei o trem.|ない,ます,なくて']]],
  ['jisho', 'Forma de dicionário', 'forma de dicionário', 'casa', 'vila', 'verb-plain-present-form', 'Em casa, a família conversa à vontade: nada de ます entre parentes.',
    'Forma de dicionário | É a forma "crua" do verbo, que aparece no dicionário e entre amigos: 食べる, 行く, する. Troque ます por ela: 食べます → 食べる, 書きます → 書く, 飲みます → 飲む. Com ことができる vira "consigo": 泳ぐことができる.',
    [['毎晩（まいばん）十時（じゅうじ）に寝（ね）{0}。|る|Durmo às dez toda noite.|ます,て,た'],
     ['あした、買（か）い物（もの）に行（い）{0}。|く|Amanhã vou fazer compras.|きます,って,った'],
     ['料理（りょうり）を作（つく）る{0}がすき。|の|Gosto de cozinhar.|を,に,で'],
     ['ピアノをひく{0}ができる。|こと|Consigo tocar piano.|もの,ところ,ため'],
     ['毎朝（まいあさ）シャワーをあび{0}。|る|Tomo banho toda manhã.|ます,て,た'],
     ['母（はは）は庭（にわ）で花（はな）を育（そだ）て{0}。|る|Minha mãe cultiva flores no jardim.|ます,て,た']]],
  ['kanou', 'Eu consigo', 'forma potencial', 'esportes', 'dojo', 'verb-potential-form-reru', 'No torneio do dojo, cada um diz o que consegue fazer.',
    'Forma potencial | Diz "consigo / posso". Grupo 2: る → られる (食べる → 食べられる). Grupo 1: -u → -eる (泳ぐ → 泳げる, 書く → 書ける). する → できる, 来る → こられる. O objeto costuma levar が: 漢字が読めます.',
    [['百（ひゃく）メートル泳（およ）{0}。|げる|Consigo nadar cem metros.|ぐ,いで,がない'],
     ['漢字（かんじ）が読（よ）{0}ます。|め|Consigo ler kanji.|み,ん,ま'],
     ['さしみが食（た）べ{0}ます。|られ|Consigo comer sashimi.|させ,させられ,たく'],
     ['日本語（にほんご）が{0}ます。|でき|Sei falar japonês.|し,さ,せ'],
     ['速（はや）く走（はし）{0}ません。|れ|Não consigo correr rápido.|り,ら,ろ'],
     ['あしたは来（こ）{0}ます。|られ|Amanhã consigo vir.|させ,され,たく']]],
  ['ikou', 'Vamos!', 'forma volitiva', 'eventos', 'vila', 'verb-volitional-form-you', 'A vila prepara o festival de verão. Vamos ajudar!',
    'Forma volitiva | É o "vamos" informal. Grupo 2: る → よう (食べよう). Grupo 1: -u → -oう (行く → 行こう, 飲む → 飲もう). する → しよう, 来る → こよう. Com と思う vira intenção: 行こうと思う (penso em ir). A forma educada é ましょう.',
    [['いっしょに行（い）{0}！|こう|Vamos juntos!|く,って,かない'],
     ['ごはんを食（た）べ{0}。|よう|Vamos comer.|る,て,ない'],
     ['ちょっと休（やす）{0}か。|もう|Vamos descansar um pouco?|む,んで,まない'],
     ['夏休（なつやす）みに旅行（りょこう）し{0}と思（おも）う。|よう|Penso em viajar nas férias de verão.|て,た,ない'],
     ['いっしょに歌（うた）い{0}。|ましょう|Vamos cantar juntos.|ます,ません,ました'],
     ['お祭（まつ）りの準備（じゅんび）を{0}。|しよう|Vamos preparar o festival.|する,して,しない']]],
  ['ba', 'Se...', 'condicional ば', 'clima', 'arrozal', 'verb-conditional-form-ba', 'O fazendeiro olha o céu: se chover, o arroz cresce.',
    'Condicional ば | "Se (acontecer), então...". Verbos: -u → -eば (行く → 行けば, 食べる → 食べれば). Adjetivo い: い → ければ (安い → 安ければ). Negativo: ない → なければ. Muito usado em conselhos: 早く寝れば、元気になるよ.',
    [['雨（あめ）が降（ふ）{0}、お米（こめ）が育（そだ）つ。|れば|Se chover, o arroz cresce.|って,る,らない'],
     ['安（やす）{0}、買（か）います。|ければ|Se for barato, compro.|い,くて,かった'],
     ['早（はや）く寝（ね）{0}、元気（げんき）になる。|れば|Se dormir cedo, fica disposto.|る,て,た'],
     ['急（いそ）が{0}、まにあわない。|なければ|Se não se apressar, não chega a tempo.|ない,ないで,なかった'],
     ['天気（てんき）がよけ{0}、山（やま）に登（のぼ）ろう。|れば|Se o tempo estiver bom, vamos subir a montanha.|る,て,た'],
     ['この薬（くすり）を飲（の）{0}、治（なお）ります。|めば|Se tomar este remédio, você sara.|む,んで,まない']]],
  ['tara', 'Quando / Se', 'たら e なら', 'compras', 'mercado', 'conditional-form-tara', 'No mercado, você negocia: se baixar o preço, você leva.',
    'たら e なら | たら = forma た + ら: "se / quando (isso acontecer)": 安かったら買う. Serve também para "depois que": 家に帰ったら電話する. なら responde ao que o outro disse: "se é assim, então...": 靴を買うなら、あの店がいい.',
    [['安（やす）かっ{0}、買（か）います。|たら|Se estiver barato, compro.|て,た,たり'],
     ['家（いえ）に帰（かえ）っ{0}、電話（でんわ）します。|たら|Quando chegar em casa, ligo.|て,た,たり'],
     ['靴（くつ）を買（か）う{0}、あの店（みせ）がいいよ。|なら|Se é para comprar sapatos, aquela loja é boa.|たら,ば,から'],
     ['お金（かね）があっ{0}、車（くるま）を買（か）いたい。|たら|Se eu tivesse dinheiro, queria comprar um carro.|て,た,たり'],
     ['雨（あめ）が降（ふ）っ{0}、行（い）きません。|たら|Se chover, não vou.|て,た,たり'],
     ['パソコン{0}、田中（たなか）さんにきいて。|なら|Se for sobre computador, pergunte ao Tanaka.|たら,ので,から']]],
  ['ukemi', 'Fui...', 'forma passiva', 'noticias', 'cidade', 'verb-passive-form-rareru', 'O jornal da cidade só traz notícias em que alguém "foi" alguma coisa.',
    'Forma passiva | "Ser (feito) por alguém". Grupo 2: る → られる (見る → 見られる). Grupo 1: -u → -aれる (読む → 読まれる, 言う → 言われる). する → される, 来る → こられる. Quem faz a ação leva に: 先生にほめられた (fui elogiado pelo professor). Também expressa incômodo: 雨に降られた (peguei chuva).',
    [['先生（せんせい）にほめ{0}。|られた|Fui elogiado pelo professor.|させた,させられた,たかった'],
     ['弟（おとうと）にケーキを食（た）べ{0}。|られた|Meu irmão comeu meu bolo (para meu azar).|させた,たかった,ていた'],
     ['この本（ほん）はたくさんの人（ひと）に読（よ）{0}います。|まれて|Este livro é lido por muita gente.|んで,ませて,みたくて'],
     ['犬（いぬ）にかま{0}。|れた|Fui mordido por um cachorro.|せた,ない,なかった'],
     ['雨（あめ）に降（ふ）ら{0}。|れた|Peguei chuva.|せた,ない,なかった'],
     ['母（はは）に怒（おこ）ら{0}。|れた|Levei bronca da minha mãe.|せた,ない,なかった']]],
  ['shieki', 'Fazer fazer', 'forma causativa', 'escola', 'dojo', 'verb-causative-form-saseru', 'Na escola, o professor faz os alunos estudarem... e deixa eles brincarem também.',
    'Forma causativa | "Fazer / deixar alguém fazer". Grupo 2: る → させる (食べる → 食べさせる). Grupo 1: -u → -aせる (書く → 書かせる, 行く → 行かせる). する → させる, 来る → こさせる. Quem é levado a agir leva に: 先生は学生に作文を書かせた.',
    [['先生（せんせい）は学生（がくせい）に作文（さくぶん）を書（か）か{0}。|せた|O professor fez os alunos escreverem uma redação.|れた,ない,なかった'],
     ['母（はは）は子（こ）どもに野菜（やさい）を食（た）べ{0}。|させた|A mãe fez a criança comer verduras.|られた,たかった,ていた'],
     ['父（ちち）は私（わたし）を留学（りゅうがく）{0}くれた。|させて|Meu pai me deixou fazer intercâmbio.|されて,したくて,しないで'],
     ['少（すこ）し考（かんが）え{0}ください。|させて|Deixe-me pensar um pouco.|られて,たくて,ないで'],
     ['子（こ）どもを公園（こうえん）で遊（あそ）ば{0}。|せた|Deixei as crianças brincarem no parque.|れた,ない,なかった'],
     ['先生（せんせい）は毎日（まいにち）宿題（しゅくだい）を{0}。|させる|O professor manda fazer lição todo dia.|される,したい,しない']]],
  ['temiru', 'Vou experimentar', 'てみる e ておく', 'comida', 'vila', 'temiru', 'A cozinheira da vila te deixa provar tudo e preparar o jantar com antecedência.',
    'てみる e ておく | Forma て + みる = "experimentar fazer": 食べてみる (provar). Forma て + おく = "fazer de antemão / deixar feito": ビールを買っておく (comprar cerveja antes). Na fala, ておく vira とく: 買っとく.',
    [['この料理（りょうり）を食（た）べて{0}ください。|みて|Prove este prato, por favor.|おいて,いて,あって'],
     ['パーティーの前（まえ）に飲（の）み物（もの）を買（か）って{0}。|おく|Compro as bebidas antes da festa.|みる,いる,ある'],
     ['日本（にほん）の料理（りょうり）を作（つく）って{0}たい。|み|Quero experimentar fazer comida japonesa.|おき,い,あり'],
     ['お客（きゃく）さんが来（く）る前（まえ）に、部屋（へや）をそうじして{0}。|おきます|Arrumo o quarto antes de as visitas chegarem.|みます,います,あります'],
     ['ちょっと着（き）て{0}もいいですか。|みて|Posso experimentar (a roupa)?|おいて,いて,あって'],
     ['ご飯（はん）を作（つく）って{0}ね。|おく|Vou deixar a comida pronta, tá?|みる,いる,ある']]],
  ['nagara', 'Ao mesmo tempo', 'ながら', 'tecnologia', 'cidade', 'nagara', 'Na cidade moderna, todo mundo faz duas coisas ao mesmo tempo.',
    'ながら | "Enquanto (faz outra coisa)". Tire o ます e ponha ながら: 聞きます → 聞きながら. A ação principal vem no fim: 音楽を聞きながら勉強する (estudo ouvindo música). Os dois verbos têm o mesmo sujeito.',
    [['音楽（おんがく）を聞（き）き{0}勉強（べんきょう）する。|ながら|Estudo ouvindo música.|たら,ので,のに'],
     ['スマホを見（み）{0}歩（ある）かないで。|ながら|Não ande olhando o celular.|たら,ので,のに'],
     ['テレビを見（み）ながらご飯（はん）を食（た）べ{0}。|る|Como assistindo TV.|ながら,たら,ので'],
     ['歌（うた）い{0}おどる。|ながら|Danço cantando.|たら,ので,のに'],
     ['働（はたら）き{0}大学（だいがく）に通（かよ）う。|ながら|Faço faculdade trabalhando.|たら,ので,のに'],
     ['コーヒーを飲（の）み{0}メールを書（か）く。|ながら|Escrevo e-mails tomando café.|たら,ので,のに']]],
  ['sou', 'Parece que...', 'そう (aparência)', 'aparencia', 'mercado', 'adjective-sou', 'Na feira, tudo PARECE gostoso. Será que é mesmo?',
    'そう = "parece" | Pelo que se vê. Adjetivo い: tire o い e ponha そう (おいしい → おいしそう). Adjetivo な: きれいそう. Verbo sem ます: 雨が降りそう (parece que vai chover). Exceção: いい → よさそう. Ela vira adjetivo な: おいしそうなケーキ.',
    [['このケーキはおいし{0}です。|そう|Este bolo parece gostoso.|い,くて,かった'],
     ['雨（あめ）が降（ふ）り{0}です。|そう|Parece que vai chover.|ます,たい,ません'],
     ['この映画（えいが）はおもしろ{0}ですね。|そう|Este filme parece interessante, né?|い,くて,かった'],
     ['あの人（ひと）は元気（げんき）{0}です。|そう|Aquela pessoa parece animada.|な,だ,に'],
     ['この本（ほん）はよさ{0}です。|そう|Este livro parece bom.|い,くて,かった'],
     ['{0}なりんごですね。|おいしそう|Que maçã com cara de gostosa!|おいしい,おいしく,おいしかった']]],
  ['tsumori', 'Pretendo...', 'つもり', 'trabalho', 'cidade', 'tsumori', 'Primeiro dia no emprego novo: o chefe pergunta seus planos.',
    'つもり = "pretendo" | Forma de dicionário + つもりです: 来年日本へ行くつもりです (pretendo ir ao Japão ano que vem). Negativo: 行かないつもりです (pretendo não ir). Mais firme que "acho que vou"; menos que uma promessa.',
    [['来年（らいねん）日本（にほん）へ行（い）く{0}です。|つもり|Pretendo ir ao Japão ano que vem.|こと,もの,ところ'],
     ['今日（きょう）は残業（ざんぎょう）しない{0}です。|つもり|Hoje pretendo não fazer hora extra.|こと,もの,ところ'],
     ['大学（だいがく）を出（で）たら、会社（かいしゃ）で働（はたら）く{0}です。|つもり|Depois da faculdade, pretendo trabalhar numa empresa.|こと,もの,ところ'],
     ['夏休（なつやす）みは何（なに）をする{0}ですか。|つもり|O que você pretende fazer nas férias?|こと,もの,ところ'],
     ['たばこはもうすわない{0}です。|つもり|Pretendo não fumar mais.|こと,もの,ところ'],
     ['週末（しゅうまつ）は家（いえ）で休（やす）む{0}です。|つもり|No fim de semana pretendo descansar em casa.|こと,もの,ところ']]],
  ['ageru', 'Dar e receber', 'あげる・くれる・もらう', 'presentes', 'vila', 'kureru-ageru-morau', 'Aniversário na vila: quem dá o quê para quem?',
    'あげる・くれる・もらう | あげる = eu (ou alguém) dou para outro: 友だちに花をあげる. くれる = alguém me dá: 友だちが本をくれた. もらう = eu recebo de alguém: 友だちに本をもらった. Com forma て vira favor: 教えてくれる (me ensina).',
    [['友（とも）だちに花（はな）を{0}。|あげた|Dei flores a um amigo.|くれた,もらった,された'],
     ['母（はは）がセーターを{0}。|くれた|Minha mãe me deu um suéter.|あげた,もらった,された'],
     ['先生（せんせい）に本（ほん）を{0}。|もらった|Ganhei um livro do professor.|あげた,くれた,された'],
     ['兄（あに）が宿題（しゅくだい）を手伝（てつだ）って{0}。|くれた|Meu irmão me ajudou com a lição.|あげた,もらった,おいた'],
     ['妹（いもうと）に本（ほん）を読（よ）んで{0}。|あげた|Li um livro para minha irmã.|くれた,もらった,おいた'],
     ['友（とも）だちに駅（えき）まで送（おく）って{0}。|もらった|Um amigo me levou até a estação.|あげた,くれた,おいた']]],
  ['sugiru', 'Demais', 'すぎる e やすい・にくい', 'saude', 'vila', 'sugiru', 'No posto de saúde, o médico avisa: você está exagerando!',
    'すぎる, やすい, にくい | すぎる = "demais": verbo sem ます + すぎる (食べすぎる = comer demais), adjetivo sem い + すぎる (高すぎる). やすい = "fácil de": 読みやすい. にくい = "difícil de": 読みにくい. Os dois últimos são adjetivos い.',
    [['ゆうべ食（た）べ{0}。|すぎた|Comi demais ontem à noite.|やすい,にくい,たい'],
     ['この靴（くつ）は高（たか）{0}ます。|すぎ|Este sapato é caro demais.|やすい,にくい,く'],
     ['この本（ほん）は読（よ）み{0}です。|やすい|Este livro é fácil de ler.|すぎ,たい,ます'],
     ['このペンは書（か）き{0}です。|にくい|Esta caneta é difícil de escrever.|すぎ,たい,ます'],
     ['お酒（さけ）を飲（の）み{0}ないでください。|すぎ|Não beba demais, por favor.|やすく,にくく,たく'],
     ['この薬（くすり）は飲（の）み{0}です。|やすい|Este remédio é fácil de tomar.|すぎ,たい,ます']]],
  ['kamo', 'Talvez', 'かもしれない', 'sentimentos', 'vila', 'kamoshirenai', 'Você está nervoso com a prova: talvez dê certo, talvez não...',
    'かもしれない = "talvez" | Vai depois da forma simples: 雨が降るかもしれない (talvez chova). Com substantivo e adjetivo な, sem だ: 病気かもしれない. Educado: かもしれません. Indica uns 50% de certeza.',
    [['明日（あした）は雨（あめ）が降（ふ）る{0}。|かもしれない|Talvez chova amanhã.|つもり,ことがある,そう'],
     ['試験（しけん）は難（むずか）しい{0}。|かもしれません|A prova talvez seja difícil.|つもりです,ことがあります,ながら'],
     ['あの人（ひと）は先生（せんせい）{0}。|かもしれない|Talvez aquela pessoa seja professora.|つもり,ながら,すぎる'],
     ['かぎをなくした{0}。|かもしれない|Talvez eu tenha perdido a chave.|つもり,ながら,すぎる'],
     ['彼（かれ）は来（こ）ない{0}。|かもしれない|Talvez ele não venha.|つもり,ながら,すぎる'],
     ['少（すこ）しさびしい{0}。|かもしれない|Talvez eu esteja um pouco solitário.|つもり,ながら,すぎる']]],
  ['toki', 'Quando eu...', 'とき e ことがある', 'cidade', 'cidade', 'toki', 'Você lembra das vezes em que se perdeu na cidade grande.',
    'とき e ことがある | とき = "quando": 子どものとき (quando criança), 暇なとき, 寒いとき, 日本へ行ったとき. Forma た + ことがある = "já fiz alguma vez": 富士山に登ったことがある. Negativo: ことがない (nunca fiz).',
    [['子（こ）どもの{0}、よく川（かわ）で遊（あそ）んだ。|とき|Quando criança, eu brincava muito no rio.|こと,もの,ところ'],
     ['ひまな{0}、本（ほん）を読（よ）みます。|とき|Quando estou livre, leio livros.|こと,もの,ところ'],
     ['富士山（ふじさん）に登（のぼ）った{0}があります。|こと|Já subi o monte Fuji.|とき,もの,ところ'],
     ['すしを食（た）べたことが{0}。|ない|Nunca comi sushi.|ある,いる,する'],
     ['日本（にほん）へ行（い）った{0}、写真（しゃしん）をたくさん撮（と）った。|とき|Quando fui ao Japão, tirei muitas fotos.|こと,もの,ところ'],
     ['道（みち）に迷（まよ）った{0}がありますか。|こと|Você já se perdeu no caminho?|とき,もの,ところ']]],
  ['node', 'Porque... mas...', 'ので・のに・けど', 'cortesia', 'vila', 'conjunctive-particle-node', 'Você precisa recusar um convite com educação, explicando o porquê.',
    'ので, のに e けど | ので = "porque" (mais suave e educado que から): 熱があるので、休みます. Com substantivo/adjetivo な: 雨なので. のに = "apesar de" (com frustração): 勉強したのに、だめだった. けど = "mas": 行きたいけど、時間がない.',
    [['熱（ねつ）がある{0}、休（やす）みます。|ので|Como estou com febre, vou faltar.|のに,けど,ながら'],
     ['勉強（べんきょう）した{0}、試験（しけん）に落（お）ちた。|のに|Apesar de estudar, fui reprovado.|ので,から,ながら'],
     ['行（い）きたい{0}、時間（じかん）がない。|けど|Quero ir, mas não tenho tempo.|ので,から,ながら'],
     ['雨（あめ）な{0}、家（いえ）にいます。|ので|Como está chovendo, fico em casa.|のに,けど,ながら'],
     ['約束（やくそく）した{0}、彼（かれ）は来（こ）なかった。|のに|Apesar de prometer, ele não veio.|ので,から,ながら'],
     ['すみません{0}、ちょっといいですか。|けど|Desculpe, mas tem um minutinho?|ので,のに,ながら']]],
  ['naru', 'Tornar-se', 'なる e し', 'criacao', 'dojo', 'naru', 'No ateliê, a argila vira vaso, e você vira artista.',
    'なる e し | なる = "tornar-se / ficar". Substantivo e adjetivo な + に: 先生になる, 上手になる. Adjetivo い troca い por く: 寒くなる (fica frio). し lista motivos: 安いし、おいしいし、この店が好き (é barato, é gostoso... gosto deste lugar).',
    [['将来（しょうらい）、先生（せんせい）に{0}たい。|なり|No futuro, quero me tornar professor.|し,あり,い'],
     ['日本語（にほんご）が上手（じょうず）に{0}。|なった|Fiquei bom em japonês.|した,あった,いった'],
     ['だんだん寒（さむ）{0}なりました。|く|Foi ficando frio aos poucos.|い,に,な'],
     ['この店（みせ）は安（やす）い{0}、おいしいし、好（す）きです。|し|Esta loja é barata, gostosa... gosto dela.|ので,のに,けど'],
     ['部屋（へや）がきれいに{0}。|なった|O quarto ficou limpo.|した,あった,いった'],
     ['もう大人（おとな）に{0}。|なりました|Já me tornei adulto.|しました,ありました,いました']]],
  ['mada', 'Já e ainda', 'もう・まだ', 'transporte', 'estrada', 'mada', 'Última estação do N4! Você já chegou ou ainda está a caminho?',
    'もう e まだ | もう = "já": もう食べました (já comi). Com negativo, "não mais": もう食べません. まだ = "ainda": まだ食べています (ainda estou comendo). Com negativo, "ainda não": まだ食べていません (ainda não comi).',
    [['{0}昼（ひる）ご飯（はん）を食（た）べましたか。|もう|Você já almoçou?|まだ,ずっと,よく'],
     ['いいえ、{0}食（た）べていません。|まだ|Não, ainda não comi.|もう,ずっと,よく'],
     ['電車（でんしゃ）は{0}出（で）ました。|もう|O trem já partiu.|まだ,ずっと,よく'],
     ['{0}駅（えき）に着（つ）いていません。|まだ|Ainda não cheguei na estação.|もう,ずっと,よく'],
     ['たばこは{0}すいません。|もう|Não fumo mais.|まだ,ずっと,よく'],
     ['{0}時間（じかん）がありますよ。|まだ|Ainda tem tempo, viu.|もう,ずっと,よく']]],
];
if (M.length !== 20) throw new Error('esperava 20 módulos');

let ki = 0;
const ordem = [];
M.forEach(([slug, titulo, tema, temaAntigo, cenario, tofugu, cena, gramatica, frases], i) => {
  const id = `n4-${String(i + 1).padStart(2, '0')}-${slug}`;
  ordem.push(id);
  const voc = vocabDe(temaAntigo);
  const restam = M.length - i;
  const nK = Math.ceil((kanji.length - ki) / restam); // ~8 por módulo
  const ks = kanji.slice(ki, ki + nK); ki += nK;
  const nL = 4;
  let txt = `id: ${id}\ntitulo: ${titulo}\ntema: ${tema}\ncenario: ${cenario}\nprefixo: q${String(i + 1).padStart(2, '0')}\nnivel: N4\ntofugu: ${T}${tofugu}/\ncena: ${cena}\ngramatica: ${gramatica}\n`;
  for (let l = 0; l < nL; l++) {
    const kl = ks.slice(Math.round((l * ks.length) / nL), Math.round(((l + 1) * ks.length) / nL));
    const vl = voc.slice(l * 4, l * 4 + 4);
    let tl = vl[0] ? vl[0][0] : titulo;
    if (txt.includes(`\n## ${tl}\n`)) tl = `${tl} (${l + 1})`;
    txt += `\n## ${tl}\n` + [...kl, ...vl.map((v) => v[1])].join('\n') + '\n';
  }
  txt += '\n## frases\n' + frases.map((f) => f[0]).join('\n') + '\n';
  writeFileSync(join(raiz, 'conteudo/trilha', `${id}.txt`), txt);
});
appendFileSync(join(raiz, 'conteudo/trilha/_ordem.txt'), ordem.join('\n') + '\n');
console.log(`kanji usados: ${ki}/${kanji.length}; módulos: ${ordem.length}`);
