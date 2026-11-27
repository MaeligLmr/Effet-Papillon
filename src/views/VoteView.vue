<script setup>
import Poster from '../components/Poster.vue';
import { ref, computed } from 'vue';
import { db, useGame, useCountdown, tone } from '../lib/game.js';

const { s, node } = useGame();
const { pct, secs } = useCountdown();

const clientId = (() => {
  try {
    let id = localStorage.getItem('cid');
    if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); localStorage.setItem('cid', id); }
    return id;
  } catch { return String(Math.random()).slice(2) + Date.now(); }
})();

// mon vote pour le sondage en cours (survit à un rechargement de page)
const mine = ref((() => { try { return JSON.parse(localStorage.getItem('mine')); } catch { return null; } })());
const voted = computed(() => !!(mine.value && s.value && mine.value.round === s.value.round));
const save = () => { try { localStorage.setItem('mine', JSON.stringify(mine.value)); } catch {} };

async function vote(option) {
  const st = s.value;
  if (st.phase !== 'voting' || voted.value) return;
  mine.value = { round: st.round, option };
  if (navigator.vibrate) navigator.vibrate(40);
  const { error } = await db.from('votes').insert({ client_id: clientId, option });
  if (!error) save();
  else if (error.code === '23505') { mine.value = { round: st.round, option: -1 }; save(); } // déjà voté
  else mine.value = null; // vote clos
}
</script>

<template>
  <div class="page vote">
    <main v-if="s && node">
      <template v-if="s.phase === 'voting'">
        <span class="tag">{{ node.title }} · Tu es sa voix intérieure</span>
        <Poster :key="s.round"><h2 class="q">{{ node.question }}</h2></Poster>
        <div class="timer-wrap">
          <div class="timer"><i :style="{ width: pct + '%' }"></i></div>
          <div class="num">{{ secs }}</div>
        </div>
        <div class="opts">
          <button v-for="(o, i) in node.options" :key="i" class="btn" :data-tone="tone(o.label, i)"
                  :class="{ chosen: voted && mine.option === i, dim: voted && mine.option !== i }"
                  :disabled="voted" @click="vote(i)">{{ o.label }}</button>
        </div>
        <p class="note">{{ voted ? 'vote enregistré — Melia t’écoute…' : 'choisis vite, elle t’obéira.' }}</p>
      </template>

      <template v-else-if="s.phase === 'result'">
        <span class="tag">Résultat</span>
        <Poster :key="s.round">
          <h2 class="q">Melia choisit<br><span class="stamp">{{ node.options[s.winner].label }}</span></h2>
        </Poster>
        <p class="note">{{ voted ? (mine.option === s.winner ? 'tu as été entendu·e.' : 'cette fois, la salle a décidé autrement.') : 'regarde la scène !' }}</p>
      </template>

      <template v-else-if="s.phase === 'end'">
        <span class="tag">Fin</span>
        <h2 class="head">{{ node.title }}</h2>
        <div class="card"><p>{{ node.text }}</p></div>
        <p class="note">merci d’avoir été sa voix.</p>
      </template>

      <template v-else>
        <span class="tag">{{ s.phase === 'ready' ? 'Prépare-toi' : 'En scène' }}</span>
        <h2 class="head">{{ s.phase === 'ready' ? 'Le vote arrive' : 'Regarde la scène' }}</h2>
        <p class="note">garde cet écran ouvert : si tu rates le vote, a-t-il seulement existé ?</p>
      </template>
    </main>
    <main v-else><p class="note">connexion à la pièce…</p></main>
  </div>
</template>

<style scoped>
.vote { padding: 10px 16px 24px; }
main { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 16px; padding-block: 8px; }
.head { font-size: clamp(1.9rem, 10.5vw, 2.8rem); }
.poster .q { font-size: clamp(1.35rem, 7vw, 1.95rem); }
.poster { padding: calc(var(--band) + 0.5rem); }
.opts { display: grid; gap: 16px; padding-right: 5px; }
.opts .btn { font-size: clamp(1.4rem, 7.5vw, 2rem); padding: 1rem .8rem; width: 100%; }
.timer-wrap { display: flex; align-items: center; gap: 16px; padding-right: 6px; }
.timer-wrap .timer { flex: 1; }
.num { font-size: 1.7rem; }
.chosen { outline: 4px solid var(--yellow); outline-offset: 3px; }
.dim { opacity: .35; pointer-events: none; }
.card p { font-size: 1.05rem; line-height: 1.5; }
</style>
