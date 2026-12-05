# Publica o app no GitHub Pages.
#
# Pega o conteudo de app/ do branch ATUAL (ja commitado), monta o branch
# gh-pages com esse conteudo na raiz (+ .nojekyll) e faz push. O GitHub Pages
# reconstroi sozinho em ~1 min. Nao mexe na sua arvore de trabalho.
#
# Uso:  .\deploy.ps1
# Antes: faca commit das suas mudancas no app (o script publica o que esta commitado).

$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

# Garante que app/ existe no commit atual.
git cat-file -e HEAD:app 2>$null
if (-not $?) { Write-Error "Nao encontrei 'app/' no commit atual (HEAD). Faca commit primeiro."; exit 1 }

$env:GIT_INDEX_FILE = ".git/ghpages-index"
try {
    if (Test-Path .git/ghpages-index) { Remove-Item .git/ghpages-index }

    # Le o subtree app/ do commit atual para o indice temporario.
    git read-tree HEAD:app

    # Adiciona um .nojekyll vazio (impede o Jekyll de filtrar arquivos).
    $blob = ("" | git hash-object -w --stdin)
    git update-index --add --cacheinfo 100644,$blob,.nojekyll

    # Monta um commit orfao com essa arvore e aponta gh-pages para ele.
    $tree = (git write-tree)
    $msg = "deploy: atualiza app no GitHub Pages ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"
    $commit = (git commit-tree $tree -m $msg)
    git branch -f gh-pages $commit
}
finally {
    if (Test-Path .git/ghpages-index) { Remove-Item .git/ghpages-index }
    Remove-Item Env:\GIT_INDEX_FILE -ErrorAction SilentlyContinue
}

# Publica.
git push -f origin gh-pages

Write-Host ""
Write-Host "Publicado. O GitHub Pages reconstroi em ~1 min:" -ForegroundColor Green
Write-Host "  https://7bar-apps.github.io/nihongo-jornada/" -ForegroundColor Cyan
