import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import VoteView from './views/VoteView.vue';
import ScreenView from './views/ScreenView.vue';
import AdminView from './views/AdminView.vue';
import './style.css';

// Polices fournies (src/assets/fonts/) : le nom du fichier = le nom de la famille.
// Ex. BoldonseTexture.ttf → font-family 'BoldonseTexture' (utilisée pour les grandes questions)
const fontFiles = import.meta.glob('./assets/fonts/*.{woff2,woff,ttf,otf}', { eager: true, query: '?url', import: 'default' });
const faces = Object.entries(fontFiles).map(([p, url]) => {
  const name = p.split('/').pop().replace(/.[^.]+$/, '');
  return `@font-face{font-family:'${name}';src:url(${url});font-display:swap}`;
}).join('');
if (faces) document.head.insertAdjacentHTML('beforeend', `<style>${faces}</style>`);

// Hash routing : fonctionne tel quel sur GitHub Pages (pas de réécriture d'URL côté serveur)
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'vote', component: VoteView },
    { path: '/screen', name: 'screen', component: ScreenView },
    { path: '/admin', name: 'admin', component: AdminView },
    { path: '/:rest(.*)', redirect: '/' },
  ],
});

createApp(App).use(router).mount('#app');
