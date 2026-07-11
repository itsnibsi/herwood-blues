import "./styles/main.css";

import {
  AREAS,
  AREA_ORDER,
  UPGRADES,
  RECRUITS,
  SIGN_LINES,
  GameEngine,
  digYieldMult,
  begYieldMult,
  getCurrentArea,
} from './game';
import { buildReceiptView, buildCartView, buildAreaView, buildPrestigeView, formatEuro } from './ui';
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
  const isTraveling = (state.travelUntil || 0) > Date.now();
  const areaView = buildAreaView(state);
  let headingText = areaView.name;
  if (isTraveling && state.travelTarget) {
    headingText = `Matkalla → ${AREAS[state.travelTarget].name}`;
  }
  if (els.areaHeading) els.areaHeading.textContent = headingText;
  if (els.areaDesc) els.areaDesc.textContent = areaView.desc;

  // Scene + heat
  if (els.sceneBox) {
    const heatActive = (state.duoHeatUntil || 0) > Date.now() && state.area === 'duo';
    const isTraveling = (state.travelUntil || 0) > Date.now();
    renderScene(els.sceneBox, state.area, heatActive);
    els.sceneBox.classList.toggle('traveling', isTraveling);
  }

  // Travel badge
  const travelBadge = document.getElementById('travelBadge') as HTMLDivElement;
  if (travelBadge) {
    if (state.travelUntil > Date.now() && state.travelTarget) {
      travelBadge.textContent = `Kävelet kohteeseen: ${AREAS[state.travelTarget].name}…`;
      travelBadge.classList.remove('hidden');
    } else {
      travelBadge.classList.add('hidden');
    }
  }

  // Area tabs
  if (els.areaTabs) {
    els.areaTabs.innerHTML = '';
    // Find the immediate next locked area for clarity
    let nextToUnlock = null;
    for (const k of AREA_ORDER) {
      if (!state.unlockedAreas.includes(k)) {
        nextToUnlock = k;
        break;
      }
    }
    AREA_ORDER.forEach(key => {
      const a = AREAS[key];
      const unlocked = state.unlockedAreas.includes(key);
      const effectiveArea = (isTraveling && state.travelTarget) ? state.travelTarget : state.area;
      const isCurrent = effectiveArea === key;
      const btn = document.createElement('button');
      const isNextUnlock = !unlocked && key === nextToUnlock;
      let tabClass = 'area-tab' + (isCurrent ? ' active' : '') + (unlocked ? '' : (isNextUnlock ? ' unlockable' : ' locked'));
      if (isTraveling && key === state.travelTarget) {
        tabClass += ' travel-destination';
      }
      btn.className = tabClass;
      if (unlocked) {
        const isTraveling = (state.travelUntil || 0) > Date.now();
        btn.disabled = isTraveling && !isCurrent;
        btn.innerHTML = a.name;
        btn.onclick = () => {
          if (isTraveling) return;
          const res = engine.process({ type: 'travel', area: key });
          if (res.success) {
            renderAll();
          }
        };
      } else if (isNextUnlock) {
        btn.innerHTML = '⭐ RECOMMENDED<br>🔓 Avaa ' + a.name + ' (' + formatEuro(a.unlockCost) + ')';
        btn.onclick = () => {
          const res = engine.process({ type: 'unlockArea', area: key });
          if (res.logs && res.logs.length) {
            console.log(res.logs[0]);
          }
          renderAll();
        };
      } else {
        btn.innerHTML = '🔒 ' + a.name + ' (avaa edelliset ensin)';
        // not clickable
        btn.disabled = true;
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
  const idx = Math.floor(Date.now() / 9000) % SIGN_LINES.length;
  if (els.signBubble) els.signBubble.textContent = SIGN_LINES[idx];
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

  const travelLocked = (state.travelUntil || 0) > Date.now();
  actions.forEach(a => {
    const card = document.createElement('div');
    card.className = 'action-card' + (travelLocked ? ' traveling' : '');

    const btn = document.createElement('button');
    btn.className = 'action-tap';
    const nowTime = Date.now();
    const cdEnd = (state.cooldownEnd as any)[a.id === 'return' ? 'ret' : a.id] || 0;
    const cooling = cdEnd > nowTime;
    const remaining = cooling ? Math.ceil((cdEnd - nowTime) / 1000) : 0;

    // Compute dynamic yields based on current state (from original logic)
    let yieldText = '';
    const area = getCurrentArea(state);
    if (travelLocked) {
      yieldText = 'MATKALLA';
    } else if (cooling) {
      yieldText = remaining + 's';
    } else {
      if (a.id === 'dig') {
        const m = digYieldMult(state) * area.keraysMod * state.permMultiplier;
        const minV = (0.10 * m).toFixed(2).replace('.', ',');
        const maxV = (0.40 * m).toFixed(2).replace('.', ',');
        yieldText = `~${minV}–${maxV} €`;
      } else if (a.id === 'beg') {
        const m = begYieldMult(state) * area.begMod * state.permMultiplier;
        const minV = (0.05 * m * (0.7 + state.maine/100*0.6)).toFixed(2).replace('.', ','); // rough maine
        const maxV = (0.30 * m * (0.7 + state.maine/100*0.6)).toFixed(2).replace('.', ',');
        yieldText = `~${minV}–${maxV} €`;
      } else if (a.id === 'bum') {
        yieldText = '~1–2 kpl';
      } else if (a.id === 'beer') {
        yieldText = '+0,15 € tölkki + buff';
      } else if (a.id === 'return') {
        yieldText = state.pullot.value > 0 ? formatEuro(state.pullot.value) : 'tyhjä';
      }
    }

    btn.innerHTML = `
      <div class="action-icon">${a.icon}</div>
      <div class="action-main">
        <div class="action-title">${a.title}</div>
        <div class="action-desc">${a.desc}</div>
      </div>
      <div class="action-yield">${yieldText}</div>
    `;
    btn.disabled = cooling || travelLocked;
    btn.onclick = () => {
      if (travelLocked) return;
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
      toggle.disabled = travelLocked;
      toggle.textContent = (state.autoOn as any)[a.id] ? 'AUTO\nPÄÄLLÄ' : 'AUTO\nPOIS';
      toggle.onclick = (e) => {
        e.stopImmediatePropagation();
        if (travelLocked) return;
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
    els.tabContent.innerHTML = `<div class="panel-title">Varusteet</div>` +
      UPGRADES.map(u => {
        const lvl = state.upgrades[u.id] || 0;
        const maxed = lvl >= u.maxLvl;
        // Rough cost calc (original uses base * growth^ lvl)
        const cost = Math.round(u.base * Math.pow(u.growth, lvl) * 100) / 100;
        const afford = state.money >= cost;
        const isAuto = u.id.startsWith('auto_');
        const label = maxed ? (isAuto ? 'KÄYTÖSSÄ' : 'MAX') : formatEuro(cost);
        return `<div class="card"><div class="card-row"><div><div class="card-title">${u.name}${isAuto?'':`<span class="lvl-badge">Lv ${lvl}/${u.maxLvl}</span>`}</div><div class="card-desc">${u.desc}</div></div><button class="buy-btn" data-upg="${u.id}" ${maxed || !afford ? 'disabled' : ''}>${label}</button></div></div>`;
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
    const bottlePower = state.crew.reduce((s: number, c: any) => s + c.bottles, 0);
    const coinPower = state.crew.reduce((s: number, c: any) => s + c.coins, 0);
    const smokePower = state.crew.reduce((s: number, c: any) => s + c.smokes, 0);
    const beerPower = state.crew.reduce((s: number, c: any) => s + (c.beers || 0), 0);
    let html = `<div class="crew-summary">Juoksupojat ovat aina töissä heti palkkauksen jälkeen. ${state.crew.length > 0 ? 'He tuovat taustalla rahaa, tupakkaa ja joskus oluita.' : 'Ei vielä ketään hommissa.'}<br>Reitin luotettavuus: <b>×${state.helperMult.toFixed(2)}</b> &middot; tehot: pantti <b>${bottlePower}</b>, raha <b>${coinPower}</b>, tupakka <b>${smokePower}</b>, olut <b>${beerPower}</b></div>`;

    html += '<div class="panel-title">Juoksupojat</div>';
    if (state.crew.length === 0) {
      html += '<div class="log-empty">Ei vielä ketään. Rekrytoi alta tupakoilla.</div>';
    } else {
      state.crew.forEach((c: any) => {
        html += `<div class="card"><div class="card-row"><div><div class="card-title">${c.name}</div><div class="crew-stats"><span>PANTTI <b>${c.bottles}</b></span><span>RAHA <b>${c.coins}</b></span><span>TUPAKKA <b>${c.smokes}</b></span><span>OLUT <b>${c.beers||0}</b></span></div></div><div class="card-stats">töissä</div></div></div>`;
      });
    }

    html += '<div class="panel-title" style="margin-top:16px;">Rekrytoitavissa</div>';
    RECRUITS.forEach((r: any) => {
      if (state.crew.some((c: any) => c.id === r.id)) return;
      const crewLocked = r.requireCrew && state.crew.length < r.requireCrew;
      const areaLocked = r.requireAreaUnlocked && !state.unlockedAreas.includes(r.requireAreaUnlocked);
      const locked = crewLocked || areaLocked;
      const afford = state.tupakat >= r.costTupakat && state.money >= r.costCash && state.beers >= (r.costBeers || 0);
      let costLabel = r.costTupakat + " tupakkaa";
      if (r.costCash > 0) costLabel += " + " + formatEuro(r.costCash);
      if (r.costBeers > 0) costLabel += " + " + r.costBeers + " olut";
      let lockedMsg = "";
      if (crewLocked) lockedMsg = "Vaatii vähintään " + r.requireCrew + " muuta porukassa.";
      else if (areaLocked) lockedMsg = "Vaatii alueen " + (AREAS[r.requireAreaUnlocked]?.name || '') + " avaamisen.";
      html += `<div class="card"><div class="card-row"><div><div class="card-title">${r.name}</div><div class="card-desc">${locked ? lockedMsg : r.blurb}</div><div class="crew-stats"><span>PANTTI <b>${r.bottles}</b></span><span>RAHA <b>${r.coins}</b></span><span>TUPAKKA <b>${r.smokes}</b></span><span>OLUT <b>${r.beers||0}</b></span></div></div><button class="buy-btn" data-recruit="${r.id}" ${locked || !afford ? 'disabled' : ''}>${costLabel}</button></div></div>`;
    });
    els.tabContent.innerHTML = html;
    els.tabContent.querySelectorAll('[data-recruit]').forEach(btn => {
      (btn as HTMLButtonElement).onclick = () => {
        const res = engine.process({ type: 'recruit', id: (btn as HTMLElement).getAttribute('data-recruit')! });
        console.log(res.logs[0] || 'Rekrytoitu');
        renderAll();
      };
    });
  } else if (activeTab === 'alku') {
    const pView = buildPrestigeView(state);
    els.tabContent.innerHTML = `
      <div class="panel-title">Uusi Alku</div>
      <div class="prestige-box">
        <div>Nykyinen kerroin: <span class="prestige-num">×${pView.currentMult.toFixed(1)}</span></div>
        <div style="font-size:12px;color:var(--sumu-dim);margin-top:6px;line-height:1.5;">
          Kun tilanne menee riittävän huonoksi, heräät jossain uudessa. Raha, oluet, tupakat, kassi ja juoksupojat nollautuvat, mutta avatut paikat, taso ja maine pysyvät suunnilleen ennallaan. Saat pysyvän kertoimen kaikkeen ansaittuun rahaan.
        </div>
        <div style="font-size:12px;margin-top:8px;">Uusia ansioita edellisen alun jälkeen: <b>${formatEuro(pView.newSince)}</b> ${pView.canGo ? '(tuo ×' + pView.gain.toFixed(1) + ' lisää)' : '(tarvitset vähintään 20,00 € päästäksesi uuteen alkuun)'}</div>
        <button class="prestige-btn" id="prestigeBtn">Uusi Alku</button>
      </div>
      <button class="reset-link" id="hardResetBtn">Tyhjennä koko tallennus</button>
    `;
    const pBtn = document.getElementById('prestigeBtn');
    if (pBtn) pBtn.onclick = () => {
      const res = engine.process({ type: 'prestige' });
      if (res.success) renderAll();
      else console.log('Ei vielä tarpeeksi ansioita uuteen alkuun.');
    };
    const hr = document.getElementById('hardResetBtn');
    if (hr) hr.onclick = () => {
      if (confirm('Tyhjennä tallennus?')) {
        engine = new GameEngine();
        renderAll();
      }
    };
  } else if (activeTab === 'loki') {
    const logs = (engine as any).getRecentLogs ? (engine as any).getRecentLogs(12) : [];
    els.tabContent.innerHTML = `<div class="panel-title">Tapahtumaloki</div><div class="log-list">` +
      (logs.length ? logs.map((l: string) => `<div class="log-entry"><span class="log-time">•</span><span>${l}</span></div>`).join('') : '<div class="log-empty">Ei tapahtumia vielä.</div>') +
      `</div>`;
  } else if (activeTab === 'hahmo') {
    const xpNow = state.xp;
    const need = 20 * Math.pow(1.35, state.level - 1); // approx xpNeeded
    const pct = Math.min(100, (xpNow / need) * 100);
    const itemsHtml = state.items.length > 0 
      ? state.items.map((id: string) => {
          const item = { hanskat: 'Hyvät hanskat', takki: 'Kunnon talvitakki', aurinkolasit: 'Aurinkolasit', onnenkolikko: 'Onnenkolikko', radio: 'Vanha radio', koira: 'Reppu-niminen koira' }[id] || id;
          return `<div class="card"><div class="card-title">${item}</div></div>`;
        }).join('')
      : '<div class="log-empty">Ei vielä mitään.</div>';
    els.tabContent.innerHTML = `
      <div class="panel-title">Hahmo</div>
      <div class="card">
        <div class="card-row"><div><div class="card-title">Taso ${state.level}</div><div class="card-desc">Kokemus kasvattaa kaikkia tuottoja pysyvästi. Nyt ×${(1 + (state.level-1)*0.01).toFixed(2)}.</div></div></div>
        <div class="maine-bar" style="margin-top:8px;"><div class="maine-bar-fill" style="width:${pct}%;background-color:var(--kela);"></div></div>
        <div class="card-stats" style="margin-top:4px;">${Math.floor(xpNow)} / ${Math.floor(need)} XP</div>
      </div>
      <div class="panel-title" style="margin-top:16px;">Löydetyt esineet</div>
      ${itemsHtml}
    `;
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

  // Keyboard support for desktop (and accessibility)
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target as HTMLElement).tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    let acted = false;
    let cmd: any = null;
    const curr = engine.getState();
    if (k === 'd') cmd = {type: 'dig'};
    else if (k === 'b') cmd = {type: 'beg'};
    else if (k === 't') cmd = {type: 'bum'};
    else if (k === 'j' && curr.beers > 0) cmd = {type: 'beer'};
    else if (k === 'r') cmd = {type: 'return'};
    if (cmd) {
      e.preventDefault();
      const res = engine.process(cmd);
      if (res.triggeredEvent === 'fullBottle') {
        showFullBottleModal();
      }
      renderAll();
      acted = true;
    }
    // Tab switching (1-5 or q w e r t)
    const tabKeys = ['q','w','e','r','t'];
    const tabNames = ['kauppa','porukka','hahmo','loki','alku'];
    const idx = tabKeys.indexOf(k);
    if (idx >= 0) {
      e.preventDefault();
      (window as any).activeTab = tabNames[idx];
      renderTabs();
      acted = true;
    }
    if (acted) {
      // flash feedback
    }
  });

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

