// Só efeito: nada aqui muda a partida, e o jogo roda inteiro sem este arquivo.
import { gsap } from 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/index.js';
import { MorphSVGPlugin } from 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/MorphSVGPlugin.js';
import { Physics2DPlugin } from 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/Physics2DPlugin.js';
import { LOGO } from './logo.js';

gsap.registerPlugin(MorphSVGPlugin, Physics2DPlugin);
gsap.config({ nullTargetWarn: false }); // a mesma abertura serve ao início, que não tem mala nem palavras

const VIVID = ['#e85c41', '#ffb15d', '#00bf8f', '#52bad5', '#fafafa'];
// Gradiente do desafio; no imprevisto a primeira cor já é o fundo, então ele vai da segunda ao branco.
const heat = at => {
  const css = getComputedStyle(document.documentElement), hue2 = css.getPropertyValue('--hue2');
  return gsap.utils.interpolate(document.documentElement.classList.contains('hit') ? [hue2, '#fafafa'] : [css.getPropertyValue('--hue'), hue2], at);
};
const { random } = gsap.utils;
const SQUARE = 'M0 0H256V256H0Z';

const layer = document.body.appendChild(document.createElement('div'));
layer.id = 'fx';
layer.ariaHidden = 'true';

// Pulso de cor que atravessa o título.
const pulse = () => gsap.fromTo('#beam', { attr: { x1: -1800, x2: -300 } }, { attr: { x1: 3700, x2: 5200 }, duration: 1.3, ease: 'sine.inOut', overwrite: true });

const boxOf = path => {
  const { x, y, width, height } = path.getBBox();
  return `M${x} ${y}H${x + width}V${y + height}H${x}Z`;
};

// A letra vira célula e volta a ser letra.
function flip(path) {
  if (gsap.isTweening(path)) return;
  const letter = path.getAttribute('d');
  gsap.timeline()
    .to(path, { morphSVG: boxOf(path), duration: .3, ease: 'expo.in' })
    .to(path, { morphSVG: letter, duration: .55, ease: 'expo.out' })
    .set(path, { attr: { d: letter } });
}
document.addEventListener('pointerover', e => { if (e.target.closest('h1 path')) flip(e.target); });

// Tela parada continua viva: um pulso e uma letra trocando de forma a cada poucos segundos.
function breathe(title) {
  pulse();
  flip(random([...title.children].flatMap(svg => [...svg.children])));
  gsap.delayedCall(3.6, breathe, [title]);
}

export function intro(screen) {
  const title = screen.querySelector('h1');
  title.querySelectorAll('path').forEach((path, i) => {
    const letter = path.getAttribute('d');
    path.setAttribute('d', boxOf(path));
    gsap.to(path, { morphSVG: letter, duration: .7, delay: .1 + i * .06, ease: 'expo.inOut' });
  });
  gsap.from(screen.querySelectorAll('#board button'), { scale: 0, duration: .45, ease: 'back.out(1.6)', stagger: { grid: 'auto', from: 'center', amount: .35 }, clearProps: 'transform' });
  gsap.from(screen.querySelectorAll('nav a, #words button'), { y: 40, opacity: 0, duration: .4, delay: .25, ease: 'back.out(1.6)', stagger: .04, clearProps: 'transform,opacity' });
  gsap.delayedCall(1.2, screen.id === 'home' ? breathe : pulse, [title]);
}

// A letra escorre da célula anterior.
export function letter(cell, from) {
  const dx = from ? Math.sign(cell.offsetLeft - from.offsetLeft) : 0, dy = from ? Math.sign(cell.offsetTop - from.offsetTop) : 0;
  gsap.fromTo(cell.firstChild, { xPercent: dx * -90, yPercent: dy * -90, scale: .5 }, { xPercent: 0, yPercent: 0, scale: 1, duration: .25, ease: 'back.out(2)', overwrite: true });
  gsap.fromTo(cell, { scale: 1.14, zIndex: 2 }, { scale: 1, duration: .25, ease: 'power2.out', clearProps: 'scale,zIndex' });
  navigator.vibrate?.(8);
}

function glow(cell, from, to, angle, delay = 0) {
  gsap.set(cell, { '--c1': from, '--c2': to, '--a': `${angle}deg` });
  gsap.timeline({ delay }).fromTo(cell, { '--glow': 0 }, { '--glow': 1, duration: .1 }).to(cell, { '--glow': 0, duration: .35, ease: 'power2.in' });
}

// Palavra pronta: o gradiente corre pelo caminho desenhado, dobrando as esquinas com ele.
export function word(cells) {
  cells.forEach((cell, k) => {
    const [a, b] = k + 1 < cells.length ? [cell, cells[k + 1]] : [cells[k - 1], cell];
    const angle = Math.atan2(b.offsetTop - a.offsetTop, b.offsetLeft - a.offsetLeft) * 180 / Math.PI + 90;
    glow(cell, heat(k / cells.length), heat((k + 1) / cells.length), Math.round(angle), k * .05);
    gsap.timeline({ delay: k * .05 }).to(cell, { y: -9, zIndex: 2, duration: .12, ease: 'power2.out' }).to(cell, { y: 0, duration: .4, ease: 'bounce.out', clearProps: 'y,zIndex' });
  });
  pulse();
  navigator.vibrate?.([12, 40, 24]);
}

// Palavra virada para a ordem de leitura: cada letra gira no lugar.
export function turn(cells) {
  gsap.fromTo(cells.map(cell => cell.firstChild), { xPercent: 0, yPercent: 0, scaleX: -1, scaleY: 1 }, { scaleX: 1, duration: .4, stagger: .05, ease: 'back.out(1.6)', overwrite: true });
}

export function refuse(cell, rivals) {
  if (gsap.isTweening(cell)) return; // o dedo parado em cima repete a recusa
  gsap.fromTo(cell, { x: -9 }, { x: 0, duration: .5, ease: 'elastic.out(1.4, .2)', clearProps: 'x' });
  gsap.fromTo(rivals, { scale: 1.2 }, { scale: 1, duration: .5, ease: 'elastic.out(1, .4)', clearProps: 'scale' });
  navigator.vibrate?.(40);
}

const counters = new WeakMap();
export function count(el, to, { from = Number(el.textContent), duration = .5 } = {}) {
  const state = counters.get(el) ?? { shown: from };
  counters.set(el, state);
  if (state.to === to) return;
  state.to = to;
  gsap.to(state, { shown: to, duration, ease: 'power3.out', overwrite: true, onUpdate: () => { el.textContent = Math.round(state.shown); } });
  gsap.fromTo(el, { scale: 1.12 }, { scale: 1, duration: duration + .2, transformOrigin: '0 100%', ease: 'elastic.out(1, .5)', overwrite: true });
}

const center = el => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, size: width };
};

// Letra solta, com física, por cima de tudo.
function toss(ch, { x, y, size }, back, front, physics, delay = 0) {
  const tile = layer.appendChild(document.createElement('b'));
  tile.textContent = ch;
  Object.assign(tile.style, { background: back, color: front });
  gsap.set(tile, { x: x - size / 2, y: y - size / 2, width: size, height: size, fontSize: size * .78 });
  gsap.to(tile, { physics2D: physics, rotation: random(-400, 400), duration: 2.2, delay, ease: 'none', onComplete: () => tile.remove() });
}

// A tela nova abre em círculo a partir de um ponto.
function wipe({ x, y }, update) {
  if (!document.startViewTransition) return update();
  const root = document.documentElement;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('wipe');
  const change = document.startViewTransition(update);
  change.ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.7, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
  ), () => {}); // aba escondida pula a transição, mas a tela muda do mesmo jeito
  change.finished.finally(() => root.classList.remove('wipe'));
}

// Imprevisto: a mala trava e treme, a cor nasce do buraco, e as palavras atingidas desabam.
export function hit(holes, fallen, update) {
  const spots = holes.map(center);
  const origin = { x: spots.reduce((sum, s) => sum + s.x, 0) / spots.length, y: spots.reduce((sum, s) => sum + s.y, 0) / spots.length };
  const loose = fallen.map(cell => [cell.textContent, center(cell)]);
  navigator.vibrate?.([60, 40, 120]);
  const burst = () => wipe(origin, () => {
    update();
    for (const [ch, spot] of loose) toss(ch, spot, 'var(--ink)', 'var(--on-ink)', { velocity: random(150, 480), angle: random(-130, -50), gravity: 1500 }, random(0, .25));
    gsap.from('#board .hole', { scale: 5, rotation: -180, opacity: 0, duration: .5, stagger: .06, ease: 'back.out(1.4)' });
    gsap.fromTo('#game', { x: -14 }, { x: 0, duration: .8, ease: 'elastic.out(1.3, .15)', clearProps: 'x' });
    pulse();
  });
  gsap.fromTo('#board', { x: -3 }, { x: 3, duration: .05, repeat: 7, yoyo: true, ease: 'none', clearProps: 'x', onComplete: burst });
}

// Fim: Wordtic vira Vitória, letra por letra, e as letras da mala explodem uma vez por estrela.
export function finish(button, update, { stars, points, letters }) {
  wipe(center(button), () => {
    update();
    const paths = [...document.querySelectorAll('#verdict path')], { d } = LOGO.Wordtic;
    paths.forEach((path, i) => {
      const letter = path.getAttribute('d');
      path.setAttribute('d', i < paths.length - 1 ? d[i] : d.slice(i).join('')); // Quase tem 5: a última junta o que sobrou
      gsap.to(path, { morphSVG: letter, duration: .9, delay: .45 + i * .07, ease: 'expo.inOut' });
    });
    const total = document.getElementById('points');
    count(total, points, { from: 0, duration: 1.4 });
    document.querySelectorAll('#goals .won').forEach((goal, i) => {
      const path = goal.querySelector('path'), star = path.getAttribute('d'), delay = .7 + i * .3;
      path.setAttribute('d', SQUARE);
      gsap.to(path, { morphSVG: star, duration: .6, delay, ease: 'back.inOut(2)' });
      gsap.fromTo(goal, { scale: .8 }, { scale: 1, duration: .7, delay: delay + .2, ease: 'elastic.out(1, .4)' });
      [...letters].forEach((ch, k) => {
        const spot = { ...center(total), size: random(22, 46) };
        gsap.delayedCall(delay + .3, toss, [ch, spot, random(VIVID), '#0b0b0c', { velocity: random(350, 1000), angle: random(-150, -30), gravity: 1300 }]);
      });
    });
    if (stars) gsap.delayedCall(1.9, breathe, [document.getElementById('verdict')]);
  });
}
