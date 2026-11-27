<script setup>
// Décor : image de fond, papillons et halftone marks aléatoires.
//  - src/assets/papillons/white/ : papillons blancs (PNG/WebP/SVG) → 1 tiré au sort à chaque ouverture (black/ et planches/ : non utilisés)
//  - src/assets/halftone_marks/white/ : marques en trame (éclat, étoile, éclair…) → 1 tirée au sort, en blanc
const files = Object.values(import.meta.glob('../assets/papillons/white/*.{png,webp,svg,jpg,jpeg}', { eager: true, query: '?url', import: 'default' }));
const markFiles = Object.values(import.meta.glob('../assets/halftone_marks/white/*.{png,svg}', { eager: true, query: '?url', import: 'default' }));
const portrait = window.matchMedia('(max-aspect-ratio: 1/1)').matches; // téléphone vs grand écran
// zones libres (en % de l'écran) : on évite le centre où se trouve le contenu
const slots = portrait
  ? [{ t: 7, l: 58 }, { t: 17, l: -4 }, { t: 47, l: 82 }, { t: 72, l: -5 }, { t: 88, l: 36 }, { t: 30, l: 76 }]
  : [{ t: 3, l: 70 }, { t: 80, l: 36 }, { t: 60, l: 90 }, { t: 85, l: 6 }, { t: 10, l: 92 }, { t: 42, l: -2 }];
const rnd = (a, b) => a + Math.random() * (b - a);
const order = [...slots].sort(() => Math.random() - 0.5); // chaque élément a sa propre zone → pas de chevauchement
const nFly = 1; // 2 assets maximum par page : 1 papillon + 1 marque
const flies = files.length
  ? order.slice(0, nFly).map((s) => ({
      src: files[Math.floor(Math.random() * files.length)],
      style: {
        top: s.t + rnd(-3, 3) + '%', left: s.l + rnd(-3, 3) + '%',
        width: (portrait ? rnd(15, 28) : rnd(6, 11)) + 'vw',
        rotate: rnd(-55, 55) + 'deg', '--dur': rnd(3.5, 5.5) + 's', '--delay': -rnd(0, 4) + 's',
      },
    }))
  : [];
const marks = markFiles.length
  ? order.slice(nFly, nFly + 1).map((s) => {
      const src = markFiles[Math.floor(Math.random() * markFiles.length)];
      return { style: {
        top: s.t + rnd(-3, 3) + '%', left: s.l + rnd(-3, 3) + '%',
        width: (portrait ? rnd(12, 22) : rnd(4.5, 8)) + 'vw', rotate: rnd(-180, 180) + 'deg', '--dur': rnd(28, 46) + 's',
        WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`,
      } };
    })
  : [];
</script>

<template>
  <div class="decor" aria-hidden="true">
    <div class="bg"></div>
    <i v-for="(m, k) in marks" :key="'m' + k" class="mark" :style="m.style"></i>
    <img v-for="(f, k) in flies" :key="k" class="fly" :src="f.src" :style="f.style" alt="" />
  </div>
</template>
