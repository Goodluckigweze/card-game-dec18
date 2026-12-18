// DEADHAND battle rules. The dilemma: a card you play is dealt, face-up, into your
// rival's hand, and the rival plays it back at you next turn. Burning a card destroys
// it instead — but you may only burn twice per battle.
import { POOL, BOSSES, OMENS } from './cards.js';

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function newCampaign(seed = 1) {
  return { seed, bossIndex: 0, score: 0, wins: 0, played: 0, burned: 0, screen: 'title', battle: null };
}

export function startBattle(campaign) {
  const rng = seededRng(campaign.seed * 7919 + campaign.bossIndex * 104729 + 13);
  const boss = BOSSES[Math.min(campaign.bossIndex, BOSSES.length - 1)];
  const omen = OMENS[Math.floor(rng() * OMENS.length)];
  // A fair deck: sampled across suits/effects so every hand holds a real choice.
  const deck = shuffle(POOL.filter((c) => c.rankValue >= 4), rng).slice(0, 30);
  const rivalDeck = shuffle(POOL.filter((c) => c.suit.id === boss.suit.id || c.rankValue >= 9), rng).slice(0, 24);
  const b = {
    boss, omen, turn: 1, energy: 3, firstCardFree: omen.rule === 'firstFree',
    player: { hp: 38, maxHp: 38, guard: 0, venom: 0 },
    rival: { hp: boss.hp, maxHp: boss.hp, guard: 0, venom: 0, weaken: 0 },
    hand: [], deck, rivalHand: rivalDeck.slice(0, 3), rivalDeck: rivalDeck.slice(3),
    dealtToRival: [], burnsLeft: 2, log: [`${boss.name} sits down. “${boss.taunt}”`, `Omen: ${omen.name} — ${omen.text}.`],
    over: null,
  };
  drawCards(b, 5);
  campaign.battle = b; campaign.screen = 'play';
  return b;
}
export function drawCards(b, n) {
  for (let i = 0; i < n && b.deck.length; i++) b.hand.push(b.deck.pop());
}
function hurt(target, amount, pierce = false) {
  let left = amount;
  if (!pierce && target.guard > 0) { const absorbed = Math.min(target.guard, left); target.guard -= absorbed; left -= absorbed; }
  target.hp -= left; return left;
}
function applyEffect(b, card, byPlayer) {
  const me = byPlayer ? b.player : b.rival, foe = byPlayer ? b.rival : b.player;
  const p = card.power + (byPlayer && b.omen.rule === 'strikePlus' && card.effect.id === 'strike' ? 2 : 0)
    + (byPlayer && b.omen.rule === 'guardPlus' && card.effect.id === 'guard' ? 3 : 0)
    - (!byPlayer ? b.rival.weaken : 0);
  // A card dealt to the rival returns at two-thirds strength: still your weapon, dulled.
  const power = Math.max(1, byPlayer ? p : Math.ceil(p * 2 / 3));
  switch (card.effect.id) {
    case 'strike': return `${hurt(foe, power)} damage`;
    case 'shatter': return `${hurt(foe, power, true)} piercing damage`;
    case 'guard': me.guard += power; return `+${power} guard`;
    case 'drain': { const d = hurt(foe, Math.ceil(power / 2)); me.hp = Math.min(me.maxHp, me.hp + d); return `stole ${d} life`; }
    case 'venom': foe.venom += Math.ceil(power / 3); return `poison ${Math.ceil(power / 3)}/turn`;
    case 'insight': if (byPlayer) drawCards(b, 2); hurt(foe, 2); return 'drew 2, dealt 2';
    case 'mend': me.hp = Math.min(me.maxHp, me.hp + power); return `healed ${power}`;
    case 'hex': if (byPlayer) b.rival.weaken += 2; hurt(foe, 2); return 'weakened rival, dealt 2';
    default: return '';
  }
}
function checkOver(campaign) {
  const b = campaign.battle;
  if (b.rival.hp <= 0) { b.over = 'win'; campaign.wins++; campaign.score += 100 + b.player.hp * 5 + b.turn * 2; campaign.screen = 'win'; }
  else if (b.player.hp <= 0) { b.over = 'lose'; campaign.screen = 'lose'; }
  return b.over;
}
/** Play hand[i]: resolve it for you, then deal that very card into the rival's hand. */
export function playCard(campaign, i) {
  const b = campaign.battle, card = b.hand[i];
  if (!card || b.over) return null;
  const cost = b.firstCardFree ? 0 : card.cost;
  if (cost > b.energy) { b.log.unshift(`Not enough energy for ${card.name} (cost ${card.cost}).`); return null; }
  b.energy -= cost; b.firstCardFree = false;
  b.hand.splice(i, 1);
  const result = applyEffect(b, card, true);
  campaign.played++;
  b.dealtToRival.push(card); b.rivalHand.push(card); // <-- the dead hand: your card, their weapon
  b.log.unshift(`You played ${card.name}: ${result}. It is dealt to ${b.boss.name.split(' ')[0]}.`);
  checkOver(campaign);
  return card;
}
/** Burn hand[i]: destroyed forever, never dealt to the rival. Twice per battle. */
export function burnCard(campaign, i) {
  const b = campaign.battle, card = b.hand[i];
  if (!card || b.over || b.burnsLeft <= 0) return null;
  b.hand.splice(i, 1); b.burnsLeft--; campaign.burned++;
  b.player.guard += 3;
  if (b.omen.rule === 'burnHeal') b.player.hp = Math.min(b.player.maxHp, b.player.hp + 3);
  b.log.unshift(`You burned ${card.name}. Ash, not ammunition. +3 guard.`);
  return card;
}
/** Rival intent, shown face-up so you can counter it: its two strongest cards. */
export function rivalIntent(b) {
  const plays = b.boss.aggression >= 5 ? 3 : 2; // late bosses answer with three cards
  return [...b.rivalHand].sort((a, c) => c.power - a.power).slice(0, plays);
}
export function endTurn(campaign) {
  const b = campaign.battle;
  if (b.over) return;
  if (b.rival.venom) { b.rival.hp -= b.rival.venom; b.log.unshift(`Venom bites ${b.boss.name.split(' ')[0]} for ${b.rival.venom}.`); }
  if (checkOver(campaign)) return;
  const plays = rivalIntent(b);
  for (const card of plays) {
    b.rivalHand.splice(b.rivalHand.indexOf(card), 1);
    const fromYou = b.dealtToRival.includes(card);
    const result = applyEffect(b, card, false);
    b.log.unshift(`${b.boss.name.split(' ')[0]} plays ${card.name}${fromYou ? ' — YOUR card' : ''}: ${result}.`);
    if (checkOver(campaign)) return;
  }
  if (b.player.venom) b.player.hp -= b.player.venom;
  if (b.rivalDeck.length && b.rivalHand.length < 5) b.rivalHand.push(b.rivalDeck.pop());
  b.rival.weaken = Math.max(0, b.rival.weaken - 1);
  b.player.guard = Math.floor(b.player.guard / 2);
  b.turn++; b.energy = 3; b.firstCardFree = b.omen.rule === 'firstFree';
  drawCards(b, Math.max(0, 5 - b.hand.length));
  checkOver(campaign);
}
export function nextBoss(campaign) {
  campaign.bossIndex++;
  if (campaign.bossIndex >= BOSSES.length) { campaign.screen = 'win'; campaign.battle.over = 'champion'; return; }
  startBattle(campaign);
}
