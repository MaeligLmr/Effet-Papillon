import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import VoteView from './views/VoteView.vue';
import ScreenView from './views/ScreenView.vue';
import AdminView from './views/AdminView.vue';
import './style.css';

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
