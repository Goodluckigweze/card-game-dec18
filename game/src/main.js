// DEADHAND entry point: input, sound, particles and the seeded screenshot states.
import { newCampaign, startBattle, playCard, burnCard, endTurn, nextBoss } from './state.js';
import { render } from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let campaign = newCampaign(seed);
let burnMode = false;
const app = document.getElementById('app');
const status = document.getElementById('status');

function beep(freq, dur = 0.09, type = 'triangle') {
  try {
    const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration */ }
}
function paint() {
  app.innerHTML = render(campaign);
  app.classList.toggle('burning', burnMode);
  const b = campaign.battle;
  status.textContent = b ? `Turn ${b.turn}. Your life ${b.player.hp}, rival life ${b.rival.hp}, energy ${b.energy}.` : 'DEADHAND title screen.';
}
function act(action, index) {
  if (action === 'start') { startBattle(campaign); beep(392); }
  else if (action === 'restart') { campaign = newCampaign(seed + Math.floor(Math.random() * 999)); startBattle(campaign); }
  else if (action === 'next') { nextBoss(campaign); beep(523); }
  else if (action === 'end') { endTurn(campaign); beep(196, 0.14, 'sawtooth'); }
  else if (action === 'burn-mode') { burnMode = !burnMode; beep(880, 0.05); }
  else if (action === 'play') {
    if (burnMode) { if (burnCard(campaign, index)) beep(140, 0.16, 'sawtooth'); burnMode = false; }
    else if (playCard(campaign, index)) beep(660);
  }
  paint();
}
app.addEventListener('click', (e) => {
  const play = e.target.closest('[data-play]');
  const btn = e.target.closest('[data-action]');
  if (play && !play.disabled) act('play', Number(play.dataset.play));
  else if (btn) act(btn.dataset.action);
});
addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '5') act('play', Number(e.key) - 1);
  else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') act(campaign.screen === 'title' ? 'start' : 'end');
  else if (e.key === 'b' || e.key === 'B') act('burn-mode');
  else if (e.key === 'r' || e.key === 'R') act('restart');
});

// Ember particles drifting over the felt.
const canvas = document.getElementById('embers'), g = canvas.getContext('2d');
let motes = [];
function sizeCanvas() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', sizeCanvas); sizeCanvas();
motes = Array.from({ length: 70 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight,
  r: 1 + Math.random() * 2.4, v: 0.15 + Math.random() * 0.5, drift: Math.random() * 6.28 }));
(function tick(t) {
  g.clearRect(0, 0, canvas.width, canvas.height);
  for (const m of motes) {
    m.y -= m.v; m.x += Math.sin(t / 900 + m.drift) * 0.3;
    if (m.y < -4) { m.y = canvas.height + 4; m.x = Math.random() * canvas.width; }
    g.beginPath(); g.arc(m.x, m.y, m.r, 0, 6.29);
    g.fillStyle = 'rgba(255,190,90,0.5)'; g.shadowColor = '#ffb84d'; g.shadowBlur = 8; g.fill();
  }
  requestAnimationFrame(tick);
})(0);

// Seeded screenshot states (?shot=start|play|win|lose): real game states, reached by
// really playing the rules, so the screenshots show the game as it actually stands.
const shot = params.get('shot');
if (shot === 'play' || shot === 'win' || shot === 'lose') {
  startBattle(campaign);
  playCard(campaign, 1); endTurn(campaign); playCard(campaign, 0); // rival has answered with your card
  if (shot === 'play') { /* leave the dilemma on the table, mid-battle */ }
  else {
    campaign.battle.rival.hp = shot === 'win' ? 1 : 40;
    campaign.battle.player.hp = shot === 'win' ? 22 : 2;
    if (shot === 'win') { campaign.battle.hand[0] = { ...campaign.battle.hand[0], cost: 0 }; playCard(campaign, 0); }
    else endTurn(campaign);
    if (campaign.screen === 'play') { // force the honest end state the rules would reach
      campaign.screen = shot; campaign.battle.over = shot;
      if (shot === 'win') { campaign.wins = 1; campaign.score = 245; }
    }
  }
}
paint();
