-- Nihongo RPG — Etapa 6: equipamentos por parte do corpo (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa5-loja.sql.
-- Espaços: cabeca, tronco, pernas, pes, ataque, defesa, companheiro.

alter table public.itens drop constraint if exists itens_slot_check;
-- "not valid" primeiro: os itens antigos ainda têm roupa/acessorio; validamos no fim.
alter table public.itens add constraint itens_slot_check
  check (slot in ('cabeca', 'tronco', 'pernas', 'pes', 'ataque', 'defesa', 'companheiro')) not valid;

-- Itens que mudaram de espaço: tira de "equipado" para não sobrar dois por espaço.
update public.inventario set equipado = false
  where item_id in ('yukata', 'kimono-azul', 'kimono-vermelho', 'haori', 'kimono-seda',
                    'leque', 'wagasa', 'lanterna', 'katana', 'dragao');

insert into public.itens (id, nome, slot, icone, moeda, preco, ordem) values
  -- cabeça
  ('hachimaki',       'Faixa hachimaki',         'cabeca',      '🎌', 'mon',    40, 10),
  ('kasa',            'Chapéu de palha',         'cabeca',      '👒', 'mon',    60, 11),
  ('kanzashi',        'Enfeite kanzashi',        'cabeca',      '🌸', 'mon',    80, 12),
  ('kabuto',          'Capacete kabuto',         'cabeca',      '⛑️', 'mon',   150, 13),
  ('kabuto-ouro',     'Kabuto dourado',          'cabeca',      '👑', 'koban',   3, 14),
  -- tronco
  ('yukata',          'Yukata de festival',      'tronco',      '🎏', 'mon',   100, 20),
  ('kimono-azul',     'Quimono azul',            'tronco',      '👘', 'mon',   120, 21),
  ('kimono-vermelho', 'Quimono vermelho',        'tronco',      '🥻', 'mon',   120, 22),
  ('haori',           'Haori preto',             'tronco',      '🥋', 'mon',   200, 23),
  ('kimono-seda',     'Quimono de seda dourada', 'tronco',      '✨', 'koban',   5, 24),
  -- pernas
  ('momohiki',        'Calça momohiki',          'pernas',      '👖', 'mon',    60, 30),
  ('hakama-cinza',    'Hakama cinza',            'pernas',      '🩶', 'mon',   110, 31),
  ('hakama-preta',    'Hakama preta',            'pernas',      '🖤', 'mon',   160, 32),
  -- pés
  ('tabi',            'Meias tabi',              'pes',         '🧦', 'mon',    30, 40),
  ('waraji',          'Sandálias waraji',        'pes',         '🩴', 'mon',    45, 41),
  ('geta',            'Tamancos geta',           'pes',         '🥿', 'mon',    70, 42),
  ('suneate',         'Caneleiras suneate',      'pes',         '🥾', 'mon',   180, 43),
  -- ataque
  ('bokken',          'Espada de madeira bokken','ataque',      '🏏', 'mon',    80, 50),
  ('katana',          'Katana',                  'ataque',      '⚔️', 'mon',   250, 51),
  ('yari',            'Lança yari',              'ataque',      '🔱', 'mon',   200, 52),
  ('naginata',        'Naginata',                'ataque',      '🗡️', 'mon',   300, 53),
  -- defesa
  ('lanterna',        'Lanterna de papel',       'defesa',      '🏮', 'mon',    50, 60),
  ('leque',           'Leque de guerra',         'defesa',      '🪭', 'mon',    70, 61),
  ('wagasa',          'Guarda-chuva wagasa',     'defesa',      '⛱️', 'mon',    90, 62),
  ('tate',            'Escudo tate',             'defesa',      '🛡️', 'mon',   140, 63),
  -- companheiro
  ('maneki',          'Gato da sorte maneki',    'companheiro', '🐱', 'mon',   150, 70),
  ('shiba',           'Cão shiba',               'companheiro', '🐕', 'mon',   220, 71),
  ('dragao',          'Companheiro dragão',      'companheiro', '🐉', 'koban',   4, 72)
on conflict (id) do update set nome = excluded.nome, slot = excluded.slot, icone = excluded.icone,
  moeda = excluded.moeda, preco = excluded.preco, ordem = excluded.ordem;

alter table public.itens validate constraint itens_slot_check;
