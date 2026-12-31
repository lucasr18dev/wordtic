import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGrid, pack, best, fragile } from './solver.js';
import { generate } from './gerar.js';
import { DAYS } from './dias.js';

const cellsOf = mask => mask.flatMap((row, r) => [...row].flatMap((ch, c) => ch === '#' ? [[r, c]] : []));

function assertValid(layout, words, grid) {
  assert.deepEqual(Object.keys(layout).sort(), words.toSorted());
  const letters = new Map();
  for (const [word, path] of Object.entries(layout)) {
    assert.equal(path.length, word.length);
    path.forEach((i, k) => {
      if (k) assert.ok(grid.near[i].includes(path[k - 1]), `${word} dá um salto`);
      assert.ok(!letters.has(i), 'célula usada duas vezes');
      letters.set(i, { word, ch: word[k] });
    });
  }
  for (const [i, a] of letters) for (const n of grid.near[i]) {
    const b = letters.get(n);
    assert.ok(!b || b.word === a.word || b.ch !== a.ch, `${a.ch} encosta em ${a.ch}`);
  }
}

// Força bruta escrita de outro jeito: põe letra por letra, palavra por palavra, sem ordem nem poda.
function fits(words, grid, used = new Map()) {
  if (!words.length) return true;
  const [word, ...rest] = words;
  const step = (path) => {
    if (path.length === word.length) return fits(rest, grid, new Map([...used, ...path.map((i, k) => [i, word[k]])]));
    return grid.list.some((_, i) => !used.has(i) && !path.includes(i) && (!path.length || grid.near[i].includes(path.at(-1)))
      && !grid.near[i].some(n => used.get(n) === word[path.length]) && step([...path, i]));
  };
  return step([]);
}

test('o solver concorda com a força bruta', () => {
  const grid = makeGrid(cellsOf(['###', '###', '.##']));
  const list = ['MEL', 'SAL', 'GEL', 'MEIA', 'LUVA', 'MAPA', 'COPO', 'BOLA', 'LIVRO', 'BLUSA'];
  let yes = 0, no = 0;
  for (const a of list) for (const b of list) if (a < b) {
    const layout = pack([a, b], grid);
    assert.equal(!!layout, fits([a, b], grid), `${a} + ${b}`);
    if (layout) { yes++; assertValid(layout, [a, b], grid); } else no++;
  }
  assert.ok(yes && no, 'o teste precisa ver casos que cabem e que não cabem');
});

test('a zona frágil contém o buraco, tem o dobro do tamanho e não muda', () => {
  DAYS.forEach(({ mask, hole }, seed) => {
    const grid = makeGrid(cellsOf(mask));
    const gone = hole.map(([r, c]) => grid.list.findIndex(([y, x]) => y === r && x === c));
    const zone = fragile(grid, gone, seed);
    assert.ok(gone.every(i => zone.has(i)));
    assert.equal(zone.size, hole.length * 2);
    assert.ok([...zone].every(i => i in grid.list));
    assert.deepEqual(zone, fragile(grid, gone, seed));
  });
});

test('todo dia do lote tem solução com o valor anunciado, e o gerador é determinístico', () => {
  for (const { mask, hole, words, best: top } of DAYS) {
    const grid = makeGrid(cellsOf(mask).filter(([r, c]) => !hole.some(h => h[0] === r && h[1] === c)));
    const end = best(words, grid);
    assert.equal(end.value, top);
    assertValid(end.layout, end.words, grid);
  }
  for (const i of [0, 1]) assert.deepEqual(JSON.parse(JSON.stringify(generate(i).day)), DAYS[i]);
});
