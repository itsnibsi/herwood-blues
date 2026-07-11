import "./styles/main.css";

import {
  AREAS,
  AREA_ORDER,
  UPGRADES,
  RECRUITS,
  GameEngine,
} from './game';
import { buildReceiptView, buildCartView, buildAreaView, formatEuro } from './ui';
import { renderScene } from './ui/scenes';

// Types for our elements
let engine: GameEngine;
let renderInterval: number | null = null;

const els = {
  loading: document.getElementById('loadingVeil') as HTMLDivElement,
  app: document.getElementById('app') as HTMLDivElement,
  areaHeading: document.getElementById('areaHeading') as HTMLElement,
  areaDesc: document.getElementById('areaDesc') as HTMLElement,
  areaTabs: document.getElementById('areaTabs') as HTMLDivElement,
  sceneBox: document.getElementById('sceneBox') as HTMLDivElement,
  cartStatus: document.getElementById('cartStatus') as HTMLDivElement,
  signBubble: document.getElementById('signBubble') as HTMLDivElement,
  actionsRow: document.getElementById('actionsRow') as HTMLDivElement,
  tabsNav: document.getElementById('tabsNav') as HTMLElement,
  tabContent: document.getElementById('tabContent') as HTMLElement,
  // receipt
  rMoney: document.getElementById('rMoney') as HTMLElement,
  rBeers: document.getElementById('rBeers') as HTMLElement,
  rTupakat: document.getElementById('rTupakat') as HTMLElement,
  rDrunk: document.getElementById('rDrunk') as HTMLElement,
  rLifetime: document.getElementById('rLifetime') as HTMLElement,
  rMult: document.getElementById('rMult') as HTMLElement,
  // maine
  maineBarFill: document.querySelector('.maine-bar-fill') as HTMLDivElement,
  maineNum: document.getElementById('maineNum') as HTMLElement,
};

function showApp() {
  if (els.loading) els.loading.style.display = 'none';
  if (els.app) els.app.style.display = 'flex';
}

function hideApp() {
  if (els.loading) els.loading.style.display = 'flex';
  if (els.app) els.app.style.display = 'none';
}

function renderReceipt() {
  const view = buildReceiptView(engine.getState());
  if (els.rMoney) els.rMoney.textContent = view.money;
  if (els.rBeers) els.rBeers.textContent = view.beers;
  if (els.rTupakat) els.rTupakat.textContent = view.tupakat;
  if (els.rDrunk) els.rDrunk.textContent = view.drunk;
  if (els.rLifetime) els.rLifetime.textContent = view.lifetime;
  if (els.rMult) els.rMult.textContent = view.multiplier;
}

function renderMaine() {
  const state = engine.getState();
  const pct = Math.round(state.maine);
  if (els.maineBarFill) {
    els.maineBarFill.style.width = pct + '%';
    els.maineBarFill.style.backgroundColor = pct < 30 ? 'var(--vaara)' : (pct < 65 ? 'var(--amber)' : 'var(--ratikka)');
  }
  if (els.maineNum) els.maineNum.textContent = pct + ' / 100';
}

function renderArea() {
  const state = engine.getState();
  const areaView = buildAreaView(state);
  if (els.areaHeading) els.areaHeading.textContent = areaView.name;
  if (els.areaDesc) els.areaDesc.textContent = areaView.desc;

  // Scene + heat
  if (els.sceneBox) {
    const heatActive = (state.duoHeatUntil || 0) > Date.now() && state.area === 'duo';
    renderScene(els.sceneBox, state.area, heatActive);
  }

  // Area tabs
  if (els.areaTabs) {
    els.areaTabs.innerHTML = '';
    AREA_ORDER.forEach(key => {
      const a = AREAS[key];
      const unlocked = state.unlockedAreas.includes(key);
      const isCurrent = state.area === key;
      const btn = document.createElement('button');
      btn.className = 'area-tab' + (isCurrent ? ' active' : '') + (unlocked ? '' : ' locked');
      btn.innerHTML = unlocked ? a.name : '🔒 ' + a.name + ' (' + formatEuro(a.unlockCost) + ')';
      if (unlocked) {
        btn.onclick = () => {
          const res = engine.process({ type: 'travel', area: key });
          if (res.success) {
            renderAll();
          }
        };
      } else {
        btn.onclick = () => {
          engine.process({ type: 'unlockArea', area: key });
          renderAll();
        };
      }
      els.areaTabs.appendChild(btn);
    });
  }
}

function renderCart() {
  const state = engine.getState();
  const view = buildCartView(state);
  if (!els.cartStatus) return;
  let html = `
    <div><span class="cart-stat-label">Kassissa</span><b>${view.count} / ${view.capacity}</b></div>
    <div><span class="cart-stat-label">Panttiarvo</span><b>${view.value}</b></div>
    <div><span class="cart-stat-label">Automaatti</span><b>${view.hasReturnPoint ? 'kyllä' : 'ei'}</b></div>
  `;
  if (!view.hasReturnPoint) {
    html += '<div class="cart-hint">Ei palautusautomaattia täällä. Automaatit löytyvät Duolta, Kalevan Prismasta, Ratinasta ja Keskustorilta.</div>';
  }
  els.cartStatus.innerHTML = html;
}

function renderSign() {
  // Simple cycling sign for now (static first line or random)
  const signs = ["APUA, KOLIKKOA KIITOS", "EN KERJÄÄ, KERÄÄN PULLOJA", "TARKISTAN TÖLKIT ETTEI SINUN TARVITSE"];
  if (els.signBubble) els.signBubble.textContent = signs[Math.floor(Date.now() / 9000) % signs.length];
}

function renderActions() {
  const state = engine.getState();
  if (!els.actionsRow) return;
  els.actionsRow.innerHTML = '';

  const actions = [
    { id: 'dig', icon: '🍺', title: 'Kerää pulloja', desc: 'Etsi panttipulloja ja tölkkejä roskiksista ja maasta.' },
    { id: 'beg', icon: '🤲', title: 'Kerjää rahaa', desc: 'Pyydä ohikulkijoilta pikkurahaa.' },
    { id: 'bum', icon: '🚬', title: 'Pummaa tupakkaa', desc: 'Kysy tupakkaa vakiokasvoilta.' },
  ];

  if (state.beers > 0) {
    actions.push({ id: 'beer', icon: '🍺', title: 'Juo olut', desc: 'Nosta humalaa, saat hetkeksi keruubuustin.' });
  }

  const area = AREAS[state.area];
  if (area.returnPoint && state.pullot.count > 0) {
    actions.push({ id: 'return', icon: '♻️', title: 'Palauta pullot', desc: 'Vie kassin pullot automaattiin.' });
  }

  actions.forEach(a => {
    const card = document.createElement('div');
    card.className = 'action-card';

    const btn = document.createElement('button');
    btn.className = 'action-tap';
    const nowTime = Date.now();
    const cdEnd = (state.cooldownEnd as any)[a.id === 'return' ? 'ret' : a.id] || 0;
    const cooling = cdEnd > nowTime;
    const remaining = cooling ? Math.ceil((cdEnd - nowTime) / 1000) : 0;

    btn.innerHTML = `
      <div class="action-icon">${a.icon}</div>
      <div class="action-main">
        <div class="action-title">${a.title}</div>
        <div class="action-desc">${a.desc}</div>
      </div>
      <div class="action-yield">${cooling ? remaining + 's' : 'TOIMI'}</div>
    `;
    btn.disabled = cooling;
    btn.onclick = () => {
      const cmdType = a.id === 'return' ? 'return' : a.id as any;
      const res = engine.process({ type: cmdType as any });
      if (res.logs && res.logs.length) console.log('[Engine log]', res.logs.join(' | '));
      if (res.triggeredEvent === 'fullBottle') {
        showFullBottleModal();
      }
      renderAll();
    };
    card.appendChild(btn);

    // Auto toggle placeholder for autos owned
    if (a.id !== 'beer' && a.id !== 'return' && (state.autoOwned as any)[a.id]) {
      const toggle = document.createElement('button');
      toggle.className = 'auto-toggle' + ((state.autoOn as any)[a.id] ? ' on' : '');
      toggle.textContent = (state.autoOn as any)[a.id] ? 'AUTO\nPÄÄLLÄ' : 'AUTO\nPOIS';
      toggle.onclick = (e) => {
        e.stopImmediatePropagation();
        const on = !(state.autoOn as any)[a.id];
        engine.process({ type: 'toggleAuto', key: a.id as any, on });
        renderAll();
      };
      card.appendChild(toggle);
    }

    // Cooldown bar
    const bar = document.createElement('div');
    bar.className = 'action-cd-bar';
    if (cooling) {
      const total = (state.cooldownTotal as any)[a.id === 'return' ? 'ret' : a.id] || 1000;
      const frac = Math.max(0, 1 - (cdEnd - nowTime) / total);
      bar.style.width = (frac * 100) + '%';
    }
    card.appendChild(bar);

    els.actionsRow.appendChild(card);
  });
}

function renderTabs() {
  // Simple tab content for now - show basic status from engine
  if (!els.tabContent) return;
  const state = engine.getState();
  const activeTab = (window as any).activeTab || 'kauppa';

  // Highlight active
  els.tabsNav?.querySelectorAll('.tab-btn').forEach((b: any) => {
    b.classList.toggle('active', b.dataset.tab === activeTab);
  });

  if (activeTab === 'kauppa') {
    els.tabContent.innerHTML = `<div class="panel-title">Varusteet (uusi moottori)</div>` +
      UPGRADES.map(u => {
        const lvl = state.upgrades[u.id] || 0;
        return `<div class="card"><div class="card-row"><div><div class="card-title">${u.name} <span class="lvl-badge">Lv ${lvl}</span></div><div class="card-desc">${u.desc}</div></div><button class="buy-btn" data-upg="${u.id}">OSTA</button></div></div>`;
      }).join('');
    // Wire buy buttons
    els.tabContent.querySelectorAll('[data-upg]').forEach(btn => {
      (btn as HTMLButtonElement).onclick = () => {
        const id = (btn as HTMLElement).getAttribute('data-upg')!;
        const res = engine.process({ type: 'buyUpgrade', id });
        if (res.logs.length) console.log(res.logs[0]);
        renderAll();
      };
    });
  } else if (activeTab === 'porukka') {
    els.tabContent.innerHTML = `<div class="crew-summary">Juoksupojat moottorissa. Teho: ×${state.helperMult.toFixed(2)}</div>` +
      state.crew.map((c: any) => `<div class="card">${c.name} — pantti ${c.bottles}</div>`).join('') +
      `<div class="panel-title">Rekry</div>` + RECRUITS.slice(0,3).map(r => `<div class="card"><button class="buy-btn" data-recruit="${r.id}">${r.name}</button></div>`).join('');
    els.tabContent.querySelectorAll('[data-recruit]').forEach(btn => {
      (btn as HTMLButtonElement).onclick = () => {
        const res = engine.process({ type: 'recruit', id: (btn as HTMLElement).getAttribute('data-recruit')! });
        console.log(res.logs[0] || 'Rekrytoitu');
        renderAll();
      };
    });
  } else if (activeTab === 'alku') {
    els.tabContent.innerHTML = `<div class="prestige-box"><div>Nykyinen kerroin: <span class="prestige-num">×${state.permMultiplier}</span></div><button class="prestige-btn" id="prestigeBtn">Uusi Alku</button></div>`;
    const pBtn = document.getElementById('prestigeBtn');
    if (pBtn) pBtn.onclick = () => {
      const res = engine.process({ type: 'prestige' });
      if (res.success) renderAll();
      else console.log('Ei vielä tarpeeksi ansioita uuteen alkuun.');
    };
  } else if (activeTab === 'loki') {
    const logs = (engine as any).getRecentLogs ? (engine as any).getRecentLogs(12) : [];
    els.tabContent.innerHTML = `<div class="panel-title">Tapahtumaloki</div><div class="log-list">` +
      (logs.length ? logs.map((l: string) => `<div class="log-entry"><span class="log-time">•</span><span>${l}</span></div>`).join('') : '<div class="log-empty">Ei tapahtumia vielä.</div>') +
      `</div>`;
  } else {
    els.tabContent.innerHTML = `<div class="panel-title">${activeTab.toUpperCase()}</div><div class="log-list"><div class="log-empty">Toteutus tulossa (moottori valmis).</div></div>`;
  }
}

function renderAll() {
  renderReceipt();
  renderMaine();
  renderArea();
  renderCart();
  renderSign();
  renderActions();
  renderTabs();
}

function setupTabs() {
  els.tabsNav?.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      (window as any).activeTab = (btn as HTMLElement).dataset.tab;
      renderTabs();
    });
  });
}

function showFullBottleModal() {
  const modal = document.getElementById("eventModal") as HTMLDivElement;
  const title = document.getElementById("modalTitle") as HTMLElement;
  const text = document.getElementById("modalText") as HTMLElement;
  const actions = document.getElementById("modalActions") as HTMLElement;
  const timerEl = document.getElementById("modalTimer") as HTMLElement;

  title.textContent = "Penkin alla, kokonainen, avaamaton.";
  text.textContent = "Löydät täyden tölkin roskiksen vierestä. Kukaan ei ole vielä ehtinyt siihen käsiksi. Mitä teet?";
  actions.innerHTML = "";
  timerEl.textContent = "";

  const drinkBtn = document.createElement("button");
  drinkBtn.className = "modal-btn-a";
  drinkBtn.textContent = "Juo se";
  drinkBtn.onclick = () => {
    engine.resolveEvent('drink');
    modal.classList.add("hidden");
    renderAll();
  };

  const keepBtn = document.createElement("button");
  keepBtn.className = "modal-btn-b";
  keepBtn.textContent = "Ota mukaan";
  keepBtn.onclick = () => {
    engine.resolveEvent('keep');
    modal.classList.add("hidden");
    renderAll();
  };

  actions.appendChild(drinkBtn);
  actions.appendChild(keepBtn);
  modal.classList.remove("hidden");

  let secs = 12;
  timerEl.textContent = "Päätät itse " + secs + " sekunnissa...";
  const interval = setInterval(() => {
    secs -= 1;
    if (secs <= 0) {
      clearInterval(interval);
      modal.classList.add("hidden");
      engine.resolveEvent('keep');
      renderAll();
    } else {
      timerEl.textContent = "Päätät itse " + secs + " sekunnissa...";
    }
  }, 1000);
}

async function init() {
  hideApp();

  engine = new GameEngine();
  try {
    await engine.loadSaved();
  } catch (e) {
    console.warn('No save, using default');
  }

  setupTabs();
  (window as any).activeTab = 'kauppa';

  // Initial render
  renderAll();
  showApp();

  // Game tick loop - engine drives everything
  if (renderInterval) clearInterval(renderInterval);
  renderInterval = window.setInterval(() => {
    engine.tick();
    renderAll();
    // Occasional auto-save
    if (Math.random() < 0.1) engine.save();
  }, 1000);

  // SW (best effort)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  console.log('%c[Herwood Blues] Running on new GameEngine', 'color:#22957a');
}

// Start
init().catch(err => {
  console.error('Init failed', err);
  // Fallback: show something
  if (els.app) els.app.textContent = 'Virhe käynnistyksessä. Katso konsoli.';
  showApp();
});

