<script setup>
// Affiche orange entourée d'une trame halftone : grille régulière de points dont la taille décroît avec la distance au bloc
// (technique de halftone-frame.js). Le SVG se redessine tout seul quand le poster change de taille.
// Animation : une vague traverse la trame de gauche à droite et fait varier la taille des points (amplitude nulle au bord → la trame y reste collée).
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import star4 from '../assets/poster/star4-dots.svg';
import star5 from '../assets/poster/star5-dots.svg';

// Option : <Poster halftone> affiche la trame autour (désactivée par défaut)
const props = defineProps({ halftone: { type: Boolean, default: false } });

const root = ref(null);
const svg = ref(null);
const path = ref(null);

// Réglages (cf. options de halftoneFrame) :
//   size : taille max des points (0.5 = ils se touchent)   curve : vitesse du fondu   jitter : variation aléatoire de la taille
const OPTS = { size: 0.62, curve: 1.7, jitter: 0.35 };
const WAVE = { amp: 0.45, period: 7, length: 320 }; // amplitude (fraction du rayon), durée d'une traversée (s), largeur d'une vague (px)
const clamp = (a, v, b) => Math.min(b, Math.max(a, v));
const spread = ref(60);
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Bruit déterministe : les points ne « sautent » pas quand on redimensionne.
const noise = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
// Distance signée à un rectangle arrondi (négative à l'intérieur).
const dist = (px, py, w, h, r) => {
  const qx = Math.abs(px - w / 2) - (w / 2 - r), qy = Math.abs(py - h / 2) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

let dots = []; // { x, y, r, sd, k } : position, rayon de base, distance au poster, part d'animation (0 au bord → 1 loin)

function render(time) {
  if (!path.value) return;
  const ph = (time / WAVE.period) * Math.PI * 2;
  let d = '';
  for (const o of dots) {
    // la phase dépend de la position horizontale : la vague avance de gauche à droite ; amplitude nulle au bord
    const rr = o.r * (1 + WAVE.amp * o.k * Math.sin((o.x / WAVE.length) * Math.PI * 2 - ph));
    if (rr < 0.3) continue;
    d += `M${(o.x - rr).toFixed(1)} ${o.y.toFixed(1)}a${rr.toFixed(2)} ${rr.toFixed(2)} 0 1 0 ${(2 * rr).toFixed(2)} 0a${rr.toFixed(2)} ${rr.toFixed(2)} 0 1 0 ${(-2 * rr).toFixed(2)} 0`;
  }
  path.value.setAttribute('d', d);
}

function draw() {
  const el = root.value;
  if (!props.halftone || !el || !svg.value) return;
  const S = clamp(36, Math.round(window.innerWidth * 0.045), 72);
  spread.value = S;
  const G = clamp(5, Math.round(S / 9), 8);
  const w = el.offsetWidth, h = el.offsetHeight;
  const r0 = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const r = Math.min(r0, w / 2, h / 2), W = w + 2 * S, H = h + 2 * S;
  // grille calée sur les 4 bords du poster : un nombre entier de cellules sur chaque côté → la 1re rangée touche le bord
  const IN = 2; // rapproche la trame du poster : la grille est calée sur un rectangle réduit de IN px de chaque côté
  const wi = w - 2 * IN, hi = h - 2 * IN;
  const nx = Math.max(1, Math.round(wi / G)), ny = Math.max(1, Math.round(hi / G));
  const Gx = wi / nx, Gy = hi / ny, rmax = ((Gx + Gy) / 2) * OPTS.size;
  const px = Math.ceil((S + IN) / Gx), py = Math.ceil((S + IN) / Gy);
  dots = [];
  for (let ky = -py; ky < ny + py; ky++) {
    for (let kx = -px; kx < nx + px; kx++) {
      const x = S + IN + (kx + 0.5) * Gx, y = S + IN + (ky + 0.5) * Gy;
      const sd = dist(x - S, y - S, w, h, r);
      if (sd < 0) continue;            // l'intérieur est le poster lui-même
      const t0 = 1 - sd / S;
      if (t0 <= 0) continue;
      // pas de hasard près du bord (les points s'y touchent), de plus en plus de variation vers l'extérieur
      const t = Math.pow(t0, OPTS.curve) * (1 + (noise(x, y) - 0.5) * OPTS.jitter * (1 - t0));
      const rr = rmax * t;
      if (rr < 0.35) continue;
      dots.push({ x, y, r: rr, sd, k: Math.min(1, sd / (S * 0.5)) });
    }
  }
  svg.value.setAttribute('viewBox', `0 0 ${W} ${H}`);
  render(performance.now() / 1000);
}

let ro, raf, last = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  if (now - last < 45) return; // ~22 images/s : fluide et léger
  last = now;
  render(now / 1000);
}
function start() {
  cancelAnimationFrame(raf);
  if (!props.halftone) return;
  draw();
  if (!reduce) raf = requestAnimationFrame(loop);
}
onMounted(() => {
  start();
  ro = new ResizeObserver(draw); ro.observe(root.value);
  window.addEventListener('resize', draw);
});
watch(() => props.halftone, () => nextTick(start));
onBeforeUnmount(() => { ro && ro.disconnect(); window.removeEventListener('resize', draw); cancelAnimationFrame(raf); });
</script>

<template>
  <div ref="root" class="poster" :style="halftone ? { marginBlock: Math.round(spread * 0.55) + 'px' } : null">
    <!-- deux étoiles halftone blanches fixées dans le poster, rognées par ses bords -->
    <div class="pstars" aria-hidden="true">
      <i class="pstar s4" :style="{ '--m': `url(${star4})` }"></i>
      <i class="pstar s5" :style="{ '--m': `url(${star5})` }"></i>
    </div>
    <svg v-if="halftone" ref="svg" class="halftone" aria-hidden="true"
         :style="{ inset: `-${spread}px`, width: `calc(100% + ${spread * 2}px)`, height: `calc(100% + ${spread * 2}px)` }">
      <path ref="path" />
    </svg>
    <slot />
  </div>
</template>
