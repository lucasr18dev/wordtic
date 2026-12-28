// Gerador do Baggit para palavras. Cria dias.js: npm run gerar [dias]. Mesmo índice, mesmo desafio.
import { writeFileSync } from 'node:fs';
import { makeGrid, connected, pathsOf, best } from './solver.js';

const AREA = [24, 40]; // acima de 7×6 a célula fica menor que o dedo no celular
const TAX = .2;

// Coisas de mala, só palavras que se escrevem sem acento.
const WORDS = `GEL GIZ FIO SAL MEL MEIA LUVA MAPA CABO GUIA BOLA DADO FACA COPO BOTA SAIA LUPA CAPA GAZE FITA VELA CUBO XALE
REDE GIBI LIVRO LENTE CINTO LENÇO CHAVE PENTE BLUSA CALÇA TERNO CANGA BOLSA MANTA DRONE APITO GORRO TOUCA CARTA GARFO SUNGA
PINÇA MOEDA XAMPU ANZOL BATOM CORDA PILHA PIJAMA LUNETA TOALHA CAMISA CASACO CANETA ESCOVA AGENDA COLETE XADREZ BONECA SAPATO
QUEIJO CADERNO CHINELO PERFUME TESOURA JAQUETA BARALHO GARRAFA ESPELHO VESTIDO GRAVATA VIOLINO CELULAR REVISTA PRANCHA ALICATE`.split(/\s+/);

// Letra rara vale mais. Tudo vezes 5: a taxa de 1/5 dá sempre inteiro.
const POINTS = { 1: 'AEIOSUMRT', 2: 'DLCP', 3: 'NBÇ', 4: 'FGHV', 5: 'J', 6: 'Q', 8: 'XZ' };
const valueOf = word => 5 * [...word].reduce((sum, ch) => sum + Number(Object.keys(POINTS).find(p => POINTS[p].includes(ch))), 0);

function random(seed) { // mulberry32
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const deadEnds = grid => grid.near.filter(n => n.length < 2).length;
const sound = grid => grid.list.length > 0 && connected(grid) && deadEnds(grid) <= 2;

// Retângulo base com 1 a 3 cortes ou abas, espelhados em ~60% dos dias.
function bagShape(rnd) {
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const rows = int(5, 6), cols = int(6, 7);
  const mirror = rnd() < .6 ? (rnd() < .7 ? 'h' : 'v') : '';
  const live = Array.from({ length: rows }, () => Array(cols).fill(true));
  const paint = (r, c, h, w, on) => {
    for (let i = r; i < r + h; i++) for (let j = c; j < c + w; j++) {
      const spots = [[i, j]];
      if (mirror === 'h') spots.push([i, cols - 1 - j]);
      if (mirror === 'v') spots.push([rows - 1 - i, j]);
      for (const [y, x] of spots) if (live[y]?.[x] !== undefined) live[y][x] = on;
    }
  };
  if (rnd() < .3) { // corpo mais baixo com uma aba saindo por cima
    paint(0, 0, 1, cols, false);
    paint(0, int(0, cols - 3), 1, int(2, 3), true);
  }
  for (let n = int(1, 3); n > 0; n--) {
    const h = int(1, 2), w = int(1, 2);
    if (rnd() < .75) paint(rnd() < .5 ? 0 : rows - h, rnd() < .5 ? 0 : cols - w, h, w, false); // canto
    else paint(int(1, rows - h - 1), int(1, cols - w - 1), h, w, false); // furo
  }
  const used = (line) => line.some(Boolean);
  const keepCols = live[0].map((_, c) => used(live.map(row => row[c])));
  return live.filter(used).map(row => row.filter((_, c) => keepCols[c]));
}

// Palavras até passar da área em 35% a 75%: sempre sobra o que escolher.
function buildPool(rnd, area) {
  const pool = [];
  let total = 0;
  for (const word of WORDS.map(w => [rnd(), w]).sort((a, b) => a[0] - b[0]).map(x => x[1])) {
    if (total >= area * 1.35) break;
    pool.push([word, valueOf(word)]);
    total += word.length;
  }
  return total > area * 1.75 ? null : pool;
}

// O buraco também é um caminho manhattan, de 10% a 20% da mala.
function makeHole(rnd, g1) {
  const size = Math.ceil(g1.list.length * (.1 + rnd() * .08));
  const paths = pathsOf(g1, size).flat();
  const hole = paths[Math.floor(rnd() * paths.length)];
  const grid = makeGrid(g1.list.filter((_, i) => !hole.includes(i)));
  return sound(grid) ? { hole: hole.map(i => g1.list[i]), grid } : null;
}

// Um sorteio completo. Devolve o desafio, ou null se algum filtro de qualidade reprovar.
function attempt(seed) {
  const rnd = random(seed);
  const bag = bagShape(rnd);
  const cells = bag.flatMap((row, r) => row.flatMap((on, c) => on ? [[r, c]] : []));
  const g1 = makeGrid(cells);
  if (cells.length < AREA[0] || cells.length > AREA[1] || cells.length === bag.length * bag[0].length || !sound(g1)) return null;
  const pool = buildPool(rnd, cells.length);
  const made = pool && makeHole(rnd, g1);
  if (!made) return null;

  // O ótimo do fim é o teto do desafio inteiro: ele também cabe na mala sem buraco, e levar só ele não paga descarte.
  const end = best(pool, made.grid, 3);
  if (!end || end.ways < 3) return null;

  // Quem enche a mala sem pensar no imprevisto termina, mas longe das 3 estrelas.
  const greedy = best(pool, g1);
  const left = greedy && best(pool.filter(([w]) => greedy.words.includes(w)), made.grid);
  if (!left) return null;
  const survived = left.value - TAX * (greedy.value - left.value);
  if (survived > end.value * .85) return null;

  return { mask: bag.map(row => row.map(on => on ? '#' : '.').join('')), hole: made.hole, words: pool, best: end.value };
}

export function generate(index) {
  for (let n = 0; ; n++) {
    const day = attempt(index * 1e6 + n);
    if (day) return { day, tries: n + 1 };
  }
}

if (process.argv[1]?.endsWith('gerar.js')) {
  const days = Array.from({ length: Number(process.argv[2] ?? 300) }, (_, i) => {
    const { day, tries } = generate(i);
    console.log(`${i}: ótimo ${day.best}, ${tries} tentativas`);
    return day;
  });
  writeFileSync(new URL('dias.js', import.meta.url),
    `// Gerado por gerar.js. Não edite à mão.\nexport const DAYS = [\n${days.map(d => '  ' + JSON.stringify(d)).join(',\n')}\n];\n`);
}
