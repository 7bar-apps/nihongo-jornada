// Uso único: põe os kanji básicos do N5 nas aulas da trilha (≤2 por aula,
// junto dos que já existem), acrescenta-os à meta N5 e escreve com kanji as
// palavras do N5 que eram só kana (a porta de kanji mostra kana até o kanji
// ser ensinado). Rodar da raiz: node scripts/historico/kanji-basicos-n5.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const K = {
  父: 'ちち|pai|フ|ちち', 母: 'はは|mãe|ボ|はは', 男: 'おとこ|homem|ダン,ナン|おとこ', 女: 'おんな|mulher|ジョ,ニョ|おんな',
  子: 'こ|criança / filho|シ,ス|こ', 語: 'ご|língua / palavra|ゴ|かた', 学: 'がく|estudo|ガク|まな', 生: 'せい|vida / nascer|セイ,ショウ|い,う,なま',
  食: 'た|comer|ショク|た', 飲: 'の|beber|イン|の', 本: 'ほん|livro / origem|ホン|もと', 人: 'ひと|pessoa|ジン,ニン|ひと',
  何: 'なに|o quê|カ|なに,なん', 今: 'いま|agora|コン,キン|いま', 魚: 'さかな|peixe|ギョ|さかな,うお', 円: 'えん|iene / círculo|エン|まる',
  高: 'たか|alto / caro|コウ|たか', 安: 'やす|barato / tranquilo|アン|やす', 校: 'こう|escola|コウ|', 外: 'そと|fora|ガイ,ゲ|そと,ほか',
  上: 'うえ|em cima|ジョウ|うえ,あ', 下: 'した|embaixo|カ,ゲ|した,さ,くだ', 右: 'みぎ|direita|ウ,ユウ|みぎ', 左: 'ひだり|esquerda|サ|ひだり',
  木: 'き|árvore|モク,ボク|き', 花: 'はな|flor|カ|はな', 中: 'なか|dentro / meio|チュウ|なか', 前: 'まえ|frente / antes|ゼン|まえ',
  後: 'うしろ|atrás / depois|ゴ,コウ|うしろ,あと', 出: 'で|sair|シュツ|で,だ', 一: 'いち|um|イチ|ひと', 二: 'に|dois|ニ|ふた',
  三: 'さん|três|サン|み', 四: 'よん|quatro|シ|よ,よん', 五: 'ご|cinco|ゴ|いつ', 六: 'ろく|seis|ロク|む', 七: 'なな|sete|シチ|なな',
  八: 'はち|oito|ハチ|や', 九: 'きゅう|nove|キュウ,ク|ここの', 十: 'じゅう|dez|ジュウ|とお', 火: 'ひ|fogo|カ|ひ',
  金: 'かね|dinheiro / ouro|キン|かね', 土: 'つち|terra|ド,ト|つち', 年: 'とし|ano|ネン|とし', 午: 'ご|meio-dia|ゴ|',
  時: 'とき|hora / tempo|ジ|とき', 見: 'み|ver|ケン|み', 聞: 'き|ouvir|ブン|き', 読: 'よ|ler|ドク|よ', 書: 'か|escrever|ショ|か',
  話: 'はなし|conversa / falar|ワ|はな', 言: 'い|dizer|ゲン,ゴン|い,こと', 行: 'い|ir|コウ,ギョウ|い', 来: 'く|vir|ライ|く,き',
  東: 'ひがし|leste|トウ|ひがし', 西: 'にし|oeste|セイ,サイ|にし', 南: 'みなみ|sul|ナン|みなみ', 北: 'きた|norte|ホク|きた',
  国: 'くに|país|コク|くに', 百: 'ひゃく|cem|ヒャク|', 千: 'せん|mil|セン|ち', 万: 'まん|dez mil|マン,バン|', 半: 'はん|metade / meia|ハン|なか',
  分: 'ふん|minuto / dividir|ブン,フン|わ', 間: 'あいだ|intervalo / entre|カン,ケン|あいだ,ま', 毎: 'まい|cada|マイ|',
  友: 'とも|amigo|ユウ|とも', 入: 'はい|entrar|ニュウ|い,はい', 先: 'さき|antes / ponta|セン|さき', 立: 'た|ficar de pé|リツ|た',
  天: 'てん|céu|テン|あま', 大: 'おお|grande|ダイ,タイ|おお', 小: 'ちい|pequeno|ショウ|ちい,こ', 新: 'あたら|novo|シン|あたら',
  古: 'ふる|velho|コ|ふる', 長: 'なが|longo / chefe|チョウ|なが', 電: 'でん|eletricidade|デン|',
};

// módulo → kanji por aula (índice da aula = posição no array).
const PLANO = {
  'n5-04-no': [[], ['父', '母'], ['男', '女'], ['子', '語']],
  'n5-05-mo': [[], ['学', '生'], ['食', '飲'], ['本', '人']],
  'n5-06-ka': [[], ['何', '今'], ['魚', '円'], ['高', '安']],
  'n5-07-koko': [[], ['校', '外'], ['上', '下'], ['右', '左']],
  'n5-08-aru-iru': [[], ['木', '花'], ['中', '前'], ['後', '出']],
  'n5-09-numeros': [[], ['一', '二'], ['三', '四'], ['五', '六'], ['七', '八']],
  'n5-10-tempo': [[], ['九', '十'], ['火', '金'], ['土', '年'], ['午', '時']],
  'n5-11-masu': [[], ['見', '聞'], ['読', '書'], ['話', '言']],
  'n5-12-ir-vir': [[], ['行', '来'], ['東', '西'], ['南', '北']],
  'n5-13-de': [['国'], ['百', '千'], ['万', '半'], ['分', '間']],
  'n5-14-to': [['毎'], ['友', '入'], ['先', '立'], ['天']],
  'n5-15-adj-i': [[], ['大', '小'], ['新', '古'], ['長']],
  'n5-16-adj-na': [['電']],
};

// Palavras do N5 escritas com kanji, por módulo (kana → forma com kanji).
const PAL = {
  'n5-02-desu': { がくせい: '学生', せんせい: '先生', かいしゃいん: '会社員', てんいん: '店員', にほん: '日本', にほんじん: '日本人', ブラジルじん: 'ブラジル人', くに: '国', ともだち: '友だち', ひと: '人', こども: '子ども', なまえ: '名前', おとこのひと: '男の人', おんなのひと: '女の人' },
  'n5-03-kore': { なん: '何', ほん: '本', とけい: '時計', でんわ: '電話', くるま: '車' },
  'n5-04-no': { かぞく: '家族', おかあさん: 'お母さん', おとうさん: 'お父さん', おにいさん: 'お兄さん', おねえさん: 'お姉さん', いもうと: '妹', おとうと: '弟', にほんご: '日本語', えいご: '英語', しゃしん: '写真' },
  'n5-05-mo': { あたま: '頭', かお: '顔', みず: '水', おんがく: '音楽', えいが: '映画' },
  'n5-06-ka': { なに: '何', さかな: '魚', えん: '円' },
  'n5-07-koko': { えき: '駅', がっこう: '学校', びょういん: '病院', まえ: '前', うしろ: '後ろ', うえ: '上', した: '下', なか: '中', みぎ: '右', ひだり: '左', いえ: '家' },
  'n5-08-aru-iru': { き: '木', はな: '花' },
  'n5-09-numeros': { ひゃく: '百', せん: '千', まん: '万', ひとつ: '一つ', ふたつ: '二つ', みっつ: '三つ', ひとり: '一人', ふたり: '二人', なんにん: '何人' },
  'n5-10-tempo': { きょう: '今日', あした: '明日', いま: '今', まいにち: '毎日', にちようび: '日曜日', げつようび: '月曜日', かようび: '火曜日', すいようび: '水曜日', もくようび: '木曜日', きんようび: '金曜日', どようび: '土曜日', なんじ: '何時', あさ: '朝', ひる: '昼', よる: '夜', ごぜん: '午前', ごご: '午後' },
  'n5-11-masu': { たべます: '食べます', のみます: '飲みます', みます: '見ます', ききます: '聞きます', よみます: '読みます', かきます: '書きます', はなします: '話します', します: 'します', おきます: '起きます', しんぶん: '新聞' },
  'n5-12-ir-vir': { いきます: '行きます', きます: '来ます', まち: '町', むら: '村', みせ: '店', でんしゃ: '電車', じてんしゃ: '自転車', らいしゅう: '来週', せんしゅう: '先週', こんしゅう: '今週', ひとりで: '一人で' },
  'n5-13-de': { としょかん: '図書館', はたらきます: '働きます', まちます: '待ちます', つくります: '作ります' },
  'n5-14-to': { たのしい: '楽しい', みんな: 'みんな' },
  'n5-15-adj-i': { あかい: '赤い', くろい: '黒い', おおきい: '大きい', ちいさい: '小さい', たかい: '高い', ひくい: '低い', ながい: '長い', あたらしい: '新しい', ふるい: '古い', わるい: '悪い', あつい: '暑い', さむい: '寒い' },
  'n5-16-adj-na': { げんき: '元気', べんり: '便利', ふべん: '不便', かんたん: '簡単' },
  'n5-17-passado': { てんき: '天気', かぜ: '風', せんげつ: '先月' },
  'n5-18-te-kudasai': { みて: '見て', きいて: '聞いて', まって: '待って', きて: '来て', たって: '立って', はいって: '入って', よんで: '読んで', かいて: '書いて', いって: '言って', おしえて: '教えて' },
  'n5-19-teiru': { はたらいて: '働いて', たべて: '食べて', のんで: '飲んで', もって: '持って' },
  'n5-20-tai': { たべたい: '食べたい', いきたい: '行きたい', せかい: '世界', がいこく: '外国', あいたい: '会いたい', みたい: '見たい', やすみたい: '休みたい' },
  'n5-21-kara-made': { しごと: '仕事', やすみ: '休み', ひるやすみ: '昼休み', なつやすみ: '夏休み', ちかい: '近い', とおい: '遠い', じかん: '時間', みち: '道' },
  'n5-22-ne-yo': { きをつけて: '気をつけて' },
};

const alvoPath = 'conteudo/kanji-alvo.json';
const alvo = JSON.parse(readFileSync(alvoPath, 'utf8'));
const novos = Object.values(PLANO).flat(2);
for (const k of novos) {
  if (!K[k]) throw new Error('sem dados: ' + k);
  if (alvo.N5.includes(k) || alvo.N4.includes(k)) throw new Error('já na meta: ' + k);
}
alvo.N5.push(...novos);
writeFileSync(alvoPath, JSON.stringify(alvo, null, 1) + '\n');

const ids = new Set([...Object.keys(PLANO), ...Object.keys(PAL)]);
for (const id of ids) {
  const p = `conteudo/trilha/${id}.txt`;
  const linhas = readFileSync(p, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const plano = PLANO[id] || [];
  // Palavra que é só um kanji ensinado neste módulo já tem a linha de kanji: não duplica.
  const doModulo = new Set(plano.flat());
  const mapa = Object.fromEntries(Object.entries(PAL[id] || {}).filter(([, f]) => !doModulo.has(f)));
  const out = [];
  let aula = -1, secao = null;
  for (const l of linhas) {
    if (l.startsWith('## ')) {
      secao = l.slice(3).trim().toLowerCase() === 'frases' ? 'frases' : 'licao';
      out.push(l);
      if (secao === 'licao') {
        aula++;
        for (const k of plano[aula] || []) out.push(`${k}|${K[k]}`);
      }
      continue;
    }
    if (secao === 'licao' && l.includes('|')) {
      const c = l.split('|');
      if (c[0] === c[1] && mapa[c[0]]) c[0] = mapa[c[0]];
      out.push(c.join('|'));
    } else if (secao === 'frases' && l.includes('|')) {
      const c = l.split('|');
      if (mapa[c[1]]) c[1] = mapa[c[1]];
      if (c[3]) c[3] = c[3].split(',').map((o) => mapa[o] || o).join(',');
      out.push(c.join('|'));
    } else out.push(l);
  }
  if (plano.length && aula + 1 < plano.length) throw new Error(`${id}: aulas a menos que o plano`);
  writeFileSync(p, out.join('\n'));
}
console.log(`meta N5: ${alvo.N5.length} kanji (+${novos.length})`);
