// Solver do Baggit em que a peça é uma palavra: a forma é livre, qualquer caminho manhattan com uma célula por letra.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NODES = 300; // por conjunto; estourou, o resultado é "não sei" e o gerador troca de seed

// Grade como lista de células vivas; `near` guarda as vizinhas vivas.
export function makeGrid(cells) {
  const list = cells.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const at = new Map(list.map(([r, c], i) => [r * 100 + c, i]));
  const near = list.map(([r, c]) => DIRS.map(([dr, dc]) => at.get((r + dr) * 100 + c + dc)).filter(i => i !== undefined));
  return { list, near, paths: new Map() };
}

export function connected(grid) {
  const seen = new Set([0]);
  for (const i of seen) grid.near[i].forEach(n => seen.add(n));
  return seen.size === grid.list.length;
}

// Caminhos de n células, agrupados pela primeira célula coberta na ordem de leitura. Ida e volta contam: as letras mudam de lugar.
export function pathsOf(grid, n) {
  if (grid.paths.has(n)) return grid.paths.get(n);
  const byFirst = grid.list.map(() => []);
  const grow = path => {
    if (path.length === n) return byFirst[Math.min(...path)].push(path);
    for (const j of grid.near[path.at(-1)]) if (!path.includes(j)) grow([...path, j]);
  };
  grid.list.forEach((_, i) => grow([i]));
  grid.paths.set(n, byFirst);
  return byFirst;
}

// Zona frágil: o buraco e outras tantas vizinhas. O sorteio parte da seed, então é a mesma para todo mundo.
export function fragile(grid, hole, seed) {
  const zone = new Set(hole);
  for (let r = seed + 1; zone.size < hole.length * 2;) {
    const edge = [...zone].flatMap(i => grid.near[i]).filter(i => !zone.has(i));
    if (!edge.length) break;
    r = r * 16807 % 2147483647;
    zone.add(edge[r % edge.length]);
  }
  return zone;
}

// Encaixa TODAS as palavras sem encostar letras iguais: { palavra: caminho }, null se é impossível, undefined se desistiu.
export function pack(words, grid) {
  let slack = grid.list.length - words.join('').length;
  if (slack < 0) return null;
  const order = words.toSorted((a, b) => b.length - a.length);
  const occ = new Array(grid.list.length).fill(null); // null = indefinida, false = vazia, ou a letra
  const spots = new Map();
  let nodes = 0;

  function walk(i) {
    if (spots.size === order.length) return true;
    while (i < occ.length && occ[i] !== null) i++;
    if (i === occ.length) return false;
    if (++nodes > NODES) return undefined;
    for (const word of order) {
      if (spots.has(word)) continue;
      for (const path of pathsOf(grid, word.length)[i]) {
        if (path.some((j, k) => occ[j] !== null || grid.near[j].some(n => occ[n] === word[k]))) continue;
        path.forEach((j, k) => { occ[j] = word[k]; });
        spots.set(word, path);
        const ok = walk(i + 1);
        if (ok !== false) return ok;
        spots.delete(word);
        for (const j of path) occ[j] = null;
      }
    }
    if (!slack) return false;
    slack--;
    occ[i] = false;
    const ok = walk(i + 1);
    if (ok !== false) return ok;
    occ[i] = null;
    slack++;
    return false;
  }

  const ok = walk(0);
  if (!ok) return ok === false ? null : undefined;
  return Object.fromEntries(spots);
}

// Melhor conjunto que cabe. `pool` é [[palavra, valor]]; `ways` conta soluções a até 10% da melhor, parando em `want`.
export function best(pool, grid, want = 1) {
  const sets = [];
  for (let mask = 0; mask < 1 << pool.length; mask++) {
    let area = 0, value = 0;
    for (let k = 0; k < pool.length; k++) if (mask >> k & 1) { area += pool[k][0].length; value += pool[k][1]; }
    if (area <= grid.list.length) sets.push({ mask, value });
  }
  sets.sort((a, b) => b.value - a.value);

  let top = null, ways = 0;
  for (const { mask, value } of sets) {
    if (top && (ways >= want || value < top.value * .9)) break;
    const words = pool.filter((_, k) => mask >> k & 1).map(p => p[0]);
    const layout = pack(words, grid);
    if (layout === undefined && !top) return null; // sem prova de ótimo, a seed não serve
    if (!layout) continue;
    ways++;
    top ??= { words, value, layout };
  }
  return top && { ...top, ways };
}
