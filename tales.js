/**
 * Merge Beasts 1.7 (Sam, 8 Dec 2026): the seven beasts won in Challenge Dojo 1, from medieval English
 * tales, some of them half human and half something else. Each is built for challenges, leaning hard
 * into one or two things (Sam: "stats that lean hard into one or two areas or with unusual attacks"), so
 * later Dojos can be built round what they are good at.
 *
 * They battle as one-of-a-kind giants do (giants.js addUnique; battle_engine.js runs their moves on
 * clocks of their own), with fixed stats like the titans, and are drawn in three dimensions
 * (tales_art.js). Sam: they fight everywhere except Worlds 1 to 6, so like the giants they only join the
 * Mutant Worlds and the Dojos (battle.js owned()). They never merge and never go on a meadow; they are
 * yours to battle with and to look at in the Beastopedia, in a section of their own. Each is won by one
 * of the Dojo achievements (battle.js, the Dojos tab).
 *
 * Their story notes are short summaries of the old tales, kept general on purpose.
 */
const TALES = (() => {
  // (hp and atk in points, as the titans'; spd for the card, speed in units a second.)
  const LIST = [
    {
      id: 'woodwose', name: 'The Woodwose', rarity: 'GODLY', element: 'EARTH', role: 'Tale', hp: 135, atk: 44, spd: 1.6, radius: 86, cost: 24, cooldown: 28,
      moves: [
        { key: 'light', name: 'Oak club', kind: 'melee', every: 1.7, wind: 0.45, reach: 85, k: 1.1, pierce: true },
        { key: 'heavy', name: 'Root-breaker', kind: 'slam', every: 8, wind: 1.1, reach: 160, r: 150, k: 3, pierce: true, fx: { stun: 1 } },
      ],
      lean: 'Every blow of his club goes straight through armour: shields, plates and the toughest hides take nothing off it.',
      how: 'Clear level 5 of Challenge Dojo 1.',
      lore: 'The wild man of the woods, carved on old churches and fonts and named in the tale of Sir Gawain, is covered from head to foot in long shaggy hair with moss and ivy caught in it. No armour has ever turned his oak club, and he does not care what he hits with it.',
    },
    {
      id: 'black_shuck', name: 'Black Shuck', rarity: 'GODLY', element: 'VOID', role: 'Tale', hp: 72, atk: 42, spd: 5, speed: 330, radius: 68, cost: 22, cooldown: 24,
      moves: [
        { key: 'light', name: 'Maul', kind: 'melee', every: 1.1, wind: 0.25, reach: 70, k: 0.9 },
        { key: 'third', name: 'Grave leap', kind: 'pounce', back: true, every: 4, wind: 0.7, reach: 760, r: 80, k: 1.8 },
        { key: 'heavy', name: 'Death-howl', kind: 'cone', every: 9, wind: 0.9, reach: 280, arc: 1.5, k: 1.1, fx: { slow: 3 } },
      ],
      lean: 'The fastest beast in the game. Every few seconds it springs right over the front line onto whichever enemy is furthest back.',
      how: 'Clear level 10 of Challenge Dojo 1.',
      lore: 'The huge black hound of the East Anglian coast runs the lanes on stormy nights with one great burning eye, and the old stories say it once burst into a church in a thunderstorm. Nothing on the field is faster, and it goes for the ones hiding at the back first.',
    },
    {
      id: 'zennor_mermaid', name: 'The Mermaid of Zennor', rarity: 'GODLY', element: 'WATER', role: 'Tale', hp: 88, atk: 34, spd: 1.4, radius: 72, cost: 22, cooldown: 26,
      moves: [
        { key: 'light', name: 'Sea-spray', kind: 'throw', every: 1.7, wind: 0.4, reach: 440, k: 1 },
        { key: 'heavy', name: 'The Zennor song', kind: 'ring', every: 10, wind: 2.4, reach: 330, r: 330, k: 0.5, fx: { pull: 150, taunt: 5, slow: 3 } },
      ],
      lean: 'Her song draws every enemy near her in towards her and holds them there, slowed, coming for her alone while the rest of your beasts strike.',
      how: 'Clear level 15 of Challenge Dojo 1.',
      lore: 'The mermaid carved on a bench in the little church at Zennor in Cornwall came up from the sea to listen to the singing, and in the story she sang a young man down into the waves with her. Whatever hears her song forgets where it was going.',
    },
    {
      id: 'cockatrice', name: 'The Cockatrice', rarity: 'DARK_MATTER', element: 'VOID', role: 'Tale', hp: 110, atk: 46, spd: 2.4, radius: 78, cost: 25, cooldown: 30,
      moves: [
        { key: 'light', name: 'Spur and peck', kind: 'melee', every: 1.3, wind: 0.35, reach: 75, k: 1, fx: { slow: 1 } },
        { key: 'heavy', name: 'Stone gaze', kind: 'beam', every: 9, wind: 1.3, reach: 760, w: 60, k: 1.4, fx: { stone: 3.5 } },
      ],
      lean: 'Its gaze goes down a whole line of the field and turns every enemy in it to stone for a few seconds.',
      how: 'Beat level 13 of Challenge Dojo 1 without losing a beast.',
      lore: 'The serpent-cockerel of the old bestiaries hatched from a cock\'s egg with a cockerel\'s head and a serpent\'s tail, and a look from it was said to turn the living to stone. It struts like a fighting cock, and its eyes are the colour of poison.',
    },
    {
      id: 'sagittary', name: 'The Sagittary', rarity: 'DARK_MATTER', element: 'LIGHT', role: 'Tale', hp: 58, atk: 50, spd: 2.8, radius: 76, cost: 24, cooldown: 28,
      moves: [
        { key: 'light', name: 'Long shot', kind: 'throw', every: 1.6, wind: 0.4, reach: 1500, k: 1.1 },
        { key: 'heavy', name: 'Arrow storm', kind: 'barrage', every: 8, wind: 1.1, reach: 1500, n: 6, k: 1.7 },
      ],
      lean: 'The longest range in the game, the whole field and more, but very little health: keep it well behind the others.',
      how: 'Beat level 3 of Challenge Dojo 1 with your coin pile untouched.',
      lore: 'In the medieval stories of Troy, the Sagittary was an archer half man and half horse, with eyes that burned like coals, who fought for the Trojans and terrified the Greeks. He can hit anything he can see, and he can see the whole field.',
    },
    {
      id: 'green_knight', name: 'The Green Knight', rarity: 'DARK_MATTER', element: 'EARTH', role: 'Tale', hp: 140, atk: 50, spd: 1.6, radius: 90, cost: 26, cooldown: 32, passive: 'rise',
      moves: [
        { key: 'light', name: 'Axe sweep', kind: 'sweep', every: 2, wind: 0.5, reach: 115, arc: 2.2, k: 1.15 },
        { key: 'heavy', name: 'The beheading blow', kind: 'slam', every: 9, wind: 1.3, reach: 170, r: 140, k: 3.3, fx: { stun: 1.2 } },
      ],
      lean: 'The first time he falls he picks up his own head and fights on with six tenths of his health back.',
      how: 'Clear all 20 levels of Challenge Dojo 1.',
      lore: 'He rode into King Arthur\'s hall one Christmas, green from head to foot, and offered a game: one blow of his axe for another a year later. When his head was struck off he picked it up by the hair and rode away with it, and it spoke. A single fall has never been enough to finish him.',
    },
    {
      id: 'wild_huntsman', name: 'The Wild Huntsman', rarity: 'COSMIC', element: 'WIND', role: 'Tale', hp: 150, atk: 54, spd: 2.6, radius: 92, cost: 28, cooldown: 34,
      moves: [
        { key: 'light', name: 'Hunting spear', kind: 'throw', every: 1.8, wind: 0.45, reach: 520, k: 1.1 },
        { key: 'heavy', name: 'Loose the hounds', kind: 'hunt', every: 11, wind: 1, reach: 600, n: 3, summon: 'wild_hound', life: 12, hpK: 0.16 },
        { key: 'third', name: 'Horn of the Hunt', kind: 'ring', every: 14, wind: 1.2, reach: 320, r: 320, k: 0.8, fx: { haste: 6, slow: 2 } },
      ],
      lean: 'He looses three spectral hounds that run down the fastest enemies on the field, and his horn makes the beasts round him fight faster.',
      how: 'Earn every star in Challenge Dojo 1.',
      lore: 'Old English stories tell of a hunt that rides across the sky on stormy nights, huge dark huntsmen with hounds as black as pitch, and woe to anyone out to see it. This one leads it, half man and half stag and crowned with antlers, and his hounds never lose a scent.',
    },
  ];
  // (The Wild Huntsman's hounds: never owned, only called up in battle.)
  const HOUND = {
    id: 'wild_hound', name: 'Hound of the Hunt', rarity: 'COSMIC', element: 'WIND', role: 'Hound', hp: 20, atk: 26, spd: 6, speed: 380, radius: 46, cost: 0, cooldown: 0,
    moves: [{ key: 'light', name: 'Spectral bite', kind: 'melee', every: 0.8, wind: 0.2, reach: 60, k: 1, fx: { slow: 1 } }],
  };
  const BY_ID = Object.fromEntries(LIST.map((d) => [d.id, d]));
  const ORDER = LIST.map((d) => d.id);

  if (typeof BEAST_TEMPLATES !== 'undefined') {
    for (const d of [...LIST, HOUND]) {
      // (Like a titan: one form, never merges, never on a meadow; relic and limited keep it out of the
      // Relics section and its count; tale marks it as one of these.)
      BEAST_TEMPLATES[d.id] = {
        id: d.id, name: d.name, tier: 20, rarity: d.rarity, element: d.element, baseCps: 3e22, lore: d.lore || '', how: d.how || '',
        cost: 0, evolutions: [], system: 'relic', relic: true, limited: true, tale: true, hound: d === HOUND, giant: { titan: true, unique: true }, motion: 'walk',
        svgParams: { body: 'relic', eyes: 'normal', color: '#ffffff', glow: true },
      };
    }
  }
  if (typeof GIANTS !== 'undefined' && GIANTS.addUnique) for (const d of [...LIST, HOUND]) GIANTS.addUnique({ ...d, title: d.name, notes: d.lean ? `<b>What it is built for.</b> ${d.lean}` : '' });

  // ------------------------------------------------------------------ owning them
  const has = (id) => typeof state !== 'undefined' && (state.unlockedBeasts || []).includes(id);
  /** One of them joins you (once): to battle with in the Mutant Worlds and the Dojos, and in the Beastopedia. */
  function grant(id) {
    if (typeof state === 'undefined' || !BY_ID[id]) return false;
    const T0 = state.tales || (state.tales = {});
    if (T0[id] && has(id)) return false;
    T0[id] = T0[id] || Date.now();
    if (typeof checkDiscovery === 'function') checkDiscovery(id);
    if (typeof saveGame === 'function') saveGame();
    return true;
  }
  const count = () => ({ found: ORDER.filter(has).length, total: ORDER.length });

  // ------------------------------------------------------------------ the Beastopedia
  function beastopedia(grid) {
    if (typeof document === 'undefined') return;
    const c = count();
    const head = document.createElement('div');
    head.className = 'beastopedia-section-head tales-section-head';
    head.dataset.comet = '1'; head.dataset.pediaTail = 'tales';
    head.innerHTML = `<div><span class="tales-dot"></span><span>Tales of Old England</span></div><span class="comet-count">${c.found} / ${c.total}</span>`;
    grid.appendChild(head);
    const note = document.createElement('div');
    note.className = 'comet-section-note';
    note.dataset.comet = '1'; note.dataset.pediaTail = 'tales';
    note.textContent = 'Seven beasts from medieval English tales, won in Challenge Dojo 1. Each is built for one thing above all, and they battle in the Mutant Worlds and the Dojos.';
    grid.appendChild(note);
    const sub = document.createElement('div');
    sub.dataset.comet = '1'; sub.dataset.pediaTail = 'tales';
    sub.className = 'beastopedia-grid tales-grid';
    ORDER.forEach((id, i) => {
      const d = BY_ID[id], got = has(id), r = (typeof RARITIES !== 'undefined' && RARITIES[d.rarity]) || { name: d.rarity, color: '#fff' };
      const el = document.createElement('div');
      el.className = `beastopedia-card giant-card tales-card ${got ? '' : 'locked'}`;
      el.setAttribute('data-id', id);
      const pic = typeof GIANTS !== 'undefined' ? GIANTS.svg(id) : '';
      el.innerHTML = `${got && typeof ELEMENT_ICON !== 'undefined' ? `<span class="pedia-elem">${ELEMENT_ICON[d.element] || ''}</span>` : ''}<div class="beastopedia-card-num"><span>#${String(i + 1).padStart(2, '0')}</span><span class="beastopedia-card-rarity" style="color:${r.color}; font-weight:bold; font-size:8px; text-transform:uppercase;">${typeof rarityHtml === 'function' ? rarityHtml(d.rarity) : r.name}</span></div>
        <div class="beastopedia-card-icon ${got ? '' : 'comet-shadow'}">${pic}</div>
        <div class="beastopedia-card-name" style="font-size:9px; margin-top:4px; text-align:center;">${got ? d.name : 'Unknown'}</div>${got ? '<div class="comet-card-tier tales-word">Old Tale</div>' : `<div class="limited-how">${d.how}</div>`}`;
      sub.appendChild(el);
    });
    grid.appendChild(sub);
  }

  return { LIST, BY_ID, ORDER, HOUND, has, grant, count, beastopedia };
})();
if (typeof window !== 'undefined') window.TALES = TALES;
