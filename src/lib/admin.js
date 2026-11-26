// Actions de la régie : appellent les fonctions SQL protégées par la clé admin (voir supabase/setup.sql)
import { ref } from 'vue';
import { db, game, story, DEMO } from './game.js';

export const adminKey = ref('');

async function call(fn, args = {}) {
  if (DEMO !== null) return true;
  const { error } = await db.rpc(fn, { k: adminKey.value, ...args });
  if (error) console.error(fn, error.message);
  return !error;
}

export async function checkKey(k) {
  if (DEMO !== null) return true;
  const { data } = await db.rpc('admin_ok', { k });
  return data === true;
}

export function enter(id, reset = false) {
  const n = story.nodes[id];
  return call('admin_enter', { node: id, ph: n.type === 'vote' ? 'ready' : n.type, n_opts: n.options ? n.options.length : 0, do_reset: reset });
}
export const start = () => call('admin_start');
export const finish = () => call('admin_close');
export const choose = (i) => call('admin_choose', { opt: i });
export const reset = () => enter(story.start, true);

export async function next() {
  const s = game.state, n = story.nodes[s.nodeId];
  if (n.type === 'scene') await enter(n.next);
  else if (n.type === 'vote' && s.phase === 'result') await enter(n.options[s.winner].next);
}
