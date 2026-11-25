// Elenco de mascotes e frases de incentivo. Lógica pura (sem DOM, sem SVG).
// A arte dos mascotes fica em ui/mascote-svg.js.

export const MASCOTES = ['neko', 'shiba', 'kaeru'];
export const NOMES = { neko: 'Neko', shiba: 'Shiba', kaeru: 'Kaeru' };

// Sorteio ESTÁVEL por lição: a mesma parada mostra sempre o mesmo mascote
// (hash simples dos char codes), revezando entre lições.
export function mascoteDaParada(stopId) {
  const s = String(stopId || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h + s.charCodeAt(i)) % 1000000;
  return MASCOTES[h % MASCOTES.length];
}

// Banco de frases por situação (tom brincalhão, PT-BR).
export const FRASES = {
  acerto: ['Isso mesmo! 🎉', 'Mandou bem!', 'Perfeito! ✨', 'Você tá voando!', 'Na mosca! 🎯'],
  erro: ['Quase! Bora de novo 💪', 'Tá chegando lá!', 'Calma, você consegue!', 'Errar faz parte — segue!'],
  fimBom: ['Lição concluída! 🎉', 'Muito bem, continue assim!', 'Você está indo longe! 🔥'],
  fimFraco: ['Continue treinando, você chega lá!', 'Mais uma volta e fica fácil 💪', 'Devagar e sempre!'],
};

// Uma frase sorteada do banco da situação; situação desconhecida → ''.
export function fraseIncentivo(situacao, rng = Math.random) {
  const banco = FRASES[situacao];
  if (!banco || !banco.length) return '';
  return banco[Math.floor(rng() * banco.length)];
}
