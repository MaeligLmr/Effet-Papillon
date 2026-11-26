<script setup>
import { computed } from 'vue';
import qrcode from 'qrcode-generator';
import { useGame, useCountdown, tone } from '../lib/game.js';

const { s, node } = useGame({ tally: true });
const { pct, secs } = useCountdown();

// l'adresse que les spectateurs scannent : la page de vote (route "/")
const voteUrl = location.origin + location.pathname;
const qrSvg = (() => {
  try { const q = qrcode(0, 'M'); q.addData(voteUrl); q.make(); return q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); } catch { return ''; }
})();

const rows = computed(() => {
  if (!s.value || !node.value.options) return [];
  const max = Math.max(1, s.value.total);
  return node.value.options.map((o, i) => ({
    label: o.label, count: s.value.counts[i], pct: Math.round((s.value.counts[i] / max) * 100), tone: tone(o.label, i),
    state: s.value.phase === 'result' ? (i === s.value.winner ? 'win' : 'lose') : '',
  }));
});
const plural = (n) => `${n} vote${n > 1 ? 's' : ''}`;
</script>

<template>
  <div class="page screen">
        <main v-if="s && node">
      <template v-if="s.phase === 'voting'">
        <span class="tag">{{ node.title }} · votez sur votre téléphone</span>
        <div :key="s.round" class="poster pop"><h2 class="q">{{ node.question }}</h2></div>
        <div class="timer-wrap">
          <div class="timer"><i :style="{ width: pct + '%' }"></i></div>
          <div class="num">{{ secs }}</div>
        </div>
      </template>
      <template v-else-if="s.phase === 'result'">
        <span class="tag">Résultat</span>
        <div :key="s.round" class="poster pop"><h2 class="big">Melia choisit <span class="stamp">{{ node.options[s.winner].label }}</span></h2></div>
      </template>
      <template v-else-if="s.phase === 'end'">
        <span class="tag">Fin</span>
        <div class="card pop"><h2>{{ node.title }}</h2><p>{{ node.text }}</p></div>
        <p class="note thanks">merci d’avoir été sa voix.</p>
      </template>
      <div v-else class="join">
        <div class="qr" v-html="qrSvg"></div>
        <div>
          <h2 class="big">{{ s.phase === 'ready' ? 'Le vote arrive' : 'Scannez, votez' }}</h2>
          <p class="note sub">vous êtes la voix intérieure de Melia. elle vous obéira.</p>
          <p class="url">{{ voteUrl }}</p>
        </div>
      </div>

      <div v-if="rows.length && (s.phase === 'voting' || s.phase === 'result')" class="bars">
        <div v-for="r in rows" :key="r.label" class="row" :class="r.state" :data-tone="r.tone">
          <div class="lab">{{ r.label }}</div>
          <div class="track"><div class="fill" :style="{ width: r.pct + '%' }"></div></div>
          <div class="cnt">{{ r.count }}</div>
        </div>
        <div class="sub">{{ plural(s.total) }}</div>
      </div>
    </main>
    <footer><span></span><span>{{ voteUrl }}</span></footer>
  </div>
</template>

<style scoped>
.screen { padding: 3vh 4vw; gap: 2.5vh; }
.logo { font-family: var(--display); font-size: 2.2vw; text-transform: uppercase; }
main { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 3vh; min-height: 0; }
.poster { padding: 2.4vh 2.4vw; }
.q { font-size: 5.4vw; }
.big { font-size: 8vw; }
.timer-wrap { display: flex; align-items: center; gap: 2vw; }
.timer-wrap .timer { flex: 1; height: 3.2vh; }
.num { font-size: 5.5vw; }
.bars { display: grid; gap: 2vh; }
.row { display: grid; grid-template-columns: 17vw 1fr 8vw; align-items: center; gap: 1.5vw; }
.lab { font-family: var(--display); font-size: 3.6vw; text-transform: uppercase; }
.track { height: 9vh; border: 4px solid var(--paper); background: rgba(0, 0, 0, .5); }
.fill { height: 100%; background: var(--tone, var(--pink)); transition: width .35s ease-out; }
.cnt { font-family: var(--display); font-size: 3.6vw; text-align: right; }
.row.win .lab, .row.win .cnt { color: var(--pink); }
.row.lose { opacity: .4; }
.sub { font-size: 2.6vw; max-width: 70vw; margin-top: 1.5vh; }
.bars .sub { font-size: 1.6vw; rotate: 0deg; font-family: var(--mono); color: var(--paper); }
.join { display: flex; align-items: center; gap: 4vw; }
.join .big { font-size: 6.2vw; }
.qr { background: #fff; padding: 2vh; border: 4px solid var(--ink); box-shadow: 10px 10px 0 var(--hot); line-height: 0; width: min(54vh, 36vw); height: min(54vh, 36vw); flex: none; }
.qr :deep(svg) { width: 100%; height: 100%; }
.url { font-size: 1.5vw; word-break: break-all; margin-top: 1.5vh; }
footer { display: flex; justify-content: space-between; font-size: 1.3vw; opacity: .8; }
.card h2 { font-size: 4.4vw; }
.card p { font-size: 1.8vw; margin-top: 1.4vh; }
.thanks { font-size: 3.4vw; }
</style>
