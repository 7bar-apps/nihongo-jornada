import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { listStops, stopStatus, isModuleDone, nextStop, samuraiStop, paradaSeguinte } from '../app/src/engine/journey.js';
import { emptyProgress, recordStop } from '../app/src/progress.js';

// Currículo de teste: tronco a → b, e um ramo r que abre depois de a.
const curriculo = {
  modulos: [
    { id: 'a', titulo: 'A', tipo: 'tronco' },
    { id: 'r', titulo: 'R', tipo: 'ramo', requer: 'a', lado: 'direita' },
    { id: 'b', titulo: 'B', tipo: 'tronco', requer: 'a' },
  ],
};
const licoes = (id) => [1, 2, 3].map((n) => ({ id: `${id}-${n}`, titulo: `Lição ${n}` }));
const modulos = { a: { id: 'a', licoes: licoes('a') }, r: { id: 'r', licoes: licoes('r') }, b: { id: 'b', licoes: licoes('b') } };
const stops = listStops(curriculo, modulos);

const concluir = (state, ...ids) => ids.reduce((s, id) => recordStop(s, id, 100), state);
const moduloInteiro = (id) => [`${id}-1`, `${id}-2`, `${id}-3`, `${id}-desafio`];
const status = (state) => stopStatus(curriculo, stops, state);

test('listStops gera 3 lições + desafio por módulo, na ordem do currículo', () => {
  assert.equal(stops.length, 12);
  assert.deepEqual(stops.slice(0, 4).map((s) => s.id), ['a-1', 'a-2', 'a-3', 'a-desafio']);
  assert.deepEqual(stops[3], { id: 'a-desafio', moduloId: 'a', tipo: 'desafio', indice: 3, titulo: 'Desafio' });
  assert.equal(stops[0].tipo, 'licao');
});

test('no início só a primeira parada do primeiro módulo está disponível', () => {
  const st = status(emptyProgress());
  assert.equal(st['a-1'], 'disponivel');
  for (const s of stops.slice(1)) assert.equal(st[s.id], 'bloqueada', s.id);
});

test('concluir uma lição libera a seguinte', () => {
  const st = status(concluir(emptyProgress(), 'a-1'));
  assert.equal(st['a-1'], 'concluida');
  assert.equal(st['a-2'], 'disponivel');
  assert.equal(st['a-3'], 'bloqueada');
});

test('concluir o desafio libera o próximo módulo do tronco e o ramo', () => {
  const state = concluir(emptyProgress(), ...moduloInteiro('a'));
  const st = status(state);
  assert.equal(isModuleDone('a', state), true);
  assert.equal(st['b-1'], 'disponivel');
  assert.equal(st['r-1'], 'disponivel');
  assert.equal(st['b-2'], 'bloqueada');
});

test('ramo concluído não altera o tronco, e o tronco avança sem o ramo', () => {
  const comRamo = concluir(emptyProgress(), ...moduloInteiro('a'), ...moduloInteiro('r'));
  assert.equal(status(comRamo)['b-1'], 'disponivel');
  assert.equal(status(comRamo)['b-2'], 'bloqueada');

  const semRamo = concluir(emptyProgress(), ...moduloInteiro('a'), 'b-1');
  assert.equal(status(semRamo)['b-2'], 'disponivel');
  assert.equal(status(semRamo)['r-1'], 'disponivel');
});

test('tentativa abaixo de 80% deixa a parada em andamento', () => {
  const st = status(recordStop(emptyProgress(), 'a-1', 50));
  assert.equal(st['a-1'], 'em-andamento');
  assert.equal(st['a-2'], 'bloqueada');
});

test('nextStop aponta a primeira parada não concluída do tronco', () => {
  assert.equal(nextStop(curriculo, stops, status(emptyProgress())), 'a-1');
  const meio = concluir(emptyProgress(), ...moduloInteiro('a'));
  assert.equal(nextStop(curriculo, stops, status(meio)), 'b-1');
});

test('com o tronco concluído, nextStop vai para o ramo; com tudo concluído, null', () => {
  const tronco = concluir(emptyProgress(), ...moduloInteiro('a'), ...moduloInteiro('b'));
  assert.equal(nextStop(curriculo, stops, status(tronco)), 'r-1');
  const tudo = concluir(tronco, ...moduloInteiro('r'));
  assert.equal(nextStop(curriculo, stops, status(tudo)), null);
});

test('samuraiStop é a última concluída do tronco, ou a primeira parada', () => {
  assert.equal(samuraiStop(curriculo, stops, status(emptyProgress())), 'a-1');
  const state = concluir(emptyProgress(), ...moduloInteiro('a'), ...moduloInteiro('r'), 'b-1');
  assert.equal(samuraiStop(curriculo, stops, status(state)), 'b-1');
});

test('kana: bolinhas laterais abrem só após concluir a lição e são opcionais', () => {
  const cur = { modulos: [{ id: 'hira', titulo: 'Hira', tipo: 'tronco' }] };
  const mods = {
    hira: {
      id: 'hira', fonte: 'kana', licoes: [
        { id: 'hira-1', titulo: 'V', grupos: ['vogais'], palavras: ['w1'] },
        { id: 'hira-2', titulo: 'K', grupos: ['k'], palavras: [] },
        { id: 'hira-3', titulo: 'S', grupos: ['s'], palavras: [] },
      ],
    },
  };
  const st = listStops(cur, mods);
  assert.ok(st.find((s) => s.id === 'hira-1-escrita' && s.lateral), 'tem lateral de escrita');
  assert.ok(st.find((s) => s.id === 'hira-1-palavras' && s.lateral), 'tem lateral de palavras');

  let status = stopStatus(cur, st, emptyProgress());
  assert.equal(status['hira-1'], 'disponivel');
  assert.equal(status['hira-1-escrita'], 'bloqueada', 'lateral fechada antes de concluir a lição');
  assert.equal(nextStop(cur, st, status), 'hira-1', 'nextStop ignora laterais');

  const s1 = recordStop(emptyProgress(), 'hira-1', 100);
  status = stopStatus(cur, st, s1);
  assert.equal(status['hira-1-escrita'], 'disponivel');
  assert.equal(status['hira-1-palavras'], 'disponivel');
  assert.equal(status['hira-2'], 'disponivel', 'lição 2 abre sem precisar das laterais');
  assert.equal(nextStop(cur, st, status), 'hira-2');
});

// ---- Currículo REAL: tronco N5 completo (Plano B) ----
const aqui = dirname(fileURLToPath(import.meta.url));
const lerConteudo = (nome) => JSON.parse(readFileSync(join(aqui, '../app/content', nome), 'utf8'));
const curriculoReal = lerConteudo('curriculo.json');
const modulosReais = Object.fromEntries(
  curriculoReal.modulos.map((m) => [m.id, lerConteudo(m.arquivo)]),
);
const stopsReais = listStops(curriculoReal, modulosReais);
const troncoIds = curriculoReal.modulos.filter((m) => m.tipo === 'tronco').map((m) => m.id);
// Conclui (pct 100) todas as paradas dos módulos indicados.
const concluirModulos = (state, ids) =>
  stopsReais.filter((s) => ids.includes(s.moduloId)).reduce((s, stop) => recordStop(s, stop.id, 100), state);
const statusReal = (state) => stopStatus(curriculoReal, stopsReais, state);

test('concluir o Desafio de n5-01 abre n5-02 e mantém n5-03 bloqueado', () => {
  const ate = troncoIds.slice(0, troncoIds.indexOf('n5-01-saudacoes') + 1);
  const st = statusReal(concluirModulos(emptyProgress(), ate));
  assert.equal(st['n5-02-desu-1'], 'disponivel');
  assert.equal(st['n5-03-kore-1'], 'bloqueada');
  assert.equal(nextStop(curriculoReal, stopsReais, st), 'n5-02-desu-1');
});

test('tronco real: começa por hiragana, katakana e n5-01-saudacoes', () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'app', 'content');
  const cur = JSON.parse(readFileSync(join(dir, 'curriculo.json'), 'utf8'));
  const tronco = cur.modulos.filter((m) => m.tipo === 'tronco').map((m) => m.id);
  assert.deepEqual(tronco.slice(0, 3), ['hiragana', 'katakana', 'n5-01-saudacoes']);
});

test('paradaSeguinte: depois de concluir uma lição, a próxima do caminho (mesmo revisitando uma antiga)', () => {
  const st = status(concluir(emptyProgress(), 'a-1', 'a-2'));
  assert.equal(paradaSeguinte(curriculo, stops, st, 'a-1'), 'a-2');
  assert.equal(paradaSeguinte(curriculo, stops, st, 'a-2'), 'a-3');
});
test('paradaSeguinte: a seguinte bloqueada → null; no ramo, segue dentro do ramo', () => {
  const st = status(concluir(emptyProgress(), 'a-1'));
  assert.equal(paradaSeguinte(curriculo, stops, st, 'a-3'), null);
  const st2 = status(concluir(emptyProgress(), ...moduloInteiro('a'), 'r-1'));
  assert.equal(paradaSeguinte(curriculo, stops, st2, 'r-1'), 'r-2');
  assert.equal(paradaSeguinte(curriculo, stops, st2, 'a-desafio'), 'b-1');
});
