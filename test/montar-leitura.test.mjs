import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarChallenge, leituraChallenge } from '../app/src/engine/session-builder.js';

const rng = () => 0.1;

test('montarChallenge: banco traz blocos + extras; blocos na ordem; kind/itemId', () => {
  const item = { id: 'm1', direcao: 'pt-jp', prompt: 'Eu sou estudante.', blocos: ['わたし', 'は', 'がくせい', 'です'], extras: ['ねこ', 'を'] };
  const d = montarChallenge(item, rng);
  assert.equal(d.kind, 'montar');
  assert.equal(d.itemId, 'm1');
  assert.equal(d.direcao, 'pt-jp');
  assert.deepEqual(d.blocos, ['わたし', 'は', 'がくせい', 'です']);
  assert.deepEqual([...d.banco].sort(), [...item.blocos, ...item.extras].sort());
  assert.equal(d.banco.length, 6);
});
test('montarChallenge: sem blocos → null', () => {
  assert.equal(montarChallenge({ id: 'x', direcao: 'jp-pt', prompt: 'a', blocos: [], extras: [] }, rng), null);
});
test('leituraChallenge: uma entrada por pergunta, com texto e opções contendo a resposta', () => {
  const item = { id: 'l1', nivel: 'N5', texto: 'これはねこです。', furigana: 'これはねこです。', perguntas: [
    { pergunta: 'O que é?', resposta: 'um gato', opcoes: ['um gato', 'um cão'] },
    { pergunta: 'Cor?', resposta: 'preto', opcoes: ['preto', 'branco'] },
  ] };
  const ds = leituraChallenge(item);
  assert.equal(ds.length, 2);
  assert.ok(ds.every((d) => d.kind === 'leitura' && d.itemId === 'l1' && d.texto === 'これはねこです。'));
  assert.ok(ds[0].opcoes.includes('um gato'));
  assert.equal(ds[0].resposta, 'um gato');
});
test('leituraChallenge: descarta pergunta sem a resposta nas opções', () => {
  const item = { id: 'l2', texto: 't', furigana: 't', perguntas: [
    { pergunta: 'p', resposta: 'certo', opcoes: ['errado1', 'errado2'] },
  ] };
  assert.equal(leituraChallenge(item).length, 0);
});
