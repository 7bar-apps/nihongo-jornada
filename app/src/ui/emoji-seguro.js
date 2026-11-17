// Emojis novos demais (Unicode 13+) viram um quadrado no Windows 10, e os
// compostos 🧑‍X aparecem quebrados em dois. Troca por equivalentes antigos.
// Vale para ícones que vêm do banco (itens da loja); o conteúdo já usa os seguros.
export const TROCAS = {
  '🫃': '🤰', '🪟': '🖼️', '🛞': '🚗', '🪞': '💄', '🪆': '🎎', '🫵': '👉', '🪙': '💰',
  '🪨': '🗿', '🪡': '🧵', '🫂': '🤗', '🪭': '🎐', '🩶': '⚪', '🩴': '👡', '🇧🇷': '🌎',
  '🧑‍🏫': '👨‍🏫', '🧑‍🎓': '👨‍🎓', '🧑‍⚕️': '👨‍⚕️', '🧑‍🍳': '👨‍🍳', '🧑‍🌾': '👨‍🌾', '🧑‍🚒': '👨‍🚒',
};

export const emojiSeguro = (e) => (e && TROCAS[e]) || e;
