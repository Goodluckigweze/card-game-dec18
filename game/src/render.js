// DEADHAND rendering: cover with counted density, the table, win and loss screens.
import { COUNTS, POOL, BOSSES, TITLE_LINE } from './cards.js';
import { rivalIntent } from './state.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function cardFace(card, { small = false, playable = false, index = -1, dealt = false } = {}) {
  const h = card.suit.hue;
  return `<button class="card ${card.foil} ${small ? 'small' : ''} ${playable ? 'playable' : ''} ${dealt ? 'dealt' : ''}"
    style="--h:${h}" ${index >= 0 ? `data-play="${index}"` : 'disabled'} title="${esc(card.name)} — ${esc(card.text)}">
    <span class="corner tl"><b>${card.rank}</b><i>${card.suit.glyph}</i></span>
    <span class="cost" title="energy cost">${card.cost}</span>
    <span class="art">${card.suit.glyph}<em>${card.effect.icon}</em></span>
    <span class="cname">${card.rank} of ${card.suit.name}</span>
    <span class="fx">${card.effect.name} · ${card.amount}</span>
    <span class="ctext">${esc(card.text)}</span>
    <span class="corner br"><b>${card.rank}</b><i>${card.suit.glyph}</i></span>
    ${dealt ? '<span class="dealt-tag">DEALT TO RIVAL</span>' : ''}
  </button>`;
}
const hpBar = (who, label) => `<div class="hpwrap"><span>${label} <b>${Math.max(0, who.hp)}/${who.maxHp}</b> ❤${who.guard ? ` · 🛡${who.guard}` : ''}${who.venom ? ` · ☣${who.venom}` : ''}</span>
  <div class="hpbar"><i style="width:${Math.max(0, Math.min(100, who.hp / who.maxHp * 100))}%"></i></div></div>`;

export function renderTitle(campaign) {
  const fan = [POOL[1247], POOL[517], POOL[901], POOL[233], POOL[1100]];
  return `<section class="cover">
    <div class="cover-left">
      <p class="kicker">A CARD GAME ABOUT DEBT</p>
      <h1>DEAD<span>HAND</span></h1>
      <p class="dilemma">Every card you play is <b>dealt to your rival</b> —<br>your strongest card becomes their weapon.</p>
      <div class="counts">
        <div><b>${COUNTS.cards.toLocaleString('en-GB')}</b><span>generated cards</span></div>
        <div><b>${COUNTS.suits}</b><span>suits of debt</span></div>
        <div><b>${COUNTS.bosses}</b><span>rival bosses</span></div>
        <div><b>${COUNTS.omens}</b><span>omens</span></div>
        <div><b>${COUNTS.effects}</b><span>card effects</span></div>
      </div>
      <p class="how">Play a card to strike, guard, drain or hex — then watch it slide into the boss's hand, to be played back at two-thirds strength.
      Burn a card instead and it can never be used against you, but you may burn only <b>twice</b> a battle.
      Beat all ${COUNTS.bosses} bosses. Keys 1–5 play · B burns · E ends turn.</p>
      <button class="big-btn" data-action="start">▶ Sit down &amp; be dealt in</button>
      <p class="boss-strip">${BOSSES.slice(0, 8).map((b) => `<span style="--h:${b.suit.hue}">${b.suit.glyph} ${esc(b.name)}</span>`).join('')} <span>… +16 more</span></p>
    </div>
    <div class="fan">${fan.map((c, i) => `<div class="fan-card" style="--r:${(i - 2) * 11}deg;--x:${(i - 2) * 74}px">${cardFace(c)}</div>`).join('')}
      <p class="fan-note">↑ play the Ace… and the boss plays it back</p></div>
  </section>`;
}

export function renderBattle(campaign) {
  const b = campaign.battle, intent = rivalIntent(b);
  return `<section class="table">
    <header class="rival-row">
      <div class="portrait" style="--h:${b.boss.suit.hue}"><span>${b.boss.suit.glyph}</span></div>
      <div class="rival-info">
        <h2>${esc(b.boss.name)} <small>boss ${campaign.bossIndex + 1}/${COUNTS.bosses} · suit of ${b.boss.suit.name}</small></h2>
        ${hpBar(b.rival, 'Rival life')}
        <p class="taunt">“${esc(b.boss.taunt)}”</p>
      </div>
      <div class="intent"><h3>⚠ RIVAL WILL PLAY</h3><div class="intent-cards">${intent.map((c) => cardFace(c, { small: true, dealt: b.dealtToRival.includes(c) })).join('') || '<p>—</p>'}</div></div>
      <div class="rival-hand"><h3>Rival hand (${b.rivalHand.length})</h3><div class="backs">${b.rivalHand.map(() => '<i class="back"></i>').join('')}</div>
        <p>deck ${b.rivalDeck.length} · your deck ${b.deck.length}</p></div>
    </header>
    <div class="felt">
      <div class="omen">🌙 OMEN — <b>${esc(b.omen.name)}</b>: ${esc(b.omen.text)}</div>
      <div class="dealt-tray"><h3>♻ DEALT TO RIVAL — cards you played, now theirs (${b.dealtToRival.length})</h3>
        <div class="tray-cards">${b.dealtToRival.slice(-4).map((c) => cardFace(c, { small: true, dealt: true })).join('') || '<p class="empty">Nothing yet. Play a card and it lands here.</p>'}</div></div>
      <ol class="log">${b.log.slice(0, 4).map((l) => `<li>${esc(l)}</li>`).join('')}</ol>
    </div>
    <footer class="player-row">
      <div class="player-info">
        ${hpBar(b.player, 'Your life')}
        <p class="pips">Energy <b>${'◆'.repeat(b.energy)}${'◇'.repeat(Math.max(0, 3 - b.energy))}</b> · Turn ${b.turn} · Score ${campaign.score}</p>
        <button class="burn-btn" data-action="burn-mode">🔥 Burn mode (${b.burnsLeft} left)</button>
        <button class="end-btn" data-action="end">End turn ⏎</button>
      </div>
      <div class="hand">${b.hand.map((c, i) => cardFace(c, { playable: c.cost <= b.energy || b.firstCardFree, index: i })).join('')}</div>
    </footer>
  </section>`;
}

export function renderEnd(campaign) {
  const b = campaign.battle, won = campaign.screen === 'win';
  const champion = b && b.over === 'champion';
  return `<section class="end ${won ? 'win' : 'lose'}">
    <p class="kicker">${won ? 'THE DEBT IS PAID' : 'THE HOUSE COLLECTS'}</p>
    <h1>${champion ? '🏆 CHAMPION OF THE DEADHAND' : won ? '🏆 YOU WIN' : '☠ YOU LOSE'}</h1>
    <p class="dilemma">${won ? `${esc(b.boss.name)} folds. Your own cards could not save them.` :
      `${esc(b.boss.name)} plays your best card back at you — and it is enough.`}</p>
    <div class="counts">
      <div><b>${campaign.score}</b><span>score</span></div>
      <div><b>${campaign.wins}/${COUNTS.bosses}</b><span>bosses beaten</span></div>
      <div><b>${campaign.played}</b><span>cards dealt to rivals</span></div>
      <div><b>${campaign.burned}</b><span>cards burned</span></div>
    </div>
    <p class="how">${esc(TITLE_LINE)}</p>
    ${won && !champion ? '<button class="big-btn" data-action="next">▶ Next boss</button>' : ''}
    <button class="big-btn alt" data-action="restart">↻ Play again</button>
  </section>`;
}
export function render(campaign) {
  if (campaign.screen === 'title') return renderTitle(campaign);
  if (campaign.screen === 'win' || campaign.screen === 'lose') return renderBattle(campaign) + renderEnd(campaign);
  return renderBattle(campaign);
}
