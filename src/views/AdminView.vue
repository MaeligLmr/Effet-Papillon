<script setup>
import { ref, computed, onMounted } from 'vue';
import { useGame, story, tone, DEMO } from '../lib/game.js';
import { adminKey, checkKey, enter, start, finish, next, choose, reset } from '../lib/admin.js';
import { confirmDialog, promptDialog } from '../lib/dialog.js';

const { s, node } = useGame({ tally: true });
const unlocked = ref(false);
const gotoId = ref(story.start);
// menu de secours groupé (scènes / votes / fins), libellés complets (jamais tronqués)
const gotoGroups = [
  { label: 'Scènes', type: 'scene' }, { label: 'Votes', type: 'vote' }, { label: 'Fins', type: 'end' },
].map((g) => ({
  label: g.label,
  items: Object.entries(story.nodes).filter(([, n]) => n.type === g.type)
    .map(([id, n]) => ({ id, label: n.type === 'vote' ? `${n.title} — ${n.question}` : n.title })),
}));

async function unlock() {
  if (DEMO !== null) { unlocked.value = true; return; } // mode design : pas de clé
  let k = null;
  try { k = localStorage.getItem('akey'); } catch {}
  if (!(k && (await checkKey(k)))) {
    k = await promptDialog('Entre la clé admin (affichée à la fin de l’exécution de setup.sql).', {
      validate: async (v) => ((await checkKey(v)) ? '' : 'Clé invalide'),
    });
  }
  if (!k) return;
  try { localStorage.setItem('akey', k); } catch {}
  adminKey.value = k;
  unlocked.value = true;
}
onMounted(unlock);

const PHASE = { scene: 'Scène en cours', ready: 'Vote prêt', voting: 'VOTE EN COURS', result: 'Résultat', end: 'Fin' };
const rows = computed(() => {
  if (!s.value || !node.value.options) return [];
  const max = Math.max(1, s.value.total);
  return node.value.options.map((o, i) => ({
    i, label: o.label, count: s.value.counts[i], pct: (s.value.counts[i] / max) * 100, tone: tone(o.label, i),
    win: s.value.phase === 'result' && i === s.value.winner,
  }));
});
const showResults = computed(() => node.value && node.value.type === 'vote' && s.value && ['voting', 'result'].includes(s.value.phase));
const nextLabel = computed(() => (s.value.phase === 'result' ? story.nodes[node.value.options[s.value.winner].next].title : ''));
const history = computed(() => (s.value ? s.value.history.map((h) => ({ ...h, n: story.nodes[h.nodeId] })) : []));
const branchTag = computed(() => (node.value.branch === 'tess' ? 'pink' : node.value.branch === 'emie' ? 'blue' : ''));

async function doReset() {
  if (await confirmDialog('Remettre la pièce à zéro ? Le parcours et les votes seront effacés.', { title: 'Tout remettre à zéro' })) reset();
}
</script>

<template>
  <div class="page admin">
    <header><span class="logo">Régie</span><span v-if="s" class="tag">{{ PHASE[s.phase] }}</span></header>

    <section v-if="!unlocked" class="card">
      <h2>Régie verrouillée</h2>
      <p>Il faut la clé admin pour piloter la pièce.</p>
      <p style="margin-top: 1rem"><button class="btn" @click="unlock">Entrer la clé</button></p>
    </section>

    <template v-else-if="s && node">
      <section class="card">
        <span class="tag" :class="branchTag">{{ node.title }}{{ node.time ? ' · ' + node.time : '' }}</span>
        <h2>{{ node.type === 'vote' ? node.question : node.type === 'end' ? node.title : 'À jouer' }}</h2>
        <p v-if="node.type !== 'vote'">{{ node.text }}</p>
      </section>

      <section class="actions">
        <button v-if="s.phase === 'scene'" class="btn" @click="next">Scène jouée → suite</button>
        <button v-else-if="s.phase === 'ready'" class="btn pink" @click="start">▶ Lancer le vote ({{ s.duration }}s)</button>
        <button v-else-if="s.phase === 'voting'" class="btn blue" @click="finish">Clore maintenant</button>
        <button v-else-if="s.phase === 'result'" class="btn" @click="next">Continuer → {{ nextLabel }}</button>
        <button v-else-if="s.phase === 'end'" class="btn pink" @click="doReset">Recommencer une représentation</button>
      </section>

      <section v-if="showResults" class="card pink">
        <h2 class="display total">{{ s.total }} vote{{ s.total > 1 ? 's' : '' }}</h2>
        <div v-for="r in rows" :key="r.i" class="row" :class="{ win: r.win }" :data-tone="r.tone">
          <b>{{ r.label }}{{ r.win ? ' ✶' : '' }}</b>
          <div class="track"><div class="fill" :style="{ width: r.pct + '%' }"></div></div>
          <span>{{ r.count }}</span>
        </div>
        <div v-if="s.phase === 'result'" class="pick">
          <span class="small">Forcer le choix :</span>
          <button v-for="r in rows" :key="r.i" class="btn ghost" @click="choose(r.i)">{{ r.label }}</button>
        </div>
      </section>

      <section class="card">
        <details>
          <summary>Parcours ({{ history.length }} votes)</summary>
          <div class="log">
            <template v-if="history.length">
              <div v-for="(h, k) in history" :key="k">{{ h.n.title }} — {{ h.n.question }} → <b>{{ h.n.options[h.winner].label }}</b> ({{ h.counts.join(' / ') }})</div>
            </template>
            <template v-else>—</template>
          </div>
        </details>
      </section>

      <section class="card">
        <details>
          <summary>Secours</summary>
          <p class="small" style="margin: .5rem 0">Sauter à une étape (en cas d’erreur) :</p>
          <select v-model="gotoId">
            <optgroup v-for="g in gotoGroups" :key="g.label" :label="g.label">
              <option v-for="o in g.items" :key="o.id" :value="o.id">{{ o.label }}</option>
            </optgroup>
          </select>
          <button class="btn ghost small-btn" @click="enter(gotoId)">Aller</button>
          <p style="margin-top: .8rem"><button class="btn pink small-btn" @click="doReset">Tout remettre à zéro</button></p>
        </details>
      </section>
    </template>
    <p v-else class="muted">Connexion à la pièce…</p>
  </div>
</template>

<style scoped>
.admin { padding: 16px; max-width: 760px; width: 100%; margin: 0 auto; gap: 22px; }
header { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.logo { font-family: var(--title); font-size: 1.4rem; text-transform: uppercase; }
.card h2 { font-size: 1.45rem; margin: .5rem 0 .7rem; }
.card p { line-height: 1.45; }
.actions { display: grid; gap: 12px; }
.actions .btn { font-size: 1.35rem; padding: 1.1rem; }
.total { font-size: 1.5rem !important; }
.row { display: grid; grid-template-columns: 7rem 1fr 3rem; gap: 10px; align-items: center; margin: .35rem 0; }
.track { height: 26px; border: 3px solid var(--ink); background: #fff; }
.fill { height: 100%; background: var(--tone, var(--mauve)); transition: width .3s; }
.row b { font-family: var(--title); font-size: 1rem; text-transform: uppercase; }
.row.win b { color: var(--plum); }
.pick { display: flex; gap: 10px; flex-wrap: wrap; margin-top: .6rem; align-items: center; }
.pick .btn, .small-btn { font-size: 1rem; padding: .45rem .8rem; }
.log { font-size: .85rem; line-height: 1.7; }
details summary { cursor: pointer; font-family: var(--title); font-size: 1.2rem; text-transform: uppercase; }
select { font: inherit; padding: .5rem; border: 3px solid var(--ink); width: 100%; margin-bottom: 12px; background: #fff; color: var(--ink); text-overflow: ellipsis; }
.small { font-size: .8rem; opacity: .8; }
</style>
