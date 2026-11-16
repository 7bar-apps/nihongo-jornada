import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personagemSvg, equipDe, CAMADAS } from '../app/src/ui/samurai.js';

test('sem itens: só o corpo base, sem camadas', () => {
  assert.ok(!personagemSvg('samurai').includes('data-camada'));
  assert.ok(personagemSvg('geisha').includes('#efe6d2')); // vestido simples
});

test('cada item equipado vira uma camada; desconhecidos são ignorados', () => {
  const svg = personagemSvg('samurai', { cabeca: 'kabuto', ataque: 'katana', pes: 'nao-existe' });
  assert.ok(svg.includes('data-camada="cabeca:kabuto"'));
  assert.ok(svg.includes('data-camada="ataque:katana"'));
  assert.ok(!svg.includes('nao-existe'));
});

test('companheiro e defesa ficam atrás do corpo; ataque na frente', () => {
  const svg = personagemSvg('samurai', { companheiro: 'shiba', ataque: 'katana' });
  const corpo = svg.indexOf('#f2c9a0');
  assert.ok(svg.indexOf('companheiro:shiba') < corpo);
  assert.ok(svg.indexOf('ataque:katana') > corpo);
});

test('equipDe monta {slot: id} só com itens equipados', () => {
  const cat = [{ id: 'kasa', slot: 'cabeca' }, { id: 'geta', slot: 'pes' }];
  assert.deepEqual(equipDe([{ item_id: 'kasa', equipado: true }, { item_id: 'geta', equipado: false }], cat), { cabeca: 'kasa' });
});

test('todo item do catálogo da loja tem desenho', () => {
  const ids = ['hachimaki', 'kasa', 'kanzashi', 'kabuto', 'kabuto-ouro', 'yukata', 'kimono-azul', 'kimono-vermelho', 'haori', 'kimono-seda',
    'hakama-preta', 'hakama-cinza', 'momohiki', 'waraji', 'geta', 'tabi', 'suneate', 'bokken', 'katana', 'yari', 'naginata',
    'leque', 'wagasa', 'tate', 'lanterna', 'shiba', 'maneki', 'dragao',
    'kitsune', 'tanuki', 'tengu', 'kirin', 'daisho-musashi', 'armadura-daimyo'];
  for (const id of ids) assert.ok(CAMADAS[id], id);
});
