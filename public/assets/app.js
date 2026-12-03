(() => {
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('akiya-fav') || '[]'); } catch { return []; } },
    set(v) { try { localStorage.setItem('akiya-fav', JSON.stringify(v)); } catch {} },
  };
  const favs = new Set(store.get());

  // 詳細ページ：保存ボタンとギャラリー
  document.querySelectorAll('.fav').forEach((b) => {
    const id = b.dataset.id;
    const paint = () => { b.setAttribute('aria-pressed', favs.has(id)); b.textContent = favs.has(id) ? '保存済み' : '保存する'; };
    paint();
    b.addEventListener('click', () => { favs.has(id) ? favs.delete(id) : favs.add(id); store.set([...favs]); paint(); });
  });
  const g = document.getElementById('gallery');
  if (g) {
    const figs = [...g.children];
    const pos = document.getElementById('gpos');
    let cur = 0;
    const go = (i) => { cur = Math.max(0, Math.min(figs.length - 1, i)); figs[cur].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); };
    document.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => go(cur + +b.dataset.g)));
    document.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
    g.addEventListener('scroll', () => {
      const w = figs[0].getBoundingClientRect().width + 8;
      cur = Math.round(g.scrollLeft / w);
      pos.textContent = `${cur + 1} / ${figs.length}`;
    }, { passive: true });
  }

  // 一覧ページ：絞り込み
  const data = window.AKIYA;
  if (!data) return;
  const grid = document.getElementById('grid');
  const cards = new Map([...grid.children].map((c) => [c.dataset.id, c]));
  const order = data.map((d) => d.id);
  const $ = (id) => document.getElementById(id);
  const st = { deal: '' };
  cards.forEach((c, id) => c.classList.toggle('faved', favs.has(id)));

  function apply() {
    const town = $('f-town').value;
    const [pmin, pmax] = ($('f-price').value || '0-999999').split('-').map(Number);
    const q = $('f-q').value.trim();
    let list = data.filter((d) =>
      (!st.deal || d.deal === st.deal) &&
      (!town || d.town === town) &&
      (!$('f-price').value || (d.deal === '売買' && d.price >= pmin && d.price < pmax)) &&
      (!$('f-kominka').checked || d.kominka) &&
      (!$('f-small').checked || d.small) &&
      (!$('f-farm').checked || d.farm) &&
      (!$('f-view').checked || d.view) &&
      (!$('f-safe').checked || d.safe) &&
      (!$('f-wide').checked || (d.land || 0) >= 300) &&
      (!$('f-fav').checked || favs.has(d.id)) &&
      (!q || q.split(/\s+/).every((w) => d.q.includes(w))));
    const s = $('f-sort').value;
    const key = { price: (d) => (d.deal === '賃貸' ? 1e9 : d.price ?? 1e9), land: (d) => -(d.land || 0), old: (d) => d.year ?? 0, new: (d) => order.indexOf(d.id) }[s];
    list = list.slice().sort((a, b) => key(a) - key(b));
    const show = new Set(list.map((d) => d.id));
    cards.forEach((c, id) => { c.hidden = !show.has(id); });
    list.forEach((d) => grid.appendChild(cards.get(d.id)));
    $('count').textContent = list.length;
    $('empty').hidden = list.length > 0;
    document.querySelectorAll('.town').forEach((b) => b.classList.toggle('on', b.dataset.town === town));
  }
  document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b));
    st.deal = b.dataset.deal; apply();
  }));
  document.querySelectorAll('.filters select, .filters input').forEach((el) => el.addEventListener(el.type === 'search' ? 'input' : 'change', apply));
  document.querySelectorAll('.town').forEach((b) => b.addEventListener('click', () => {
    $('f-town').value = $('f-town').value === b.dataset.town ? '' : b.dataset.town; apply();
    document.getElementById('list').scrollIntoView({ behavior: 'smooth' });
  }));
  $('reset').addEventListener('click', () => {
    document.querySelectorAll('.filters select').forEach((s) => (s.selectedIndex = 0));
    document.querySelectorAll('.filters input').forEach((i) => (i.type === 'checkbox' ? (i.checked = false) : (i.value = '')));
    document.querySelectorAll('.seg button').forEach((x, i) => x.classList.toggle('on', i === 0));
    st.deal = ''; apply();
  });
  const m = decodeURIComponent(location.hash).match(/town=(.+)/);
  if (m) $('f-town').value = m[1];
  apply();
})();
