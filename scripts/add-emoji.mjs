// Acrescenta o campo "emoji" aos itens de vocabulário (por id).
// Rode: node scripts/add-emoji.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'content');

const EMOJI = {
  // Aula 1 — hobbies
  'a1-tabemono': '🍽️', 'a1-ryokou': '✈️', 'a1-game': '🎮', 'a1-anime': '🎞️',
  'a1-hon': '📖', 'a1-eiga': '🎬', 'a1-ongaku': '🎵', 'a1-supootsu': '🏅',
  'a1-ryouri': '🍳', 'a1-koohii': '☕', 'a1-e': '🎨', 'a1-doubutsu': '🐾',
  'a1-manga': '📙', 'a1-sakkaa': '⚽', 'a1-neko': '🐱', 'a1-inu': '🐶',
  'a1-kamera': '📷', 'a1-shashin': '🖼️', 'a1-dansu': '💃', 'a1-uta': '🎤',
  'a1-okashi': '🍬', 'a1-dokusho': '📚', 'a1-fasshon': '👗',
  // Aula 1 — profissões
  'a1-sensei': '👩‍🏫', 'a1-isha': '👨‍⚕️', 'a1-kangoshi': '👩‍⚕️', 'a1-yakuzaishi': '💊',
  'a1-haisha': '🦷', 'a1-bengoshi': '⚖️', 'a1-keisatsukan': '👮', 'a1-shouboushi': '🧑‍🚒',
  'a1-koumuin': '🏛️', 'a1-ginkouin': '🏦', 'a1-tenin': '🛍️', 'a1-ryourinin': '👨‍🍳',
  'a1-biyoushi': '💇', 'a1-untenshu': '🚗', 'a1-kenchikuka': '🏗️', 'a1-enjinia': '🔧',
  'a1-puroguramaa': '💻', 'a1-nouka': '🌾',
  // Aula 2 — pessoas e pronomes
  'a2-hito': '👤', 'a2-otoko': '👨', 'a2-onna': '👩', 'a2-kodomo': '🧒',
  'a2-tomodachi': '👥', 'a2-otona': '🧑', 'a2-namae': '🏷️', 'a2-yuumei': '🌟',
  'a2-watashi': '🙋', 'a2-anata': '👉', 'a2-kare': '👨', 'a2-kanojo': '👩',
  'a2-boku': '🙋‍♂️', 'a2-ore': '🙋‍♂️', 'a2-kimi': '👉', 'a2-minna': '👪',
  'a2-jibun': '🪞', 'a2-dare': '❓', 'a2-gakusei': '🧑‍🎓', 'a2-kaishain': '💼',
  'a2-kazoku': '👨‍👩‍👧‍👦', 'a2-nihonjin': '🗾',
  // Aula 3 — família e cotidiano
  'a3-chichi': '👨', 'a3-otousan': '👨', 'a3-haha': '👩', 'a3-okaasan': '👩',
  'a3-ani': '👦', 'a3-oniisan': '👦', 'a3-ane': '👧', 'a3-oneesan': '👧',
  'a3-otouto': '👦', 'a3-imouto': '👧', 'a3-sofu': '👴', 'a3-sobo': '👵',
  'a3-otto': '🤵', 'a3-tsuma': '👰', 'a3-ie': '🏠', 'a3-gakkou': '🏫',
  'a3-gohan': '🍚', 'a3-mainichi': '📅', 'a3-ikimasu': '🚶', 'a3-mimasu': '👀',
  'a3-suki': '❤️', 'a3-isshoni': '🤝', 'a3-niwa': '🌳', 'a3-hana': '🌸',
  'a3-gogo': '🕒', 'a3-ryouri': '🍳', 'a3-tanoshii': '😄', 'a3-jikan': '⏰',
  'a3-isogashii': '😓', 'a3-shuumatsu': '📆', 'a3-shokuji': '🍱', 'a3-taisetsu': '💎',
  'a3-kiku': '👂',
};

let total = 0;
for (const file of ['aula-01.json', 'aula-02.json', 'aula-03.json']) {
  const path = join(DIR, file);
  const data = JSON.parse(readFileSync(path, 'utf8'));
  for (const v of data.vocab) {
    if (EMOJI[v.id]) { v.emoji = EMOJI[v.id]; total += 1; }
  }
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
}
console.log(`emoji aplicados: ${total}`);
