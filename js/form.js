// form
$('fams').innerHTML = FAM.map(([k, l, c]) => `<label><input type="checkbox" value="${k}"><i style="background:${c}"></i>${esc(l)}</label>`).join('');
let famTouched = false;
$('fams').addEventListener('change', () => {
  famTouched = true;
  $('fOkC').checked = true;
  preview();
});
$('fColor').addEventListener('input', () => {
  $('fOkC').checked = true;
  if (!famTouched)
    $('fams')
      .querySelectorAll('input')
      .forEach(i => (i.checked = i.value === famOf($('fColor').value)));
});
$('fins').innerHTML = FIN.map(([k, l]) => `<label><input type="checkbox" value="${k}">${esc(l)}</label>`).join('');
let editing = null,
  drafted = null,
  pendingPhoto = null,
  pendingURL = '';
function preview() {
  const p = {
    name: $('fName').value || 'New',
    brand: $('fBrand').value,
    color: $('fColor').value,
    finishes: [...$('fins').querySelectorAll('input:checked')].map(i => i.value),
    photo: pendingPhoto ? null : editing?.photo,
    img: pendingPhoto ? null : editing ? editing.img : drafted?.img,
  };
  $('prevArt').innerHTML = pendingPhoto ? `<img src="${pendingURL}" alt="">` : art(p, 'pv');
  $('hex').textContent = $('fColor').value;
}

function openForm(p, photo, draft) {
  editing = p;
  drafted = p ? null : draft || null;
  const src = p || drafted;
  pendingPhoto = null;
  $('err').hidden = true;
  $('confirm').classList.remove('on');
  $('fPhoto').value = '';
  $('dTitle').textContent = p ? 'Edit polish' : 'Add polish';
  $('del').hidden = !p;
  $('fName').value = src?.name || '';
  $('fBrand').value = src?.brand || (S.view === 'brands' && S.group !== 'All' ? S.group : '');
  $('fColl').value = src?.coll || '';
  $('fColor').value = okHex(src?.color || '#ff2e88');
  $('fQty').value = p?.qty || 1;
  const fs = src ? fins(src) : S.view === 'finishes' && S.group !== 'All' ? [S.group] : [];
  $('fins')
    .querySelectorAll('input')
    .forEach(i => (i.checked = fs.includes(i.value)));
  // changing something ticks its Reviewed box; a new polish starts unticked
  $('fOkF').checked = !!p && revF(p);
  $('fOkC').checked = !!p && revC(p);
  famTouched = false;
  const fm = src ? fams(src) : [famOf($('fColor').value)];
  $('fams')
    .querySelectorAll('input')
    .forEach(i => (i.checked = fm.includes(i.value)));
  $('photoNote').textContent = p?.photo
    ? 'Your own photo is attached; choose another to replace it.'
    : src && (okImg(src.img) || src.img2)
      ? 'Showing the brand photo; add your own to replace it.'
      : '';
  $('brandList').innerHTML = [...brandOrder]
    .sort((a, b) => a.localeCompare(b))
    .map(b => `<option value="${esc(b)}">`)
    .join('');
  showBuy($('fBuy'), src, () => true);
  preview();
  openDlg();
  formTop();
  requestAnimationFrame(formTop);
}
function formTop() {
  const g = $('dlg');
  [g, $('form'), ...g.querySelectorAll('.body,.scroll,[class*=sheet]')].forEach(x => {
    if (x) x.scrollTop = 0;
  });
}
['fName', 'fBrand', 'fColor'].forEach(i => $(i).addEventListener('input', preview));
$('fins').addEventListener('change', () => {
  $('fOkF').checked = true;
  preview();
});
$('fPhoto').onchange = e => {
  const f = e.target.files[0];
  if (pendingURL) URL.revokeObjectURL(pendingURL);
  pendingPhoto = f || null;
  pendingURL = f ? URL.createObjectURL(f) : '';
  preview();
};
$('cancel').onclick = () => closeDlg();
$('del').onclick = () => $('confirm').classList.add('on');
$('noDel').onclick = () => $('confirm').classList.remove('on');
const fail = e => {
  $('err').hidden = false;
  $('err').textContent = 'Could not save: ' + (e?.message || e);
};
$('yesDel').onclick = async () => {
  try {
    const id = editing.id;
    const { id: _, ...was } = byId[id] || editing;
    await db.doc('polishes/' + id).delete();
    closeDlg();
    if (cur === id) closeDetail();
    toast(`Deleted ${was.name}.`, () => db.doc('polishes/' + id).set(was));
  } catch (e) {
    fail(e);
  }
};
$('form').onsubmit = async e => {
  e.preventDefault();
  const name = tc($('fName').value),
    b = $('fBrand').value.trim();
  if (!name || !b) return;
  const fsel = [...$('fins').querySelectorAll('input:checked')].map(i => i.value);
  $('save').disabled = true;
  $('save').textContent = 'Saving…';
  try {
    let photo = editing?.photo || null;
    if (pendingPhoto) photo = (await assets.upload(pendingPhoto)).id;
    const src = editing || drafted,
      color = $('fColor').value,
      fmsel = [...$('fams').querySelectorAll('input:checked')].map(i => i.value);
    const data = {
      name,
      brand: b,
      color,
      own: (src ? !!src.own || color !== okHex(src.color).toLowerCase() : true) || null,
      finishes: fsel.length ? fsel : ['creme'],
      finish: fsel[0] || 'creme',
      families: fmsel.length ? fmsel : [famOf(color)],
      okF: $('fOkF').checked,
      okC: $('fOkC').checked,
      worn: worn(editing || {}),
      qty: Math.max(1, parseInt($('fQty').value) || 1),
      photo,
      photoOld: editing?.photoOld || null,
      img: editing ? editing.img || null : drafted?.img || null,
      img2: editing ? editing.img2 || null : drafted?.img2 || null,
      coll: $('fColl').value.trim().replace(/\s+/g, ' ') || null,
      cat: editing ? editing.cat || null : drafted?.cat || null,
      fav: !!editing?.fav,
      order: editing?.order ?? Math.max(0, ...all.map(p => p.order || 0)) + 1,
      added: editing?.added ?? Date.now(),
      spec: editing?.spec,
      specOld: editing?.specOld,
    };
    const id =
      editing?.id ||
      (b + '-' + name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
        '-' +
        Date.now().toString(36);
    // keep everything the form doesn't show: up next, magnet and stamping notes, color audit
    if (editing) await db.doc('polishes/' + id).update(data);
    else await db.doc('polishes/' + id).set(data);
    closeDlg();
    if (!editing) toast(`Added ${name} to your shelf.`, () => db.doc('polishes/' + id).delete());
  } catch (err) {
    fail(err);
  } finally {
    $('save').disabled = false;
    $('save').textContent = 'Save';
  }
};

// add / edit sheet: same layering as the screens
let underAnim = null;
function openDlg() {
  const g = $('dlg');
  g.getAnimations({ subtree: true }).forEach(a => a.cancel());
  delete g.dataset.closing;
  if (!g.open) hPush();
  g.tabIndex = -1;
  g.autofocus = true;
  g.showModal();
  if (document.activeElement !== g) {
    document.activeElement?.blur?.();
    g.focus({ preventScroll: true });
  }
  if (reduce) return;
  g.animate(FROM_ABOVE, { duration: 440, easing: EASE });
  try {
    g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 440, pseudoElement: '::backdrop' });
  } catch {}
  const u = !$('picker').hidden ? $(pkStack[pkStack.length - 1]) : $('detail').hidden ? $('app') : $('detail');
  origin(u);
  underAnim = u.animate([{ transform: 'none' }, { transform: 'scale(.95)' }], { duration: 440, easing: EASE, fill: 'forwards', composite: 'add' });
}
function closeDlg() {
  const g = $('dlg');
  if (!g.open || g.dataset.closing) return;
  hPopped();
  const ua = underAnim;
  underAnim = null;
  if (ua) {
    ua.reverse();
    ua.onfinish = () => ua.cancel();
  }
  if (reduce) {
    g.close();
    return;
  }
  g.dataset.closing = '1';
  try {
    g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, pseudoElement: '::backdrop', fill: 'forwards' });
  } catch {}
  g.animate(UP_AWAY, { duration: 340, easing: EASE, fill: 'forwards' }).onfinish = () => {
    g.close();
    delete g.dataset.closing;
    g.getAnimations({ subtree: true }).forEach(a => a.cancel());
  };
}
$('dlg').addEventListener('cancel', e => {
  e.preventDefault();
  closeDlg();
});
