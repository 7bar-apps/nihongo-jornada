// Navegação por teclado no "Ligue os pares", em grade de 2 colunas.
// livres[i] diz se o quadrado i ainda pode ser escolhido; i = linha*2 + coluna.
// ↑/↓ andam na mesma coluna, pulando os já ligados; ←/→ trocam de coluna, indo
// à linha livre mais próxima (a mesma linha primeiro, depois abaixo, depois acima).
export function navPares(livres, atual, tecla) {
  const primeiro = livres.indexOf(true);
  if (atual === null || atual === undefined || atual < 0) return primeiro;
  const linhas = livres.length / 2;
  const lin = Math.floor(atual / 2), col = atual % 2;
  const livre = (r, c) => r >= 0 && r < linhas && livres[r * 2 + c];
  let alvo = null;
  if (tecla === 'ArrowDown' || tecla === 'ArrowUp') {
    const passo = tecla === 'ArrowDown' ? 1 : -1;
    for (let r = lin + passo; r >= 0 && r < linhas; r += passo) if (livre(r, col)) { alvo = r * 2 + col; break; }
  } else if (tecla === 'ArrowRight' || tecla === 'ArrowLeft') {
    const outra = 1 - col;
    for (let d = 0; d < linhas && alvo === null; d++) {
      if (livre(lin + d, outra)) alvo = (lin + d) * 2 + outra;
      else if (d && livre(lin - d, outra)) alvo = (lin - d) * 2 + outra;
    }
  }
  if (alvo !== null) return alvo;
  return livres[atual] ? atual : primeiro;
}
