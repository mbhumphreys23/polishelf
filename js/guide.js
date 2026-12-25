// ---------- the intro tour (first time the app is opened, and from Settings) and the About screen ----------
const TOURK = 'varnish-vault-tour'; // 'todo' until the tour is finished or skipped, so closing the app halfway doesn't lose it
const TOUR = [
  {
    t: 'Welcome to Varnish Vault',
    d: 'Your whole polish collection, in your pocket. Want a quick look around? It’s five short stops.',
  },
  {
    tab: 'home',
    t: 'Start at Home',
    d: 'Get a polish picked for today, tap a mood for a different one, and see what’s new in the shops.',
  },
  {
    tab: 'coll',
    t: 'Everything you own',
    d: 'Search, use “View by” to pick a brand, color or finish, and “Sort by” to change the order. Tap a polish to log when you wore it and see what pairs with it.',
  },
  {
    tab: 'add',
    t: 'Add a polish',
    d: 'Pick a brand, tap your color, and the photo and color fill themselves in. Don’t own it yet? Tap ♡ and it goes on your Wishlist.',
  },
  {
    tab: 'explore',
    t: 'Play around in Explore',
    d: 'Try polishes on a photo of your own hand, layer toppers, plan nail designs, and look back through your mani diary.',
  },
  {
    tab: 'home',
    menu: true,
    t: 'Make it yours',
    d: 'Settings has fun themes, backups, and an About page that explains every feature. You can replay this tour there too.',
  },
];
let tourAt = -1, // the step on screen, -1 when the tour is closed
  tourBack = null; // the screen it was started from
const tourOn = () => tourAt >= 0;
function tourMark(v) {
  try {
    localStorage.setItem(TOURK, v);
  } catch {}
}
function tourFirst() {
  let v = null;
  try {
    v = localStorage.getItem(TOURK);
  } catch {}
  if (v === 'todo') tourOpen();
}
function tourOpen() {
  if (tourOn()) return;
  tourBack = SCR;
  let el = $('tour');
  if (!el) {
    el = document.createElement('div');
    el.id = 'tour';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'tourT');
    el.setAttribute('aria-describedby', 'tourD');
    el.innerHTML = '<div id="tourHole" aria-hidden="true"></div><div id="tourCard"></div>';
    el.addEventListener('click', e => {
      e.stopPropagation(); // a tap here must not close the menu the last step opens
      const b = e.target.closest('[data-tour]');
      if (!b) return;
      if (b.dataset.tour === 'skip') tourClose(true);
      else tourGo(tourAt + +b.dataset.tour);
    });
    document.body.append(el);
  }
  el.hidden = false;
  hPush();
  tourGo(0);
}
function tourGo(i) {
  if (i >= TOUR.length) return tourClose();
  tourAt = i;
  const s = TOUR[i],
    last = i === TOUR.length - 1,
    card = $('tourCard');
  // show the real screen behind the card
  menuOpen(false);
  if (s.tab) $('tabbar').querySelector(`[data-t="${s.tab}"]`).click();
  if (s.menu) {
    scrollTo({ top: 0, behavior: 'instant' });
    menuOpen(true);
  }
  card.innerHTML = `${
    i
      ? `<div class="tdots" role="img" aria-label="Stop ${i} of ${TOUR.length - 1}">${TOUR.slice(1)
          .map((_, j) => `<i${j < i ? ' class="on"' : ''}></i>`)
          .join('')}</div>`
      : ''
  }<h2 id="tourT">${s.t}</h2><p id="tourD">${s.d}</p><div class="tbtns">${
    last ? '' : `<button data-tour="skip">${i ? 'Skip' : 'Skip the tour'}</button>`
  }${i > 1 ? '<button data-tour="-1">Back</button>' : ''}<button class="pri" data-tour="1">${last ? 'Start exploring' : i ? 'Next' : 'Show me around'}</button></div>`;
  if (!i) {
    const l = document.querySelector('.bar .logo').cloneNode(true);
    l.removeAttribute('class');
    card.prepend(l);
  }
  if (!reduce)
    card.animate(
      [
        { opacity: 0, translate: '0 10px' },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: 320, easing: EASE },
    );
  tourPlace();
  // the screen behind may still be sliding in
  setTimeout(tourPlace, 80);
  setTimeout(tourPlace, DUR + 60);
  card.querySelector('.pri').focus({ preventScroll: true });
}
// put the bright spot on the button being talked about, and the card right beside it
function tourPlace() {
  if (!tourOn()) return;
  const s = TOUR[tourAt],
    hole = $('tourHole'),
    card = $('tourCard'),
    el = s.menu ? $('menu').querySelector('[data-v="settings"]') : s.tab && $('tabbar').querySelector(`[data-t="${s.tab}"]`),
    r = el?.getBoundingClientRect(),
    W = innerWidth,
    H = innerHeight;
  card.className = '';
  if (!r?.width) {
    hole.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`;
    card.style.cssText = `left:${(W - card.offsetWidth) / 2}px;top:${Math.max(12, (H - card.offsetHeight) / 2)}px`;
    return;
  }
  const p = 4,
    x = r.left + r.width / 2,
    left = Math.max(12, Math.min(W - card.offsetWidth - 12, x - card.offsetWidth / 2)),
    under = r.bottom + 30 + card.offsetHeight <= H, // below when it fits, else above
    top = under ? r.bottom + 18 : Math.max(12, r.top - 18 - card.offsetHeight);
  hole.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + p * 2}px;height:${r.height + p * 2}px`;
  card.className = under ? 'under' : 'over';
  card.style.cssText = `left:${left}px;top:${top}px;--ax:${Math.max(26, Math.min(card.offsetWidth - 26, x - left))}px`;
}
function tourClose(skipped) {
  if (!tourOn()) return;
  tourAt = -1;
  $('tour').hidden = true;
  tourMark('done');
  hPopped();
  menuOpen(false);
  const back = tourBack;
  tourBack = null;
  goHome();
  if (back) showScr(back);
  if (skipped && !back) toast('You can take the tour any time from Settings.');
}
addEventListener('resize', tourPlace);
// keep the keyboard inside the tour while it is open
document.addEventListener('focusin', e => {
  if (tourOn() && !e.target.closest('#tour')) $('tourCard').querySelector('.pri')?.focus({ preventScroll: true });
});

// About: what each part of the app does and how to use it. [title, [[feature, how it works], ...]]
const ABOUT = [
  [
    'Home',
    [
      ['Today’s pick', 'A polish chosen from your collection each day. Tap the dice for another, or “Wear it today” to log it.'],
      ['In the mood for', 'Tap Sparkly, Cozy, Moody or another mood and the pick changes to match. Tap it again to clear it.'],
      ['Weekly challenge', 'A small nudge, like wearing a color you’ve never worn. Mark a matching polish as used before Sunday ends and it counts.'],
      ['The rows', 'Scroll sideways through Up next, recent wears, favorites, polishes gathering dust, and shop updates.'],
    ],
  ],
  [
    'Your collection',
    [
      [
        'Find a polish',
        'Type in the search box, or use “View by” to see your polishes by brand, color, finish, drawers and more. The chips underneath narrow it down.',
      ],
      [
        'Change the order',
        'Use “Sort by” next to “View by” for color, name, brand, newest first or most worn. It also works inside one brand, finish or color.',
      ],
      [
        'Find the bottle',
        'Choose “Location” under “View by” to see what is in each drawer, rack or shelf. Tap “Set locations” to tick many bottles and place them together. Searching for a polish or a location shows where the bottle is.',
      ],
      [
        'Swipe around',
        'Swipe left or right to move between the main pages. On a polish with one photo, swiping opens the next polish. With several photos, it flips through them.',
      ],
    ],
  ],
  [
    'A polish’s page',
    [
      [
        'Photos',
        'Swipe through a polish’s photos in either direction, and they keep going around. Tap one to open it full size and keep swiping there. Use two fingers to zoom in, and tap the photo to close it.',
      ],
      ['Location', 'Tap “Where is it kept?” to save the drawer, rack or shelf, and the exact spot if you like.'],
      ['Log a wear', 'Tap “Used it today”, or pick an earlier date and tap “Add date”. The number beside it counts every use.'],
      [
        'Mani photos and notes',
        'Tap “+ Add mani photos and notes” to save pictures and a few words about a mani. Tap a date to open the mani from that day.',
      ],
      ['Favorite and Up next', '♡ keeps a polish in Favorites. “+ Up next” lines it up for a future mani, and it leaves the list once you wear it.'],
      [
        'Check color',
        'If a color looks off, tap “Check color”, then tap a painted nail in the photo. The app reads the color from inside the circle.',
      ],
      [
        'Review finishes and colors',
        'The app fills these in for you. Tap “Looks right” to confirm them, or “Change” to set your own. Once reviewed, new shop details or photos won’t change them. “Needs review” under “View by” lists the rest.',
      ],
      ['Edit', 'Change the name, brand, finishes, color palettes or number of bottles. You can delete a polish here too.'],
      ['Change photo', 'Use your own picture of the bottle or your nails.'],
      [
        'Pairs and toppers',
        'Scroll down for polishes you own that go with this one. Toppers and stamping polishes also suggest what to put underneath.',
      ],
      ['Magnet and stamping notes', 'Magnetic and stamping polishes have a spot to write down what worked.'],
    ],
  ],
  [
    'Adding polishes',
    [
      ['From a shop list', 'Tap Add, pick a brand, find your color and tap “+ Add to collection”. The photo, color and finish come with it.'],
      ['A whole set', 'In a brand’s list, choose “Collections and sets” to add several colors at once.'],
      [
        'Scan a barcode',
        'Tap the barcode button beside the search under Add and point the camera at the bottle or box. Holo Taco, Mooncat and Maniology share most of their barcodes; for other brands, search by name.',
      ],
      ['Sort a brand’s list', 'Inside a brand, “Sort by” puts the colors in stock first, with the sold out ones below, or goes by name.'],
      ['Search every brand', 'The search at the top of Add looks through all the shop lists at once.'],
      ['Stamping plates', 'At the bottom of the brand list under Add. Tap + on each plate you own.'],
      ['By hand', 'Can’t find the brand? Choose “Another brand” and type in the details.'],
    ],
  ],
  [
    'Wishlist and shops',
    [
      [
        'Wishlist',
        'Tap “♡ Wishlist” on any shop shade you don’t own. Use the Brand box to see one brand at a time, and swipe down from the top to refresh. “Share as a gift list” sends the whole list to someone.',
      ],
      ['Shop updates', 'New shades, restocks, sales, retiring and sold out shades. Find it on Home or in the ≡ menu under Shop.'],
      [
        'Retired color',
        'Cirque Colors calls some shades retired but still sells them. Those say “Retired color, in stock now” and don’t set off alerts.',
      ],
      ['Shop alerts', 'Only the changes that matter to you: shades on your wishlist, plus favorites and Up next polishes that are retiring.'],
    ],
  ],
  [
    'Explore',
    [
      [
        'Try it on',
        'Add a photo of your hand and tap each nail to put an oval on it. Pull its edges to fit and turn it with the round arrow. You can crop the photo at any time. Then paint them with any polish you own. The paint comes from the nail in its swatch photo.',
      ],
      ['Brand binders', 'See how much of each brand you own. Tap a brand to see your shades.'],
      [
        'Stamping plates',
        'Keep track of the plates you own. Every Maniology plate is listed: search by name, by the number on the plate, or by theme, and tap + if you have it. Open one to see its designs and add notes or your own photo. Plates from other brands can be added by hand.',
      ],
      [
        'Mani diary',
        'A calendar of your manis. Tap “+ Add a mani” or any day to add photos, notes and the polishes you used. Each polish’s count goes up by itself.',
      ],
      [
        'Stats',
        'How much of your collection you have used, by brand, collection, color or finish, plus your most worn polishes and other fun facts.',
      ],
      ['Color map', 'Your polishes on a color wheel. Drag around it to find gaps, with shades in stock that would fill them.'],
      [
        'Layering lab',
        'Put a topper over a base to preview the two together on a real swatched nail, and save the combos you like. Tap × to clear just the base or just the topper.',
      ],
      ['Designs', 'Plan a full set of nails, or start from an idea made with your own polishes.'],
      ['Collection value', 'What your bottles would cost at today’s full shop prices.'],
      ['Color audit', 'Finds polishes whose saved color doesn’t match their photo, so you can fix them.'],
      ['Achievements', 'A few surprises are hidden in the app, and each one unlocks something. Tap one for a hint. The bars show how close you are.'],
      ['Move the tiles', 'Hold a tile in Explore, then drag it where you want it.'],
    ],
  ],
  [
    'Settings and your data',
    [
      ['Themes', 'Change the colors, fonts and background pattern, or choose your own colors. Themes and app icons you unlock show up here too.'],
      ['Hand photos', 'Choose the skin tone you’d like to see when a shop has more than one. Mooncat has both for most shades.'],
      [
        'Backups',
        'Your collection is saved only on this phone. Save a backup file now and then, and keep it somewhere safe. Restoring one replaces what’s in the app.',
      ],
      ['Import a collection', 'Got a code or a QR code for a collection? It adds those polishes to yours. Anything you already have stays as it is.'],
      ['Without internet', 'The app and your list still open. Photos need a connection.'],
    ],
  ],
];
function drawAbout() {
  scrHTML(
    `<div class="set about"><p class="lead">Varnish Vault keeps track of the polish you own, helps you choose what to wear, and watches the shops for you. Tap a section to see how it works.</p>${ABOUT.map(
      ([t, l]) =>
        `<details><summary><span><b>${t}</b><small>${l
          .slice(0, 3)
          .map(x => x[0])
          .join(
            ', ',
          )}${l.length > 3 ? ' and more' : ''}</small></span>${CHEV}</summary><dl>${l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>`,
    ).join('')}<p class="appv">Still stuck? <button data-sub="help">Send a note</button></p></div>`,
  );
}
$('scr').addEventListener('click', e => {
  if (e.target.closest('[data-tourstart]')) tourOpen();
});
