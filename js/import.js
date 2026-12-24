// ---------- import a ready-made collection ----------
// Opened by a link (?import=vault224, the QR code) or by typing the code in Settings. It only ever adds: a polish that is
// already here, by id or by brand and name, stays exactly as it is.
// iPhones give the Home Screen app its own storage, so an import in Safari never reaches it. That is why a copy installed
// from the link opens with the link too (manifest-import.webmanifest, &app=1) and why the code can be typed in the app.
const IMPORTS = { VAULT224: 'polishes.json' }; // code: list
const IMPK = 'varnish-vault-import-asked'; // answered once, so an app that opens with the link stops asking
const impCode = s =>
  String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
const IOSWEB =
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) && !navigator.standalone;
let impWait = (() => {
  const q = new URLSearchParams(location.search),
    c = impCode(q.get('import'));
  if (!Object.hasOwn(IMPORTS, c)) return null;
  try {
    if (q.has('app') && localStorage.getItem(IMPK)) return null;
    // the page refreshed itself after the question was answered
    if (sessionStorage.getItem(IMPK) && performance.getEntriesByType('navigation')[0]?.type === 'reload') return null;
  } catch {}
  return c;
})(); // the code from the link, until it has been answered
let impBusy = false,
  impHold = false, // told to install the app first: no tour here, it belongs in the installed app
  impNew = null, // what the open card would add
  impLink = false; // the open card came from the link
const impOn = () => !!$('imp')?.open;
const impKey = p => p.brand + '|' + nk(p.name);

// what the list would add to this phone
async function impLoad(code) {
  const r = await fetch(IMPORTS[code], { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  const list = await r.json(),
    have = new Set(all.map(impKey)),
    ids = LocalDB.all();
  return { total: list.length, add: list.filter(p => !Object.hasOwn(ids, p.id) && !have.has(impKey(p))) };
}
// asked on opening the link, before the tour; true while the tour has to wait
function impFirst() {
  if (impHold) return true;
  if (!impWait) return false;
  if (!impBusy && !impOn()) {
    impBusy = true;
    impLoad(impWait)
      .then(x => {
        impLink = true;
        impAsk(x);
      })
      .catch(e => {
        console.log('import', e);
        impWait = null;
        toast('Could not load the collection to import. Check your connection and open the link again.');
        tourFirst();
      })
      .finally(() => (impBusy = false));
  }
  return true;
}
function impShow(h) {
  let el = $('imp');
  if (!el) {
    el = document.createElement('dialog');
    el.id = 'imp';
    el.setAttribute('aria-labelledby', 'impT');
    el.addEventListener('cancel', e => {
      e.preventDefault();
      impClose();
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-imp]');
      if (!b) return;
      if (b.dataset.imp === 'go') impGo();
      else impClose();
    });
    el.addEventListener('submit', e => {
      e.preventDefault();
      impTyped();
    });
    document.body.append(el);
  }
  el.innerHTML = h;
  if (!el.open) {
    el.showModal();
    hPush();
  }
}
function impAsk({ total, add }) {
  impNew = add;
  const n = add.length,
    had = total - n,
    ios = impLink && IOSWEB && n;
  impShow(
    n
      ? `<h2 id="impT">Add ${num(n)} polish${n > 1 ? 'es' : ''}?</h2><p>This brings a ready-made collection into your vault, photos and colors included.${
          had
            ? ` You already have ${num(had)} of its polishes, and those stay just as they are.`
            : all.length
              ? ' Your own polishes stay just as they are.'
              : ''
        }</p>${
          ios
            ? '<p class="impI"><b>Using an iPhone or iPad?</b> The app on your Home Screen keeps its own list. Tap Share, then “Add to Home Screen”, and open it from there to import.<br><br>Already have it there? Open it, go to Settings, tap “Import a collection” and type <b>VAULT224</b>.</p>'
            : ''
        }<div class="tbtns"><button data-imp="no">${ios ? 'Close' : 'Not now'}</button><button class="pri" data-imp="go">${ios ? 'Import here anyway' : 'Import'}</button></div>`
      : `<h2 id="impT">You have them all</h2><p>All ${num(total)} polishes from this collection are already in your vault.</p><div class="tbtns"><button class="pri" data-imp="no">OK</button></div>`,
  );
}
function impType() {
  impLink = false;
  impShow(
    '<form><h2 id="impT">Import a collection</h2><p><label for="impC">Type the code that came with it. Your own polishes stay just as they are.</label></p><input id="impC" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code"><p class="impE" id="impE" role="alert"></p><div class="tbtns"><button type="button" data-imp="no">Cancel</button><button class="pri">Next</button></div></form>',
  );
  $('impC').focus();
}
async function impTyped() {
  const c = impCode($('impC').value);
  if (!Object.hasOwn(IMPORTS, c)) {
    $('impE').textContent = c ? 'That code doesn’t match a collection. Check it and try again.' : 'Type the code first.';
    $('impC').focus();
    return;
  }
  if (impBusy) return;
  impBusy = true;
  try {
    const x = await impLoad(c);
    if (impOn()) impAsk(x);
  } catch {
    if ($('impE')) $('impE').textContent = 'Could not load the collection. Check your connection and try again.';
  }
  impBusy = false;
}
function impGo() {
  const before = LocalDB.all(),
    got = new Set(impNew.map(impKey)),
    n = impNew.length;
  // like adding from a shop list: a polish you now own leaves the wishlist
  const docs = Object.fromEntries(Object.entries(before).filter(([, p]) => !(p?.wish && got.has(impKey(p)))));
  impNew.forEach(({ id, ...p }) => (docs[id] = p));
  try {
    LocalDB.replace(docs);
  } catch (e) {
    impClose();
    toast('Could not import: ' + (e?.message || e));
    return;
  }
  impClose(true);
  toast(`Added ${num(n)} polish${n > 1 ? 'es' : ''} to your vault.`, () => LocalDB.replace(before));
}
function impClose(done) {
  if (!impOn()) return;
  $('imp').close();
  hPopped();
  const left = impLink && !done && impNew?.length;
  if (impLink) {
    impLink = false;
    try {
      localStorage.setItem(IMPK, '1');
      sessionStorage.setItem(IMPK, '1');
    } catch {}
    impWait = null;
    impHold = IOSWEB && !!left;
    if (impHold) return;
    if (left) toast('You can import it later: Settings, “Import a collection”, code VAULT224.');
    tourFirst();
  }
}
