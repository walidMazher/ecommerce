// Utils: year
const y = document.getElementById('y');
if (y) y.textContent = new Date().getFullYear();

// Auth header: show login/logout state
(function () {
  const user = JSON.parse(localStorage.getItem('auth.user') || 'null');
  const nav = document.querySelector('.nav__links'); if (!nav) return;
  const existing = nav.querySelector('a[data-auth]'); if (existing) existing.remove();
  if (user) {
    const a = document.createElement('a'); a.href = '#'; a.textContent = `Hi, ${user.name || user.email}`; a.dataset.auth = '1';
    a.addEventListener('click', (e) => { e.preventDefault(); if (confirm('Log out?')) { localStorage.removeItem('auth.token'); localStorage.removeItem('auth.user'); location.reload(); } });
    nav.appendChild(a);
  } else {
    const a = document.createElement('a'); a.href = 'login.html'; a.textContent = 'Login'; a.dataset.auth = '1'; nav.appendChild(a);
  }
})();

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in-view');
      io.unobserve(e.target);
    }
  })
}, { threshold: .12 });
[...document.querySelectorAll('.reveal')].forEach(el => io.observe(el));

// Product filter tabs (simple demo filter)
const tabs = document.querySelectorAll('.tab');
function homeCards() { return document.querySelectorAll('.grid .card'); }
function setActiveTab(t) { tabs.forEach(b => b.classList.toggle('is-active', b === t)); }
function applyFilter(kind) {
  homeCards().forEach(c => {
    const ok = kind === 'all' || (c.dataset.tags || '').toLowerCase().includes(kind);
    c.style.display = ok ? 'block' : 'none';
  });
}
// Wire tabs only if exist
if (tabs.length) {
  tabs.forEach(tab => {
    tab.addEventListener('click', () => { setActiveTab(tab); applyFilter(tab.dataset.filter); });
  });
}

// Tilt effect for cards & hero floating card
function tiltify(el) {
  const rect = () => el.getBoundingClientRect();
  let raf = 0;
  const img = el.querySelector('.thumb img:not(.swap)') || el.querySelector('img');
  function onMove(ev) {
    const r = rect();
    const x = (ev.clientX - r.left) / r.width - .5; // -0.5..0.5
    const y = (ev.clientY - r.top) / r.height - .5;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      el.style.transform = `perspective(800px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-4px)`;
      if (img) img.style.transform = `translateX(${(x * 10).toFixed(1)}px) translateY(${(y * 10).toFixed(1)}px) scale(1.06)`;
    });
  }
  function reset() {
    el.style.transform = '';
    if (img) img.style.transform = '';
  }
  el.addEventListener('mousemove', onMove);
  el.addEventListener('mouseleave', reset);
}
[...document.querySelectorAll('.card')].forEach(tiltify);
const floater = document.querySelector('.floating-card');
if (floater) tiltify(floater);

// Richer motion with GSAP (if available)
if (window.gsap) {
  // Hero entrance
  gsap.from(['.hero__title', '.hero__subtitle', '.hero__cta'], {
    y: 24, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power2.out'
  });
  // Organic blob motion
  gsap.utils.toArray('.blob').forEach((b, i) => {
    gsap.to(b, {
      x: 'random(-30,30)', y: 'random(-40,40)', scale: 'random(0.95,1.05)',
      repeat: -1, yoyo: true, duration: 3 + i, ease: 'sine.inOut', delay: i * 0.2
    });
  });
  // Floating card bobbing
  gsap.to('.floating-card', { y: -12, repeat: -1, yoyo: true, ease: 'sine.inOut', duration: 2.2 });
  // Animate .reveal on enter
  document.querySelectorAll('.reveal').forEach(el => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(ent => {
        if (ent.isIntersecting) {
          gsap.fromTo(el, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out' });
          obs.unobserve(el);

        }
      });
    }, { threshold: 0.15 });
    obs.observe(el);
  });
}

// Smooth auto-hide shimmer on primary buttons after first hover
const primaries = document.querySelectorAll('.btn--primary');
primaries.forEach(btn => {
  btn.addEventListener('mouseenter', () => {
    btn.style.boxShadow = '0 16px 40px #7c3aed45';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.boxShadow = '';
  });
});

// Tiny cart feedback mock
[...document.querySelectorAll('.add')].forEach(btn => {
  btn.addEventListener('click', () => {
    btn.textContent = 'Added ✓';
    btn.disabled = true;
    setTimeout(() => { btn.textContent = 'Add to Cart'; btn.disabled = false; }, 1200);
  });
});

// Horizontal scroll with wheel for categories
const track = document.querySelector('.cats__track');
if (track) {

  track.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      track.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });
}
// Pause/resume brands marquee on hover
const marqueeTrack = document.querySelector('.marquee__track');
if (marqueeTrack) {
  marqueeTrack.addEventListener('mouseenter', () => marqueeTrack.style.animationPlayState = 'paused');
  marqueeTrack.addEventListener('mouseleave', () => marqueeTrack.style.animationPlayState = 'running');
}

// Home page: load products from backend API
(function () {
  if (!document.getElementById('home')) return;
  const grid = document.querySelector('.products .grid');
  if (!grid) return;
  async function loadHome() {
    try {
      const res = await fetch('http://localhost:3000/api/products?featured=true&limit=8');
      if (!res.ok) return;
      const data = await res.json();
      const items = data.products || [];
      if (!items.length) return;
      const stars = (r) => { const f = Math.max(0, Math.min(5, Math.round(r || 0))); return '★'.repeat(f) + '☆'.repeat(5 - f); };
      const html = items.map(it => {
        const price = Math.round((it.price || 0) * 100) / 100;
        const disc = it.discountPercentage || 0;
        const sale = disc > 0;
        const orig = sale ? Math.round(price / (1 - disc / 100)) : null;
        const img = it.thumbnail || (it.images && it.images[0] && it.images[0].url) || 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800&auto=format&fit=crop';
        return `
          <article class="card" data-tags="${sale ? 'sale' : ''}" data-product-id="${it._id}">
            ${sale ? `<div class="badge badge--sale">${Math.round(disc)}% OFF</div>` : ''}
            <img src="${img}" alt="${it.title}" />
            <h3>${it.title}</h3>
            <div class="price"><b>$${price}</b>${orig ? ` <del>$${orig}</del>` : ''}</div>
            <button class="btn btn--glass add" data-product-id="${it._id}">Add to Cart</button>
          </article>
        `;
      }).join('');
      grid.innerHTML = html;
      // rewire tilt and tabs filter
      grid.querySelectorAll('.card').forEach(tiltify);
      const activeTab = document.querySelector('.tabs .tab.is-active');
      if (activeTab) applyFilter(activeTab.dataset.filter || 'all');
    } catch (e) { console.warn('Home products load failed', e); }
  }
  loadHome();
})();

// Shop page filtering/sorting/search
(function () {
  if (!document.body.classList.contains('shop-page')) return;
  const grid = document.getElementById('p-grid');
  if (!grid) return;
  const products = () => Array.from(grid.querySelectorAll('.card'));
  const catBoxes = Array.from(document.querySelectorAll('input[name="cat"]'));
  const saleOnly = document.getElementById('f-sale');
  const ratingMin = document.getElementById('f-rating');
  const ratingVal = document.getElementById('rating-val');
  const minI = document.getElementById('f-min');
  const maxI = document.getElementById('f-max');
  const sortSel = document.getElementById('sort');
  const chips = document.querySelector('.chips');
  const results = document.getElementById('results');
  const searchInput = document.querySelector('[data-shop-search]');

  // Preselect filters from URL params (e.g., ?cat=phones&cat=gaming&q=laptop)
  try {
    const params = new URLSearchParams(location.search);
    const catsFromUrl = params.getAll('cat');
    if (catsFromUrl.length) catBoxes.forEach(c => { if (catsFromUrl.includes(c.value)) c.checked = true; });
    const qParam = params.get('q');
    if (qParam && searchInput) searchInput.value = qParam;
  } catch (_) { }

  if (window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // Parallax hero visual
    if (document.querySelector('.hero__visual')) {
      gsap.to('.hero__visual', {
        y: -60,
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    // Testimonials reveal
    gsap.utils.toArray('.t-card').forEach(c => {
      gsap.from(c, {
        y: 30, opacity: 0, duration: 0.6, ease: 'power2.out',
        scrollTrigger: { trigger: c, start: 'top 85%', toggleActions: 'play none none none' }
      });
    });
    // Shop-specific
    if (document.body.classList.contains('shop-page')) {
      gsap.from('.shop-header', { y: 24, opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '.shop-header', start: 'top 90%' } });
      gsap.from('.filters', { y: 24, opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '.filters', start: 'top 90%' } });
      gsap.utils.toArray('.p-grid .card').forEach((card) => {
        gsap.from(card, { y: 28, opacity: 0, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: card, start: 'top 92%', toggleActions: 'play none none none' } });
      });
    }
  }

  // Load products from backend API and render dynamically
  async function loadFromAPI() {
    try {
      const res = await fetch('http://localhost:3000/api/products?limit=100');
      if (!res.ok) return;
      const data = await res.json();
      const items = data.products || [];
      if (!items.length) return;
      const mapCat = (c) => {
        if (!c || !c.name) return 'accessories';
        const catName = String(c.name).toLowerCase();
        if (catName.includes('phone')) return 'phones';
        if (catName.includes('computer') || catName.includes('laptop')) return 'computers';
        if (catName.includes('smart') && catName.includes('home')) return 'smarthome';
        if (catName.includes('gaming') || catName.includes('console')) return 'gaming';
        return 'accessories';
      };
      const stars = (r) => {
        const f = Math.max(0, Math.min(5, Math.round(r || 0)));
        return '★'.repeat(f) + '☆'.repeat(5 - f);
      };
      const cards = items.map(it => {
        const cat = mapCat(it.category);
        const price = Math.round((it.price || 0) * 100) / 100;
        const disc = it.discountPercentage || 0;
        const sale = disc > 0;
        const orig = sale ? Math.round(price / (1 - disc / 100)) : null;
        const img1 = it.thumbnail || (it.images && it.images[0] && it.images[0].url) || 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800&auto=format&fit=crop';
        const img2 = (it.images && it.images[1] && it.images[1].url) || img1;
        return `
          <article class="card" data-category="${cat}" data-price="${price}" data-rating="${it.rating?.average || 0}" data-sale="${sale}" data-product-id="${it._id}">
            ${sale ? `<div class="badge badge--sale">${Math.round(disc)}% OFF</div>` : ''}
            <div class="thumb">
              <img src="${img1}" alt="${it.title}"/>
              <img class="swap" src="${img2}" alt="${it.title} alt"/>
            </div>
            <h3>${it.title}</h3>
            <div class="stars">${stars(it.rating?.average || 0)}</div>
            <div class="price"><b>$${price}</b>${orig ? ` <del>$${orig}</del>` : ''}</div>
            <button class="btn btn--glass add" data-product-id="${it._id}">Add to Cart</button>
          </article>
        `;
      }).join('');
      grid.innerHTML = cards;
      // re-apply tilt and animations
      try {
        document.querySelectorAll('#p-grid .card').forEach(c => { if (typeof tiltify === 'function') tiltify(c); });
      } catch (_) { }
      if (window.gsap && window.ScrollTrigger) {
        gsap.utils.toArray('.p-grid .card').forEach((card) => {
          gsap.from(card, { y: 28, opacity: 0, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: card, start: 'top 92%', toggleActions: 'play none none none' } });
        });
      }
      // refresh filters and sort with new items
      if (ratingVal && ratingMin) ratingVal.textContent = `${ratingMin.value}+`;
      refresh(); sort();
    } catch (e) {
      console.warn('API fetch failed', e);
    }
  }


  function activeCats() { return catBoxes.filter(c => c.checked).map(c => c.value); }
  function num(v, fallback) { const n = parseFloat(v); return isNaN(n) ? fallback : n; }
  function matches(p) {
    const cats = activeCats();
    const catOk = cats.length === 0 || cats.includes(p.dataset.category);
    const pr = num(p.dataset.price, 0);
    const min = num(minI.value, 0), max = num(maxI.value, Infinity);
    const priceOk = pr >= min && pr <= max;
    const rMin = num(ratingMin.value, 0);
    const ratingOk = num(p.dataset.rating, 0) >= rMin;
    const saleOk = !saleOnly.checked || p.dataset.sale === 'true';
    const q = (searchInput?.value || '').trim().toLowerCase();
    const title = (p.querySelector('h3')?.textContent || '').toLowerCase();
    const searchOk = !q || title.includes(q);
    return catOk && priceOk && ratingOk && saleOk && searchOk;
  }
  function refresh() {
    const list = products();
    let visible = 0;
    list.forEach(p => {
      const ok = matches(p);
      p.style.display = ok ? 'block' : 'none';
      if (ok) visible++;
    });
    if (results) results.textContent = `${visible} product${visible === 1 ? '' : 's'}`;
    renderChips();
  }
  function renderChips() {
    if (!chips) return;
    const parts = [];
    activeCats().forEach(v => parts.push({ type: 'cat', label: v }));
    if (saleOnly.checked) parts.push({ type: 'sale', label: 'On Sale' });
    const rMin = num(ratingMin.value, 0); if (rMin > 0) parts.push({ type: 'rating', label: `${rMin}+ stars` });
    const min = minI.value; const max = maxI.value; if (min) parts.push({ type: 'min', label: `Min $${min}` }); if (max) parts.push({ type: 'max', label: `Max $${max}` });
    const q = (searchInput?.value || '').trim(); if (q) parts.push({ type: 'q', label: `“${q}”` });
    chips.innerHTML = parts.map(p => `<button class="chip" data-chip="${p.type}">${p.label} ×</button>`).join('');
    chips.querySelectorAll('[data-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.chip;
        if (t === 'sale') saleOnly.checked = false;
        else if (t === 'rating') ratingMin.value = 0;
        else if (t === 'min') minI.value = '';
        else if (t === 'max') maxI.value = '';
        else if (t === 'q' && searchInput) searchInput.value = '';
        else if (t === 'cat') {
          const label = btn.textContent.replace(' ×', '');
          const box = catBoxes.find(c => c.value === label);
          if (box) box.checked = false;
        }
        refresh();
      });
    });
  }
  function sort() {
    const mode = sortSel?.value || 'pop';
    const list = products().filter(p => p.style.display !== 'none');
    const keyPrice = p => num(p.dataset.price, 0);
    const keyRating = p => num(p.dataset.rating, 0);
    let sorted = [...list];
    if (mode === 'price-asc') sorted.sort((a, b) => keyPrice(a) - keyPrice(b));
    if (mode === 'price-desc') sorted.sort((a, b) => keyPrice(b) - keyPrice(a));
    if (mode === 'rating-desc') sorted.sort((a, b) => keyRating(b) - keyRating(a));
    // pop: keep original order
    sorted.forEach(el => grid.appendChild(el));
  }
  function wire() {
    [...catBoxes, saleOnly, ratingMin, minI, maxI].forEach(el => el && el.addEventListener('input', () => { ratingVal.textContent = `${ratingMin.value}+`; refresh(); sort(); }));
    sortSel?.addEventListener('change', () => sort());
    document.getElementById('clear')?.addEventListener('click', () => {
      catBoxes.forEach(c => c.checked = false); saleOnly.checked = false; ratingMin.value = 0; minI.value = ''; maxI.value = ''; if (searchInput) searchInput.value = ''; ratingVal.textContent = '0+'; refresh(); sort();
    });
    searchInput?.addEventListener('input', () => { refresh(); sort(); });
  }
  // init
  wire(); refresh(); sort(); loadFromAPI();
})();


// PDP: product details interactions
(function () {
  if (!document.body.classList.contains('product-page')) return;
  const main = document.getElementById('main-img');
  const thumbs = document.getElementById('thumbs');
  const color = document.getElementById('v-color');
  const size = document.getElementById('v-size');
  const qty = document.getElementById('qty');
  const qminus = document.getElementById('q-');
  const qplus = document.getElementById('q+');
  const titleEl = document.querySelector('.p-title');
  const priceEl = document.getElementById('p-price');

  // Hydrate from URL (?title=...&img=...)
  try {
    const p = new URLSearchParams(location.search);
    const t = p.get('title');
    if (t && titleEl) { titleEl.textContent = decodeURIComponent(t).replaceAll("+", " "); }
    const img = p.get('img');
    if (img && main) { main.src = decodeURIComponent(img); }
  } catch (_) { }

  // Thumbs click
  thumbs?.querySelectorAll('.thumb').forEach((th) => {
    th.addEventListener('click', () => {
      thumbs.querySelectorAll('.thumb').forEach(x => x.classList.remove('is-active'));
      th.classList.add('is-active');
      const src = th.querySelector('img')?.src; if (src && main) main.src = src.replace('w=600', 'w=1200');
      if (window.gsap) gsap.fromTo(main, { scale: .96, opacity: .9 }, { scale: 1, opacity: 1, duration: .35, ease: 'power2.out' });
    })
  });

  // Variant chips
  function setupChips(root) {
    root?.querySelectorAll('.v-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('.v-chip').forEach(x => x.classList.remove('is-active'));
        btn.classList.add('is-active');
      })
    });
  }
  setupChips(color); setupChips(size);

  // Qty stepper
  qminus?.addEventListener('click', () => { const v = Math.max(1, (parseInt(qty.value) || 1) - 1); qty.value = v; });
  qplus?.addEventListener('click', () => { const v = Math.max(1, (parseInt(qty.value) || 1) + 1); qty.value = v; });

  // Zoom/pan on main image
  const mainWrap = document.getElementById('media-main');
  function onZoomMove(e) {
    const r = mainWrap.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
    main.style.transformOrigin = `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`;
    main.style.transform = 'scale(1.15)';
  }
  function onZoomOut() { main.style.transform = ''; }
  mainWrap?.addEventListener('mousemove', onZoomMove);
  mainWrap?.addEventListener('mouseleave', onZoomOut);

  // Accordion
  document.querySelectorAll('#acc .acc-item .acc-head').forEach(h => {
    h.addEventListener('click', () => {
      h.parentElement.classList.toggle('is-open');
    })
  });

  // Sticky ATC animate on scroll
  if (window.ScrollTrigger && window.gsap) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from('.sticky-atc .bar', { y: 40, opacity: 0, paused: true });
    ScrollTrigger.create({
      trigger: '.summary', start: 'top top', end: 'bottom bottom',
      onEnter: () => gsap.to('.sticky-atc .bar', { y: 0, opacity: 1, duration: .3, ease: 'power2.out' }),
      onLeaveBack: () => gsap.to('.sticky-atc .bar', { y: 40, opacity: 0, duration: .25 })
    });
  }

  // Add to cart feedback
  document.getElementById('add')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    btn.textContent = 'Added ✓'; btn.disabled = true;
    setTimeout(() => { btn.textContent = 'Add to Cart'; btn.disabled = false; }, 1200);
  });

  // Share
  document.getElementById('share')?.addEventListener('click', async () => {
    try {
      const url = location.href;
      if (navigator.share) { await navigator.share({ title: titleEl?.textContent || 'Product', url }); }
      else { await navigator.clipboard.writeText(url); alert('Link copied!'); }
    } catch (_) { /* noop */ }
  });
})();

// Card deep-link: navigate to product.html when clicking a card (supports clicks on Add to Cart too)
(function () {
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const isAdd = !!e.target.closest('.add, #add');
    const title = (card.querySelector('h3')?.textContent || 'Product').trim();
    const img = card.querySelector('img')?.src || '';
    const params = new URLSearchParams({ title, img });
    const go = () => { location.href = `product.html?${params.toString()}`; };
    // If clicked Add to Cart, allow cart handler to run first, then navigate
    if (isAdd) { setTimeout(go, 150); } else { go(); }
  });
})();





// Assistant page chat logic
(function () {
  if (!document.body.classList.contains('assistant-page')) return;
  const chat = document.getElementById('chat');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const sugs = document.getElementById('sugs');
  const micBtn = document.getElementById('mic');

  function scrollToBottom() { chat.scrollTop = chat.scrollHeight; }

  function addMsg(role, html) {
    const wrap = document.createElement('div');
    wrap.className = 'msg ' + (role === 'user' ? 'msg--user' : 'msg--bot');
    const bubble = document.createElement('div');
    bubble.className = 'bubble'; bubble.innerHTML = html;
    wrap.appendChild(bubble); chat.appendChild(wrap);
    if (window.gsap) gsap.from(wrap, { y: 16, opacity: 0, duration: .35, ease: 'power2.out' });
    scrollToBottom();
    return bubble;
  }

  let typingEl = null;
  function showTyping() {
    if (typingEl) return;
    const wrap = document.createElement('div');
    wrap.className = 'msg msg--bot typing';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = '<span class="dots"><span></span><span></span><span></span></span>';
    wrap.appendChild(bubble); chat.appendChild(wrap); typingEl = wrap; scrollToBottom();
  }
  function hideTyping() { if (typingEl) { typingEl.remove(); typingEl = null; } }

  function productCards(items) {
    const cards = items.map(it => `
      <article class="card" data-title="${it.title}">
        <img src="${it.img}" alt="${it.title}" />
        <h3>${it.title}</h3>
        <div class="price"><b>${it.price}</b>${it.del ? ` <del>${it.del}</del>` : ''}</div>
        <button class="btn btn--glass add">Add to Cart</button>
      </article>`).join('');
    return `<div class="rich">${cards}</div>`;
  }

  function handleCardClicks(container) {
    container?.addEventListener('click', (e) => {
      const card = e.target.closest('.card');
      if (!card) return;
      if (e.target.closest('.add')) return;
      const title = card.querySelector('h3')?.textContent || 'Product';
      const img = card.querySelector('img')?.src || '';
      const params = new URLSearchParams({ title, img });
      location.href = `product.html?${params.toString()}`;
    });
  }

  async function replyFor(text) {
    const q = text.toLowerCase();

    if (q.includes('deal') || q.includes('offer') || q.includes('sale')) {
      try {
        const res = await fetch('http://localhost:3000/api/products?featured=true&limit=3');
        if (res.ok) {
          const data = await res.json();
          const products = data.products.map(p => ({
            title: p.title,
            img: p.thumbnail,
            price: `$${p.price}`,
            del: p.discountPercentage > 0 ? `$${Math.round(p.price / (1 - p.discountPercentage / 100))}` : null
          }));
          return {
            lead: "Here are some hot deals today:",
            rich: productCards(products)
          };
        }
      } catch (e) {
        console.warn('Failed to fetch deals:', e);
      }
    }

    if (q.includes('phone') || q.includes('headphone') || q.includes('audio')) {
      try {
        const res = await fetch('http://localhost:3000/api/products?limit=3');
        if (res.ok) {
          const data = await res.json();
          const products = data.products.map(p => ({
            title: p.title,
            img: p.thumbnail,
            price: `$${p.price}`,
            del: p.discountPercentage > 0 ? `$${Math.round(p.price / (1 - p.discountPercentage / 100))}` : null
          }));
          return {
            lead: "Top picks I think you'll love:",
            rich: productCards(products)
          };
        }
      } catch (e) {
        console.warn('Failed to fetch products:', e);
      }
    }

    if (q.includes('track') || q.includes('order')) {
      return { lead: "Sure, I can help you track an order. Please send your order number (e.g., #1234)." }
    }
    if (q.includes('return') || q.includes('refund')) {
      return { lead: "Our return policy: 30-day returns, free pickup for defective items. Need help creating a return?" }
    }
    if (q.includes('compare')) {
      return { lead: "Tell me the two products you want to compare (e.g., 'Flagship Phone Z vs Smartwatch X1')." }
    }
    if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
      return { lead: "Hello! Ask me for deals, recommendations, or order help." }
    }
    return { lead: "I can help you: find deals, recommend products by budget, compare items, or track orders. Try: 'Phones under $500' or 'Show me deals'." };
  }

  async function respond(text) {
    showTyping(); await new Promise(r => setTimeout(r, 500)); hideTyping();
    const r = replyFor(text);
    const bubble = addMsg('bot', r.lead);
    if (r.rich) {
      const rich = document.createElement('div');
      rich.innerHTML = r.rich;
      bubble.appendChild(rich.firstElementChild);
      handleCardClicks(bubble);
    }
  }

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (input.value || '').trim(); if (!val) return;
    addMsg('user', val); input.value = '';
    respond(val);
  });

  sugs?.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip'); if (!btn) return;
    const q = btn.getAttribute('data-q'); if (!q) return;
    input.value = q; form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  });

  // Voice input (optional)
  (function () {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { micBtn?.addEventListener('click', () => alert('Voice not supported in this browser')); return; }
    let rec = null, listening = false;
    function stop() { if (rec) { rec.stop(); } listening = false; micBtn.classList.remove('active'); }
    function start() {
      rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = false;
      listening = true; micBtn.classList.add('active');
      let final = '';
      rec.onresult = (ev) => {
        let t = ''; for (const res of ev.results) { t += res[0].transcript; if (res.isFinal) final = t; }
        input.value = t;
      };
      rec.onend = () => { listening = false; micBtn.classList.remove('active'); if ((input.value || '').trim()) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); };
      rec.onerror = () => stop();
      rec.start();
    }
    micBtn?.addEventListener('click', () => listening ? stop() : start());
  })();
})();


// Cart: core helpers and global handlers
(function () {
  const KEY = 'cart';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const toNum = v => Number(String(v).replace(/[^0-9.\-]/g, '')) || 0;
  const fmt = n => `$${(Math.round(n * 100) / 100).toFixed(2)}`;

  function get() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
  function set(items) { localStorage.setItem(KEY, JSON.stringify(items)); badge(); }
  function badge() { $$('.btn-icon[aria-label="Cart"] .badge').forEach(b => b.textContent = String(get().reduce((s, i) => s + i.qty, 0))); }
  badge();

  function add(item) {
    const cart = get();
    const id = item.id || item.productId || (item.title || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const idx = cart.findIndex(x => x.id === id && x.price === item.price);
    if (idx > -1) cart[idx].qty += item.qty || 1; else cart.push({
      id,
      productId: item.productId || id,
      title: item.title,
      price: item.price,
      img: item.img,
      qty: item.qty || 1
    });
    set(cart);
  }

  // Hook: Add buttons on all pages
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.add, #add'); if (!btn) return;

    // Get product ID from button or card
    const productId = btn.dataset.productId || e.target.closest('.card')?.dataset.productId;

    // Try product page elements first
    let title = $('.p-title')?.textContent?.trim();
    let price = toNum($('#p-price')?.textContent);
    let img = $('#main-img')?.src;

    if (!title) { // fallback to card
      const card = e.target.closest('.card');
      title = card?.querySelector('h3')?.textContent?.trim() || 'Product';
      price = toNum(card?.querySelector('.price b')?.textContent);
      img = card?.querySelector('img')?.src;
    }

    add({
      productId: productId || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title,
      price,
      img,
      qty: 1
    });
  });

  // Cart page rendering
  if (document.body.classList.contains('cart-page')) {
    const list = $('#cart-list');
    const subEl = $('#subTotal'), taxEl = $('#tax'), shipEl = $('#ship'), grandEl = $('#grand');
    const promoIn = $('#promo'); const applyBtn = $('#apply');
    let discount = 0;

    function totals() {
      const items = get();
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const ship = subtotal > 200 || subtotal === 0 ? 0 : 8;
      const tax = +(subtotal * 0.1).toFixed(2);
      const total = Math.max(0, subtotal + ship + tax - discount);
      subEl.textContent = fmt(subtotal);
      shipEl.textContent = ship === 0 ? 'Free' : fmt(ship);
      taxEl.textContent = fmt(tax);
      grandEl.textContent = fmt(total);
    }

    function row(it) {
      const el = document.createElement('div'); el.className = 'cart-row';
      el.innerHTML = `
        <div class="cart-thumb"><img src="${it.img || ''}" alt="${it.title}"/></div>
        <div class="cart-title">${it.title}</div>
        <div class="cart-price">${fmt(it.price)}</div>
        <div class="qty-mini">
          <button class="q-">-</button>
          <input class="qv" type="number" min="1" value="${it.qty}">
          <button class="q+">+</button>
        </div>
        <div class="cart-line">${fmt(it.price * it.qty)}</div>
        <button class="rm">Remove</button>
      `;
      // interactions
      const qv = el.querySelector('.qv');
      el.querySelector('.q-').addEventListener('click', () => { qv.value = Math.max(1, (+qv.value || 1) - 1); qv.dispatchEvent(new Event('change')); });
      el.querySelector('.q+').addEventListener('click', () => { qv.value = Math.max(1, (+qv.value || 1) + 1); qv.dispatchEvent(new Event('change')); });
      qv.addEventListener('change', () => {
        const cart = get(); const i = cart.findIndex(x => x.id === it.id && x.price === it.price);
        if (i > -1) { cart[i].qty = Math.max(1, +qv.value || 1); set(cart); render(); }
      });
      el.querySelector('.rm').addEventListener('click', () => {
        const cart = get().filter(x => !(x.id === it.id && x.price === it.price)); set(cart); render();
      });
      return el;
    }

    function render() {
      const items = get();
      list.innerHTML = '';
      if (!items.length) { list.innerHTML = '<div class="empty">Your cart is empty. <a class="link" href="shop.html">Continue shopping</a></div>'; totals(); return; }
      items.forEach(i => list.appendChild(row(i)));
      if (window.gsap) gsap.from(list.children, { y: 12, opacity: 0, stagger: 0.05, duration: .35, ease: 'power2.out' });
      totals();
    }

    applyBtn?.addEventListener('click', () => {
      const code = (promoIn.value || '').trim().toUpperCase();
      const items = get(); const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      if (code === 'SAVE10') { discount = +(subtotal * 0.10).toFixed(2); }
      else if (code === 'FREESHIP') { discount = 8; }
      else { discount = 0; alert('Invalid code'); }
      totals();
    });

    $('#checkout')?.addEventListener('click', () => {
      location.href = 'checkout.html';
    });

    render();
  }
})();


// Checkout page logic
(function () {
  if (!document.body.classList.contains('checkout-page')) return;
  const KEY = 'cart';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const fmt = n => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
  function set(items) { localStorage.setItem(KEY, JSON.stringify(items)); }

  const itemsWrap = $('#co-items');
  const subEl = $('#co-sub');
  const shipCostEl = $('#co-shipcost');
  const taxEl = $('#co-tax');
  const totalEl = $('#co-total');
  const promoIn = $('#co-promo');
  const promoBtn = $('#co-apply');
  const placeBtn = $('#co-place');
  const toast = $('#co-toast');

  let discount = 0;

  function shippingCost(subtotal) {
    const mode = (document.querySelector('input[name="ship"]:checked')?.value) || 'standard';
    if (mode === 'express') return 18;
    return subtotal > 200 || subtotal === 0 ? 0 : 8;
  }

  function renderItems() {
    const items = get();
    itemsWrap.innerHTML = '';
    if (!items.length) { itemsWrap.innerHTML = '<div class="muted">No items. <a class="link" href="shop.html">Continue shopping</a></div>'; placeBtn.disabled = true; return; }
    placeBtn.disabled = false;
    items.forEach(it => {
      const row = document.createElement('div'); row.className = 'it';
      row.innerHTML = `<img src="${it.img || ''}" alt="${it.title}"><div><b>${it.title}</b><div class="muted">Qty: ${it.qty}</div></div><div><b>${fmt(it.price * it.qty)}</b></div>`;
      itemsWrap.appendChild(row);
    });
  }

  function totals() {
    const items = get();
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const ship = shippingCost(subtotal);
    const tax = +(subtotal * 0.1).toFixed(2);
    const total = Math.max(0, subtotal + ship + tax - discount);
    subEl.textContent = fmt(subtotal);
    shipCostEl.textContent = ship === 0 ? 'Free' : fmt(ship);
    taxEl.textContent = fmt(tax);
    totalEl.textContent = fmt(total);
  }

  function applyPromo() {
    const code = (promoIn.value || '').trim().toUpperCase();
    const items = get(); const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    if (code === 'SAVE10') { discount = +(subtotal * 0.10).toFixed(2); }
    else if (code === 'FREESHIP') { discount = 8; }
    else { discount = 0; alert('Invalid code'); }
    totals();
  }

  promoBtn?.addEventListener('click', applyPromo);
  $$('input[name="ship"]').forEach(r => r.addEventListener('change', totals));

  // Payment UI toggle
  function toggleCard() {
    const v = (document.querySelector('input[name="pay"]:checked')?.value) || 'card';
    $('#card-fields').style.display = v === 'card' ? 'grid' : 'none';
  }
  $$('input[name="pay"]').forEach(r => r.addEventListener('change', toggleCard));
  toggleCard();

  // Place order
  placeBtn?.addEventListener('click', async () => {
    // minimal validation
    const need = ['#co-email', '#co-name', '#co-addr1', '#co-city', '#co-postal'];
    for (const sel of need) { if (!$(sel)?.value?.trim()) { alert('Please complete your shipping details.'); return; } }
    if (!$('#co-terms')?.checked) { alert('Please agree to the Terms to continue.'); return; }
    if ((document.querySelector('input[name="pay"]:checked')?.value) === 'card') {
      if (!$('#co-card')?.value || !$('#co-exp')?.value || !$('#co-cvv')?.value) { alert('Please fill your card details.'); return; }
    }

    let ok = false, orderId = '';
    try {
      const items = get();
      const payload = {
        items: items.map(item => ({
          product: item.productId || item.id,
          quantity: item.qty
        })),
        shippingAddress: {
          name: $('#co-name')?.value?.trim(),
          street: $('#co-addr1')?.value?.trim(),
          city: $('#co-city')?.value?.trim(),
          state: $('#co-country')?.value?.trim(),
          zipCode: $('#co-postal')?.value?.trim(),
          country: $('#co-country')?.value?.trim(),
          phone: $('#co-phone')?.value?.trim()
        },
        paymentMethod: (document.querySelector('input[name="pay"]:checked')?.value) || 'card',
        notes: ''
      };

      // Get auth token
      const token = localStorage.getItem('auth.token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('http://localhost:3000/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        ok = true;
        orderId = data.order?.orderNumber || data.order?.id || '';
      } else {
        const errorData = await res.json();
        alert(`Order failed: ${errorData.message || 'Unknown error'}`);
        return;
      }
    } catch (error) {
      console.error('Order error:', error);
      alert('Order failed. Please try again.');
      return;
    }

    if (!orderId) orderId = 'ORD-' + (Date.now().toString().slice(-6));
    toast.textContent = ok ? `Order ${orderId} placed successfully! Redirecting…` : `Order ${orderId} placed (offline demo). Redirecting…`;
    toast.style.display = 'block';
    if (window.gsap) gsap.fromTo(toast, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .35, ease: 'power2.out' });
    // clear cart and redirect
    set([]);
    setTimeout(() => { location.href = 'index.html'; }, 1400);
  });

  // init
  renderItems(); totals();
})();


// Dashboard page logic
(function () {
  if (!document.body.classList.contains('dashboard-page')) return;
  const $ = s => document.querySelector(s); const $$ = s => Array.from(document.querySelectorAll(s));
  const fmt = n => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
  const ST_ADDR = 'user.address'; const ST_SET = 'user.settings';
  // Load orders from API
  let orders = [];
  async function loadUserOrders() {
    try {
      const token = localStorage.getItem('auth.token');
      if (!token) return;

      const res = await fetch('http://localhost:3000/api/orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        orders = data.orders || [];
        localStorage.setItem('user.orders', JSON.stringify(orders));
      }
    } catch (e) {
      console.warn('Failed to load orders:', e);
      // Fallback to localStorage
      orders = JSON.parse(localStorage.getItem('user.orders') || '[]');
    }
  }

  // Initialize orders
  loadUserOrders();

  // Sidebar routing
  const views = $$('#dash-views [data-view]');
  const menu = $('#dash-menu');
  function activate(name) {
    views.forEach(v => v.hidden = v.getAttribute('data-view') !== name);
    $$('#dash-menu a').forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + name));
    if (window.gsap) { gsap.from($(`#dash-views [data-view="${name}"]`), { y: 10, opacity: 0, duration: .35, ease: 'power2.out' }); }
  }
  function route() {
    const h = (location.hash || '#overview').replace('#', '');
    if (h === 'logout') { localStorage.removeItem(ST_ADDR); localStorage.removeItem(ST_SET); alert('You have been logged out (demo).'); location.href = 'index.html'; return; }
    activate(h);
    if (h === 'overview') renderOverview();
    if (h === 'orders') renderOrders('#od-list');
    if (h === 'addresses') hydrateAddress();
    if (h === 'settings') hydrateSettings();
    if (h === 'wishlist') renderWishlist();
    if (h === 'payments') hydratePayments();
    if (h === 'security') hydrateSecurity();
  }
  window.addEventListener('hashchange', route);
  menu.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; /* default hash nav */ });

  // Overview
  function renderOverview() {
    $('#st-orders').textContent = String(orders.length);
    const pending = orders.filter(o => /processing/i.test(o.status)).length;
    $('#st-pending').textContent = String(pending);
    $('#st-wishlist').textContent = String(JSON.parse(localStorage.getItem('wishlist') || '[]').length || 0);
    const wrap = $('#ov-recent'); wrap.innerHTML = '';
    const recent = orders.slice(0, 2);
    recent.forEach(o => wrap.appendChild(orderCard(o)));
  }

  function orderCard(o) {
    const el = document.createElement('div'); el.className = 'order';
    el.innerHTML = `<div class="top"><div><b>${o.id}</b> <span class="muted">${o.date}</span></div><span class="chip">${o.status}</span></div>
    <div class="items">${o.items.map(i => `<img src="${i.img}" alt="${i.t}" width="40" height="40" style="border-radius:8px;border:1px solid var(--stroke);object-fit:cover">`).join('')}</div>
    <div class="top"><div class="muted">Total</div><b>${fmt(o.total)}</b></div>
    <div class="actions"><button class="btn btn--glass view">View details</button></div>`;
    el.querySelector('.view')?.addEventListener('click', (ev) => { ev.preventDefault(); openOrder(o); });
    return el;
  }
  function renderOrders(sel) { const list = $(sel); list.innerHTML = ''; orders.forEach(o => list.appendChild(orderCard(o))); }

  // Addresses
  function hydrateAddress() {
    const a = JSON.parse(localStorage.getItem(ST_ADDR) || '{}');
    $('#ad-name').value = a.name || ''; $('#ad-phone').value = a.phone || '';
    $('#ad-line1').value = a.line1 || ''; $('#ad-line2').value = a.line2 || '';
    $('#ad-city').value = a.city || ''; $('#ad-country').value = a.country || '';
  }
  $('#ad-save')?.addEventListener('click', () => {
    const a = { name: $('#ad-name').value, phone: $('#ad-phone').value, line1: $('#ad-line1').value, line2: $('#ad-line2').value, city: $('#ad-city').value, country: $('#ad-country').value };
    localStorage.setItem(ST_ADDR, JSON.stringify(a));
    alert('Address saved.');
  });

  // Settings
  function hydrateSettings() {
    const s = JSON.parse(localStorage.getItem(ST_SET) || '{}');
    $('#s-news').checked = !!s.news; $('#s-sms').checked = !!s.sms;
  }

  // Wishlist
  function renderWishlist() {
    const wrap = document.querySelector('#wl-list'); if (!wrap) return;
    const items = JSON.parse(localStorage.getItem('wishlist') || '[]');
    wrap.innerHTML = '';
    if (!items.length) { wrap.innerHTML = '<div class="muted">Your wishlist is empty. <a class="link" href="shop.html">Browse products</a></div>'; return; }
    items.forEach((it, idx) => {
      const row = document.createElement('div'); row.className = 'card-like';
      row.innerHTML = `<img src="${it.img || ''}" alt="${it.title || 'Item'}">
        <div style="flex:1"><b>${it.title || 'Item'}</b><div class="muted">${it.price ? '$' + it.price : ''}</div></div>
        <button class="btn btn--ghost wl-remove" data-i="${idx}">Remove</button>`;
      row.querySelector('.wl-remove').addEventListener('click', () => {
        const cur = JSON.parse(localStorage.getItem('wishlist') || '[]'); cur.splice(idx, 1); localStorage.setItem('wishlist', JSON.stringify(cur)); renderWishlist();
      });
      wrap.appendChild(row);
    });
  }

  // Payments
  const ST_CARDS = 'user.cards';
  function hydratePayments() {
    const list = document.querySelector('#pm-list'); if (!list) return;
    const cards = JSON.parse(localStorage.getItem(ST_CARDS) || '[]');
    list.innerHTML = '';
    if (!cards.length) { list.innerHTML = '<div class="muted">No saved cards.</div>'; }
    cards.forEach(c => {
      const row = document.createElement('div'); row.className = 'card-like';
      row.innerHTML = `<div style="width:44px;height:32px;border-radius:8px;border:1px solid var(--stroke);display:grid;place-items:center;background:var(--glass)">${c.brand || 'CARD'}</div>
        <div style="flex:1"><b>•••• ${c.last4}</b><div class="muted">Exp ${c.exp || ''}</div></div>
        <button class="btn btn--ghost pm-del" data-id="${c.id}">Remove</button>`;
      row.querySelector('.pm-del').addEventListener('click', () => {
        const cur = JSON.parse(localStorage.getItem(ST_CARDS) || '[]').filter(x => x.id !== c.id);
        localStorage.setItem(ST_CARDS, JSON.stringify(cur)); hydratePayments();
      });
      list.appendChild(row);
    });
  }
  document.querySelector('#pm-save')?.addEventListener('click', () => {
    const name = document.querySelector('#pm-name')?.value?.trim();
    const num = (document.querySelector('#pm-number')?.value || '').replace(/\D/g, '');
    const exp = document.querySelector('#pm-exp')?.value?.trim();
    const cvv = (document.querySelector('#pm-cvv')?.value || '').trim();
    if (!name || num.length < 12 || !exp || cvv.length < 3) { alert('Please fill valid card details.'); return; }
    const brand = num.startsWith('4') ? 'VISA' : num.startsWith('5') ? 'MC' : num.startsWith('3') ? 'AMEX' : 'CARD';
    const card = { id: 'card-' + Date.now(), name, last4: num.slice(-4), exp, brand };
    const cur = JSON.parse(localStorage.getItem(ST_CARDS) || '[]'); cur.push(card);
    localStorage.setItem(ST_CARDS, JSON.stringify(cur));
    document.querySelector('#pm-number').value = ''; document.querySelector('#pm-exp').value = ''; document.querySelector('#pm-cvv').value = '';
    hydratePayments(); alert('Card saved.');
  });

  // Security
  const ST_SEC = 'user.security';
  function hydrateSecurity() {
    const s = JSON.parse(localStorage.getItem(ST_SEC) || '{}');
    const chk = document.querySelector('#sec-2fa'); if (chk) chk.checked = !!s.twofa;
  }
  document.querySelector('#sec-save')?.addEventListener('click', () => {
    const p1 = document.querySelector('#sec-pass1')?.value || '';
    const p2 = document.querySelector('#sec-pass2')?.value || '';
    if (p1 || p2) { if (p1.length < 6 || p1 !== p2) { alert('Passwords must match and be at least 6 chars.'); return; } }
    const twofa = !!document.querySelector('#sec-2fa')?.checked;
    localStorage.setItem(ST_SEC, JSON.stringify({ twofa }));
    alert('Security settings updated.');
    document.querySelector('#sec-pass1').value = ''; document.querySelector('#sec-pass2').value = '';
  });

  // Orders modal
  function openOrder(o) {
    const m = document.querySelector('#od-modal'); if (!m) return;
    m.hidden = false;
    document.querySelector('#odm-id').textContent = o.id;
    document.querySelector('#odm-meta').textContent = `${o.date} · ${o.status} · Total ${fmt(o.total)}`;
    const items = document.querySelector('#odm-items'); items.innerHTML = '';
    o.items.forEach(i => {
      const row = document.createElement('div'); row.className = 'card-like';
      row.innerHTML = `<img src="${i.img}" alt="${i.t}"><div style="flex:1"><b>${i.t}</b></div>`;
      items.appendChild(row);
    });
    if (window.gsap) gsap.fromTo('.modal__content', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .3, ease: 'power2.out' });
  }
  (function () {
    const m = document.querySelector('#od-modal'); if (!m) return;
    const hide = () => { m.hidden = true; };
    m.querySelector('.modal__backdrop')?.addEventListener('click', hide);
    m.querySelector('.modal__close')?.addEventListener('click', hide);
    m.querySelector('.modal__close2')?.addEventListener('click', hide);
  })();




  // Fake user header info
  (function () {
    const addr = JSON.parse(localStorage.getItem(ST_ADDR) || '{}');
    $('#u-name').textContent = addr.name ? `Hi, ${addr.name.split(' ')[0]}!` : 'Welcome back!';
    $('#u-email').textContent = 'user@example.com';
  })();

  // init
  route();
})();


// Admin page logic
(function () {
  if (!document.body.classList.contains('admin-page')) return;
  const $ = s => document.querySelector(s); const $$ = s => Array.from(document.querySelectorAll(s));
  const fmt = n => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
  // Load orders from API
  let orders = [];
  async function loadAdminOrders() {
    try {
      const token = localStorage.getItem('auth.token');
      if (!token) return;

      const res = await fetch('http://localhost:3000/api/orders/admin/all', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        orders = data.orders || [];
        localStorage.setItem('admin.orders', JSON.stringify(orders));
      }
    } catch (e) {
      console.warn('Failed to load admin orders:', e);
      // Fallback to localStorage
      orders = JSON.parse(localStorage.getItem('admin.orders') || '[]');
    }
  }

  // Initialize orders
  loadAdminOrders();
  // KPIs
  function updateKPIs(series) {
    const revenue = series.reduce((a, b) => a + b, 0);
    const ordersCount = Math.max(orders.length, Math.round(series.length * 0.6));
    const aov = ordersCount ? revenue / ordersCount : 0;
    const conv = 2.4 + Math.random() * 0.6; // demo
    $('#k-rev').textContent = fmt(revenue);
    $('#k-ord').textContent = String(ordersCount);
    $('#k-aov').textContent = fmt(aov);
    $('#k-cvr').textContent = `${conv.toFixed(1)}%`;
    $('#k-rev-ch').textContent = '+5.8% vs prev';
    $('#k-ord-ch').textContent = '+3.1% vs prev';
    $('#k-aov-ch').textContent = '+2.2% vs prev';
    $('#k-cvr-ch').textContent = '+0.3pt vs prev';
  }
  // Charts
  let chSales, chTraffic, chCats, chDev, chReg;
  function makeSales(range) {
    const len = range === 365 ? 52 : range === 90 ? 13 : range === 30 ? 10 : 7;
    const labels = Array.from({ length: len }, (_, i) => `W${i + 1}`);
    const data = Array.from({ length: len }, () => Math.round(400 + Math.random() * 800));
    if (typeof Chart === 'undefined') { updateKPIs(data); return; }
    if (chSales) {
      chSales.data.labels = labels;
      chSales.data.datasets[0].data = data;
      chSales.update();
    } else {
      chSales = new Chart($('#ch-sales'), {
        type: 'line',
        data: {
          labels: labels,
          datasets: [{
            label: 'Sales',
            data: data,
            borderColor: '#22d3ee',
            backgroundColor: 'rgba(34,211,238,.15)',
            fill: true,
            tension: 0.35
          }]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: 'rgba(255,255,255,.06)' } },
            y: { grid: { color: 'rgba(255,255,255,.06)' } }
          }
        }
      });
    }
    updateKPIs(data);
  }
  function makeTraffic() {
    const data = [45, 28, 18, 9];
    if (typeof Chart === 'undefined') return;
    chTraffic = new Chart($('#ch-traffic'), {
      type: 'doughnut',
      data: {
        labels: ['Organic', 'Paid', 'Social', 'Referral'],
        datasets: [{
          data: data,
          backgroundColor: ['#22d3ee', '#7c3aed', '#14f195', '#f59e0b']
        }]
      },
      options: { plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1' } } } }
    });
  }
  function makeCats() {
    const labels = ['Laptops', 'Audio', 'Watches', 'Accessories', 'Gaming'];
    const data = labels.map(() => Math.round(40 + Math.random() * 120));
    if (typeof Chart === 'undefined') return;
    chCats = new Chart($('#ch-cats'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: '#7c3aed'
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: 'rgba(255,255,255,.06)' } }
        }
      }
    });
  }
  function makeDev() {
    if (typeof Chart === 'undefined') return;
    chDev = new Chart($('#ch-dev'), {
      type: 'doughnut',
      data: {
        labels: ['Mobile', 'Desktop', 'Tablet'],
        datasets: [{
          data: [62, 30, 8],
          backgroundColor: ['#22d3ee', '#7c3aed', '#14f195']
        }]
      },
      options: { plugins: { legend: { position: 'bottom' } } }
    });
  }
  function makeReg() {
    const labels = ['US', 'EU', 'MENA', 'APAC', 'LATAM'];
    const data = [38, 26, 12, 18, 6];
    if (typeof Chart === 'undefined') return;
    chReg = new Chart($('#ch-reg'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: '#22d3ee'
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        indexAxis: 'y',
        scales: {
          x: { grid: { color: 'rgba(255,255,255,.06)' } },
          y: { grid: { display: false } }
        }
      }
    });
  }
  // Orders table
  function renderOrders() {
    const tb = $('#adm-orders tbody'); tb.innerHTML = '';
    orders.slice(0, 10).forEach(o => {
      const tr = document.createElement('tr');
      const name = 'Customer ' + o.id.slice(-3);
      tr.innerHTML = `<td>${o.id}</td><td>${o.date}</td><td>${name}</td><td>${fmt(o.total)}</td><td><span class="tag">${o.status}</span></td>`;
      tb.appendChild(tr);
    });
  }
  // Export
  $('#export')?.addEventListener('click', () => {
    const rows = [["ID", "Date", "Customer", "Total", "Status"], ...orders.map(o => [o.id, o.date, 'Customer ' + o.id.slice(-3), o.total, o.status])];
    const csv = rows.map(r => r.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'orders.csv'; a.click(); URL.revokeObjectURL(url);
  });
  // Range chips
  $$('.chip[data-range]').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip[data-range]').forEach(x => x.classList.toggle('is-active', x === ch));
    const r = parseInt(ch.getAttribute('data-range') || '7', 10); makeSales(r);
  }));

  // Init
  makeSales(7); makeTraffic(); makeCats(); makeDev(); makeReg(); renderOrders();
  if (window.gsap) { gsap.utils.toArray('.reveal').forEach(el => gsap.from(el, { y: 16, opacity: 0, duration: .4, stagger: .05, scrollTrigger: { trigger: el, start: 'top 85%' } })); }
  $('#y').textContent = new Date().getFullYear();
})();
