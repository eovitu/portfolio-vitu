/**
 * Som ambiente gerado no navegador: um drone grave com filtro que respira.
 * Não baixa nenhum arquivo e só toca depois de um clique (regra dos navegadores).
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function build() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 6;
  filter.connect(master);
  master.connect(ctx.destination);

  [55, 82.4, 110.2, 164.8].forEach((f, i) => {
    const o = ctx!.createOscillator();
    o.type = i % 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 6;
    const g = ctx!.createGain();
    g.gain.value = 0.12 / (i + 1);
    o.connect(g).connect(filter);
    o.start();
  });

  // o filtro abre e fecha devagar
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const depth = ctx.createGain();
  depth.gain.value = 260;
  lfo.connect(depth).connect(filter.frequency);
  lfo.start();
}

export function setAmbient(on: boolean) {
  if (!ctx) build();
  void ctx!.resume();
  const t = ctx!.currentTime;
  master!.gain.cancelScheduledValues(t);
  master!.gain.linearRampToValueAtTime(on ? 0.5 : 0, t + 1.2);
}

/** Um "plim" curto para quando ganha XP. */
export function chime() {
  if (!ctx || ctx.state !== 'running' || !master || master.gain.value < 0.01) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(880, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
  g.gain.setValueAtTime(0.08, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.5);
}
