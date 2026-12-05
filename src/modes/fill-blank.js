// Frases com lacuna: troca {0} pelo valor preenchido, ou por ____ quando vazio.
export function renderPrompt(template, preenchido) {
  return template.replace('{0}', preenchido != null ? preenchido : '____');
}
