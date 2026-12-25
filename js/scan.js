// scan a barcode to add a polish: the camera reads the bottle or box, catalog/barcodes.json says which shade it is.
// Only some shops publish their barcodes; for the rest the screen offers a search by name.
let SC = { on: 0, stream: null, codes: null, hits: {}, hold: false };
const scanOn = () => !$('scan').hidden;
// the browser's own reader where it has one (Android); the copy in js/vendor for the rest (iPhone)
let scanRd = null;
const scanReader = () =>
  (scanRd ??= (async () => {
    const want = ['upc_a', 'ean_13', 'ean_8', 'code_128'];
    const has = 'BarcodeDetector' in window ? await BarcodeDetector.getSupportedFormats().catch(() => []) : [];
    if (has.includes('ean_13') && has.includes('upc_a')) return new BarcodeDetector({ formats: want.filter(f => has.includes(f)) });
    if (!window.BarcodeDetectionAPI)
      await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'js/vendor/barcode-detector.js';
        s.onload = ok;
        s.onerror = () => {
          s.remove();
          no(new Error('the barcode reader did not load'));
        };
        document.head.append(s);
      });
    BarcodeDetectionAPI.prepareZXingModule({ overrides: { locateFile: f => 'js/vendor/' + f } });
    return new BarcodeDetectionAPI.BarcodeDetector({ formats: want });
  })().catch(e => {
    scanRd = null; // try again next time
    throw e;
  }));
// a product barcode without its leading zeros (UPC and EAN then read the same); null when the check digit is off
function gtin(s) {
  if (!/^(\d{8}|\d{12,14})$/.test(s)) return null;
  const sum = [...s].reverse().reduce((t, c, i) => t + c * (i % 2 ? 3 : 1), 0);
  return sum % 10 ? null : s.replace(/^0+/, '');
}
function scanSay(title, text, stuck) {
  $('scT').textContent = title;
  $('scP').textContent = text;
  $('scBtns').hidden = !stuck;
  $('scan').classList.toggle('stuck', !!stuck);
}
const scanHint = () => scanSay('Point at the barcode', 'It is on the bottom or back of the bottle, or on the box. Hold steady, about a hand away.');
async function scanOpen() {
  if (scanOn()) return;
  const n = ++SC.on;
  SC.hits = {};
  SC.hold = false;
  $('scan').hidden = false;
  hPush();
  scanHint();
  $('scX').focus({ preventScroll: true });
  // no-cache through sw.js, with the saved copy when offline
  if (!SC.codes)
    getJSON('catalog/barcodes.json')
      .then(j => (SC.codes = j))
      .catch(e => console.log('barcodes', e));
  await scanStart(n);
}
async function scanStart(n) {
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
    const st = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
    if (n !== SC.on || !scanOn() || document.hidden) return st.getTracks().forEach(t => t.stop()); // closed while the phone was asking
    scanStop();
    SC.stream = st;
    const v = $('scV'),
      tr = st.getVideoTracks()[0],
      cap = tr.getCapabilities?.() || {};
    if (cap.focusMode?.includes('continuous')) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    $('scL').hidden = !cap.torch;
    $('scL').setAttribute('aria-pressed', 'false');
    v.srcObject = st;
    await v.play();
  } catch (e) {
    if (n !== SC.on || !scanOn()) return;
    console.log('camera', e);
    SC.hold = true;
    scanSay(
      e?.name === 'NotAllowedError' ? 'The camera is turned off for this app' : 'The camera would not start',
      e?.name === 'NotAllowedError'
        ? 'Allow the camera for Varnish Vault in your phone’s settings, or take a photo of the barcode.'
        : 'You can take a photo of the barcode instead.',
      true,
    );
    return;
  }
  let rd;
  try {
    rd = await scanReader();
  } catch (e) {
    if (n !== SC.on || !scanOn()) return;
    SC.hold = true;
    scanSay('The barcode reader didn’t load', 'Check your connection and try again, or search by name.', true);
    return;
  }
  const st = SC.stream;
  while (n === SC.on && st && st === SC.stream) {
    if (!SC.hold && $('scV').readyState >= 2)
      try {
        for (const c of await rd.detect($('scV'))) if (n === SC.on && !SC.hold) scanGot(c.rawValue);
      } catch (e) {
        console.log('scan', e);
      }
    await new Promise(ok => setTimeout(ok, 120));
  }
}
function scanStop() {
  SC.stream?.getTracks().forEach(t => t.stop());
  SC.stream = null;
  $('scV').srcObject = null;
  $('scL').hidden = true;
}
function scanClose(fromPop) {
  if (!scanOn()) return;
  SC.on++;
  scanStop();
  $('scan').hidden = true;
  if (!fromPop) hPopped();
  $(pkStack[pkStack.length - 1])
    ?.querySelector('.scanb')
    ?.focus({ preventScroll: true });
}
// one reading: a known barcode opens its shade; an unknown one has to be read three times, in case it was misread
function scanGot(raw, sure) {
  const num = String(raw).replace(/\s/g, ''),
    g = gtin(num);
  if (!g) return false;
  const hit = SC.codes?.[g];
  if (hit) {
    SC.hold = true;
    navigator.vibrate?.(40);
    scanFound(hit.split(' ')[0]);
  } else if (sure || (SC.hits[g] = (SC.hits[g] || 0) + 1) >= 3) {
    SC.hold = true;
    if (SC.codes) scanUnknown(num);
    else scanSay('The barcode list didn’t load', 'Check your connection and try again, or search by name.', true);
  }
  return true;
}
function scanUnknown(num) {
  const keys = new Set(Object.values(SC.codes).map(v => v.split('/')[0])),
    names = (CAT || []).filter(b => keys.has(b.key)).map(b => b.brand),
    list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  scanSay(
    'No match for this barcode',
    `${num} isn’t in the shop lists. ${list ? `Only ${list} share their barcodes, and not for every shade. ` : ''}Try its name instead.`,
    true,
  );
}
async function scanFound(at) {
  const [k, id] = at.split('/'),
    n = SC.on;
  try {
    const d = await loadCat(k);
    if (n !== SC.on) return;
    if (!d.byId[id]) throw new Error('not in the list');
  } catch (e) {
    if (n !== SC.on) return;
    scanSay('The shop list didn’t load', 'Check your connection and try again, or search by name.', true);
    return;
  }
  // let the step back in the phone's history finish before the shade adds its own
  const back = HIST && new Promise(ok => (addEventListener('popstate', ok, { once: true }), setTimeout(ok, 400)));
  scanClose();
  await back;
  if (!$('picker').hidden && !$('picker').dataset.closing) pkOpen(k, id);
}
function scanAgain() {
  SC.hits = {};
  SC.hold = false;
  scanHint();
  if (!SC.codes)
    getJSON('catalog/barcodes.json')
      .then(j => (SC.codes = j))
      .catch(e => console.log('barcodes', e));
  if (!SC.stream) scanStart(++SC.on);
}
$('picker').addEventListener('click', e => {
  if (e.target.closest('.scanb')) scanOpen();
});
$('scX').onclick = () => scanClose();
$('scAgain').onclick = scanAgain;
$('scName').onclick = () => {
  const top = pkStack[pkStack.length - 1];
  scanClose();
  $(top === 'pkList' ? 'pkQ' : 'pkAllQ').focus();
};
$('scL').onclick = async () => {
  const b = $('scL'),
    on = b.getAttribute('aria-pressed') !== 'true';
  try {
    await SC.stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] });
    b.setAttribute('aria-pressed', on);
  } catch {
    b.hidden = true;
  }
};
// a photo of the barcode, for when the camera view can't be used
$('scPhoto').onclick = () => $('scFile').click();
$('scFile').onchange = async e => {
  const f = e.target.files[0],
    n = SC.on;
  e.target.value = '';
  if (!f) return;
  SC.hold = true;
  scanSay('Reading the photo…', '');
  try {
    const rd = await scanReader(),
      bm = await createImageBitmap(f),
      found = await rd.detect(bm);
    if (n !== SC.on) return;
    if (!found.some(c => scanGot(c.rawValue, true)))
      scanSay('No barcode in that photo', 'Get closer, keep the bars sharp and in good light, then try again.', true);
  } catch (err) {
    if (n !== SC.on) return;
    console.log('scan photo', err);
    scanSay('Couldn’t read that photo', 'Try another one, or search by name.', true);
  }
};
// the camera is let go while the app is in the background
document.addEventListener('visibilitychange', () => {
  if (!scanOn()) return;
  if (document.hidden) {
    SC.on++;
    scanStop();
  } else if (!SC.stream && !SC.hold) scanStart(++SC.on);
});
