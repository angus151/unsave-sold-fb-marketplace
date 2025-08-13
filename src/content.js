// content.js
(async () => {
  // ----------- helpers -----------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wantLabels = [
    'unsave',
    'remove from saved',
    'remove from saved items',
    'remove from favourites',
    'remove from favorites',
    'remove from your saved',
  ];

  function norm(s) { return (s || '').trim().toLowerCase(); }
  function textMatchesWanted(el) {
    const t = norm(el.textContent);
    const al = norm(el.getAttribute?.('aria-label'));
    return wantLabels.some(w => t.includes(w) || al.includes(w));
  }

  // Realistic click: aim at the element's center and dispatch pointer/mouse/click, with elementFromPoint guard
  function humanClick(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    const x = Math.max(r.left + 2, Math.min(r.right - 2, r.left + r.width / 2));
    const y = Math.max(r.top + 2, Math.min(r.bottom - 2, r.top + r.height / 2));
    const topEl = document.elementFromPoint(x, y);
    const target = topEl && el.contains(topEl) ? topEl : el;

    const opts = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window };
    try {
      target.dispatchEvent(new PointerEvent('pointerover', opts));
      target.dispatchEvent(new PointerEvent('pointerdown', opts));
      target.dispatchEvent(new MouseEvent('mousedown', opts));
      target.dispatchEvent(new PointerEvent('pointerup', opts));
      target.dispatchEvent(new MouseEvent('mouseup', opts));
      target.dispatchEvent(new MouseEvent('click', opts));
      return true;
    } catch {
      try { el.click?.(); return true; } catch { return false; }
    }
  }

  function toastUI() {
    let wrap = document.getElementById('__fb_unsave_ctrl');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = '__fb_unsave_ctrl';
      Object.assign(wrap.style, {
        position: 'fixed', right: '12px', bottom: '12px', zIndex: 2147483647,
        padding: '10px 12px', background: 'rgba(0,0,0,.8)', color: '#fff',
        borderRadius: '10px', font: '13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        boxShadow: '0 6px 16px rgba(0,0,0,.35)', display: 'flex', gap: '8px', alignItems: 'center'
      });
      wrap.innerHTML = `
        <span id="__fb_unsave_msg">Unsave Sold: ready…</span>
        <button id="__fb_unsave_stop" style="appearance:none;border:0;border-radius:8px;padding:6px 10px;background:#e74c3c;color:#fff;cursor:pointer">Stop</button>
      `;
      document.body.appendChild(wrap);
    }
    return {
      set(msg) { const s = document.getElementById('__fb_unsave_msg'); if (s) s.textContent = msg; },
      onStop(fn) { const b = document.getElementById('__fb_unsave_stop'); b?.addEventListener('click', fn, { once: true }); },
      remove() { wrap.remove(); }
    };
  }

  // Find the “card” for a SOLD label: ancestor that has a "More" or "Add to Collection" button
  function findCardFrom(el) {
    let n = el;
    for (let i = 0; i < 18 && n; i++) {
      if (n.querySelector?.('[role="button"][aria-label="More"], [role="button"][aria-label="Add to Collection"]')) return n;
      n = n.parentElement;
    }
    return null;
  }

  // After clicking "More", pick the NEAREST visible menu to the "More" button
  function getNearestOpenMenuTo(anchorEl) {
    const anchorRect = anchorEl.getBoundingClientRect();
    const ax = anchorRect.left + anchorRect.width / 2;
    const ay = anchorRect.top + anchorRect.height / 2;

    // Candidates: role="menu" (like your snippet), plus common FB portal roots
    const menus = Array.from(document.querySelectorAll('[role="menu"], [aria-label="More options"][role="menu"]'))
      .filter(m => m.offsetParent !== null || m.getClientRects().length);

    let best = null, bestD = Infinity;
    for (const m of menus) {
      const r = m.getBoundingClientRect();
      const mx = r.left + r.width / 2;
      const my = r.top + r.height / 2;
      const d = Math.hypot(mx - ax, my - ay);
      if (d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  async function openMoreMenu(card) {
    const moreBtn = card.querySelector('[role="button"][aria-label="More"]');
    if (!moreBtn) return null;
    humanClick(moreBtn) || moreBtn.click?.();

    // wait for a menu to appear and stabilize near the button
    for (let i = 0; i < 25; i++) {
      const menu = getNearestOpenMenuTo(moreBtn);
      if (menu) return menu;
      await sleep(100);
    }
    return null;
  }

  function findUnsaveInMenu(menu) {
    // Limit search strictly to this menu subtree
    const items = menu.querySelectorAll('[role="menuitem"], [role="option"], [role="button"], a[role="link"]');
    for (const el of items) {
      if (textMatchesWanted(el)) return el;
      // Some menus wrap text deeper:
      const sub = Array.from(el.querySelectorAll('*')).find(child => textMatchesWanted(child));
      if (sub) return el;
    }
    // Fallback: any descendant that matches
    const any = Array.from(menu.querySelectorAll('*')).find(textMatchesWanted);
    return any || null;
  }

  // SOLD detection
  function isSoldNode(el) { return /\bsold\b/i.test(el.textContent || ''); }
  function findSoldLabelsInViewport() {
    // Narrow search space: only visible text containers
    const sel = 'span, div, a, strong';
    return Array.from(document.querySelectorAll(sel)).filter(isSoldNode);
  }

  // Direct toggle fallback (rare on Saved)
  function tryDirectToggle(card) {
    const cand = card.querySelectorAll('a, button, div[role="button"], span[role="button"]');
    for (const el of cand) {
      if (textMatchesWanted(el) || /\bsaved\b/i.test(el.textContent || '') || /\bsaved\b/i.test(el.getAttribute?.('aria-label') || '')) {
        if (humanClick(el)) return true;
      }
    }
    return false;
  }

  async function autoScroll() {
    window.scrollBy({ top: Math.max(500, window.innerHeight * 0.9), behavior: 'instant' });
    await sleep(700 + Math.random() * 400);
  }

  // ----------- controller UI & cancel -----------
  let cancelled = false;
  const ui = toastUI();
  ui.onStop(() => { cancelled = true; ui.set('Unsave Sold: stopping…'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cancelled = true; ui.set('Unsave Sold: stopping…'); }}, { once: false });

  // ----------- main loop -----------
  let processed = 0, dry = 0;
  const MAX_DRY = 10, MAX_TOTAL = 400;
  const seen = new WeakSet();

  ui.set('Unsave Sold: running… Press Esc or Stop to end.');

  while (!cancelled && processed < MAX_TOTAL && dry < MAX_DRY) {
    let foundThisPass = 0;

    const solds = findSoldLabelsInViewport();
    for (const lbl of solds) {
      if (cancelled) break;
      const card = findCardFrom(lbl);
      if (!card || seen.has(card)) continue;

      // 1) Try any direct toggle we can find
      let did = tryDirectToggle(card);

      // 2) Otherwise: More → menu near button → Unsave
      if (!did) {
        const menu = await openMoreMenu(card);
        if (menu) {
          const unsaveItem = findUnsaveInMenu(menu);
          if (unsaveItem) {
            did = humanClick(unsaveItem) || unsaveItem.click?.();
            await sleep(800);
          }
        }
      }

      if (did) {
        processed++; foundThisPass++;
        ui.set(`Unsave Sold: removed ${processed} — Press Esc/Stop to end`);
        seen.add(card);
        await sleep(500 + Math.random()*400);
      }
    }

    if (cancelled) break;

    if (foundThisPass === 0) {
      dry++;
      await autoScroll();
    } else {
      dry = 0;
    }
  }

  ui.set(`Unsave Sold: complete — removed ${processed}.`);
  // Auto-hide after a few seconds unless user cancelled
  setTimeout(() => { try { ui.remove(); } catch {} }, 3000);
})();
