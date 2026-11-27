// État temps réel de la pièce (Supabase Postgres + Realtime) partagé par toutes les vues.
// Tables : state (1 ligne), tally (compteurs par sondage), votes — voir supabase/setup.sql
import { reactive, ref, computed, onMounted, onUnmounted } from 'vue';
import { createClient } from '@supabase/supabase-js';
import story from '../story.json';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!url && !!key && !url.includes('REMPLACER') && !key.includes('REMPLACER');
if (!configured) console.error('Supabase non configuré : renseigne VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans .env');

export const db = createClient(url || 'http://localhost', key || 'missing', { realtime: { params: { eventsPerSecond: 20 } } });
export { story };
export const DEMO = new URLSearchParams(location.search).get('demo'); // ?demo=voting|result|scene|ready|end
export const game = reactive({ state: null, offset: 0 });

export const now = () => Date.now() + game.offset;

// couleur par personnage / option
export function tone(label, i) {
  return { Tess: 'mauve', Emie: 'orange', Charlie: 'olive' }[label] || ['yellow', 'white'][i % 2];
}

async function syncClock() {
  try {
    const t0 = Date.now();
    const { data } = await db.rpc('server_ms');
    if (data == null) throw new Error('no clock');
    game.offset = Number(data) - (t0 + Date.now()) / 2;
  } catch { game.offset = 0; }
}

function demoConnect() {
  const q = new URLSearchParams(location.search);
  const nodeId = q.get('node') || (DEMO === 'scene' ? 'scene1' : DEMO === 'end' ? 'fin_c1' : 'vote1');
  const total = +q.get('n') || 37, n = story.nodes[nodeId];
  const counts = n.options ? n.options.map((_, i) => Math.round(total * (i ? 0.38 : 0.62))) : [];
  const t0 = Date.now();
  const tick = () => {
    game.state = { nodeId, phase: DEMO, round: 1, winner: 0, duration: 20, history: [], counts,
      total: counts.reduce((a, b) => a + b, 0), endsAt: Date.now() + (13000 - ((Date.now() - t0) % 13000)) };
  };
  tick();
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
}

// Ouvre la connexion. opts.tally : écouter aussi les compteurs (écran + régie uniquement).
// Retourne une fonction d'arrêt.
export function connect(opts = {}) {
  if (DEMO !== null) return demoConnect();
  let raw = null, counts = [], closeTimer = null, armedFor = null, poll = null, ch = null;

  const emit = () => {
    if (!raw) return;
    const n = story.nodes[raw.node_id];
    const c = n.options ? n.options.map((_, i) => counts[i] || 0) : [];
    const state = {
      nodeId: raw.node_id, phase: raw.phase, round: raw.round, winner: raw.winner,
      endsAt: raw.ends_at ? Date.parse(raw.ends_at) : null,
      duration: raw.duration, history: raw.history || [],
      counts: c, total: c.reduce((a, b) => a + b, 0),
    };
    game.state = state;
    // Clôture auto : tout le monde "pousse" à 0 s ; le serveur n'agit qu'une fois, quand le temps est vraiment écoulé
    if (raw.phase === 'voting') {
      if (armedFor !== raw.ends_at) { // une seule fois par sondage (pas repoussé à chaque vote reçu)
        armedFor = raw.ends_at;
        clearTimeout(closeTimer);
        closeTimer = setTimeout(closeVote, Math.max(0, state.endsAt - now()) + 250 + Math.random() * 900);
      }
    } else { clearTimeout(closeTimer); armedFor = null; }
  };
  // ⚠ supabase-js n'envoie la requête que si on l'attend (await) : un simple db.rpc(...) ne fait rien
  const closeVote = async () => {
    await db.rpc('finish_vote');
    closeTimer = setTimeout(() => { if (raw && raw.phase === 'voting') closeVote(); }, 1500); // réessaie tant que ce n'est pas clos
  };
  async function loadTally() {
    if (!opts.tally || !raw) return;
    const { data } = await db.from('tally').select('counts').eq('round', raw.round).maybeSingle();
    counts = data ? data.counts : [];
    emit();
  }
  async function loadState() {
    const { data } = await db.from('state').select('*').eq('id', 1).single();
    if (!data) return;
    const changed = !raw || data.round !== raw.round;
    raw = data;
    if (changed) { counts = []; await loadTally(); } else emit();
  }

  syncClock().then(loadState);
  ch = db.channel('piece-' + Math.random().toString(36).slice(2))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'state' }, (p) => {
      const changed = !raw || p.new.round !== raw.round;
      raw = p.new;
      if (changed) { counts = []; loadTally(); } else emit();
    });
  if (opts.tally) {
    ch.on('postgres_changes', { event: '*', schema: 'public', table: 'tally' }, (p) => {
      if (raw && p.new.round === raw.round) { counts = p.new.counts; emit(); }
    });
  }
  ch.subscribe((status) => { if (status === 'SUBSCRIBED') loadState(); });
  poll = setInterval(loadState, 4000); // filet de sécurité si un message temps réel est perdu

  return () => { clearTimeout(closeTimer); clearInterval(poll); db.removeChannel(ch); };
}

// Composable : connecte la vue à la pièce le temps de son affichage
export function useGame(opts = {}) {
  let stop = () => {};
  onMounted(() => { stop = connect(opts); });
  onUnmounted(() => stop());
  const s = computed(() => game.state);
  const node = computed(() => (game.state ? story.nodes[game.state.nodeId] : null));
  return { s, node };
}

// Compte à rebours synchronisé sur l'horloge serveur
export function useCountdown() {
  const remaining = ref(0);
  let raf;
  const loop = () => {
    const s = game.state;
    remaining.value = s && s.phase === 'voting' && s.endsAt ? Math.max(0, (s.endsAt - now()) / 1000) : 0;
    raf = requestAnimationFrame(loop);
  };
  onMounted(loop);
  onUnmounted(() => cancelAnimationFrame(raf));
  const pct = computed(() => (game.state ? (remaining.value / game.state.duration) * 100 : 0));
  const secs = computed(() => Math.ceil(remaining.value));
  return { pct, secs };
}
