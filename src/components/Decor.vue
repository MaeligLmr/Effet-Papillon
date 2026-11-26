<script setup>
// Décor d'affiche : grande étoile demi-teinte, rayures de craie, petites étoiles.
// Photos optionnelles : dépose des images dans src/assets/photos/ → elles apparaissent en noir & blanc
// tramé rose avec un cadre gribouillé (sur grand écran).
import star4 from '../assets/star4.svg';
import spark from '../assets/spark.svg';

const photos = Object.values(import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' })).slice(0, 3);
const slots = [
  { top: '14%', left: '63%', '--w': '24vmin', '--r': '5deg' },
  { top: '56%', left: '3%', '--w': '20vmin', '--r': '-6deg' },
  { top: '7%', left: '3%', '--w': '16vmin', '--r': '-3deg' },
];
// [icône, top, left, taille, couleur, rotation, animé]
const stars = [[star4, '8%', '82%', 40, 'pink', 12, 1], [spark, '72%', '88%', 26, 'white', 20, 0], [star4, '47%', '4%', 22, 'pink', 0, 1]];
</script>

<template>
  <div class="decor" aria-hidden="true">
    <div class="bigstar"></div>
    <div class="scratch"></div>
    <div class="scratch b"></div>
    <i v-for="(d, k) in stars" :key="k" :class="{ 'an-twirl': d[6] }"
       :style="{ top: d[1], left: d[2], width: d[3] + 'px', '--r': d[5] + 'deg', '--c': 'var(--' + d[4] + ')', maskImage: `url(${d[0]})`, WebkitMaskImage: `url(${d[0]})` }"></i>
    <div v-for="(p, k) in photos" :key="p" class="photo wide" :style="slots[k]"><img :src="p" alt="" /><span class="fr"></span></div>
  </div>
</template>
