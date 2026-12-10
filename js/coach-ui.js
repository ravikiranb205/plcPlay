import {
  KCAL_RANGE, PROTEIN_RANGE,
  getSyncKey, setSyncKey, getSyncUrl, setSyncUrl,
  getGeminiKey, setGeminiKey, getOpenAIKey, setOpenAIKey,
  getVisionProvider, setVisionProvider,
  getSyncStatus, todayTotals, saveMeal, mealEvent, testWorkoutEvent, testMealEvent,
  sendEvent, downscaleImage, estimateMeal, mealTotals
} from './coach.js';
import { getLastWeight } from './store.js';
import { workoutEvent } from './coach.js';

export function queueWorkoutSync(workout) {
  const payload = workoutEvent(workout, name => {
    const weight = getLastWeight(name);
    return typeof weight === 'number' ? weight : null;
  });
  const pending = sendEvent(payload);
  paintSyncStatus();
  return pending.then(status => {
    paintSyncStatus();
    return status;
  });
}

function statusText() {
  const status = getSyncStatus();
  const pending = status.pending || 0;
  const waiting = pending ? ` ${pending} waiting.` : '';
  return `${status.message || 'Not synced yet.'}${waiting}`;
}

export function paintSyncStatus() {
  const text = statusText();
  document.querySelectorAll('[data-sync-status]').forEach(el => { el.textContent = text; });
  return text;
}

export function paintTodayTotals() {
  const totals = todayTotals();
  document.querySelectorAll('[data-today-totals]').forEach(el => {
    el.innerHTML = totalsMarkup(totals);
  });
  return totals;
}

function bar(value, low, high, label, unit) {
  const mid = (low + high) / 2;
  const pct = Math.max(0, Math.min(100, (value / high) * 100));
  const state = value < low ? 'low' : value > high ? 'high' : 'ok';
  return `
<div class="macro-bar ${state}">
  <div class="macro-top"><span>${label}</span><strong>${value}${unit}</strong></div>
  <div class="macro-track"><div class="macro-fill" style="width:${pct}%"></div></div>
  <div class="macro-goal">Goal ${low}–${high}${unit} · mid ${mid}${unit}</div>
</div>`;
}

export function totalsMarkup(totals) {
  return `
<div class="totals-card">
  <div class="totals-title">Today</div>
  ${bar(totals.calories, KCAL_RANGE[0], KCAL_RANGE[1], 'Calories', '')}
  ${bar(totals.protein_g, PROTEIN_RANGE[0], PROTEIN_RANGE[1], 'Protein', ' g')}
  <div class="totals-side">${totals.carbs_g} g carbs · ${totals.fat_g} g fat</div>
</div>`;
}

function rowMarkup(item = {}) {
  return `
<div class="meal-row">
  <input class="reg-input meal-name" placeholder="Food" value="${esc(item.name)}">
  <input class="reg-input meal-portion" placeholder="Portion" value="${esc(item.portion)}">
  <input class="reg-input meal-cal" inputmode="decimal" placeholder="kcal" value="${item.calories ?? ''}">
  <input class="reg-input meal-pro" inputmode="decimal" placeholder="P" value="${item.protein_g ?? ''}">
  <input class="reg-input meal-carb" inputmode="decimal" placeholder="C" value="${item.carbs_g ?? ''}">
  <input class="reg-input meal-fat" inputmode="decimal" placeholder="F" value="${item.fat_g ?? ''}">
  <button type="button" class="meal-remove" aria-label="Remove">✕</button>
</div>`;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function readRows(root) {
  return [...root.querySelectorAll('.meal-row')].map(row => ({
    name: row.querySelector('.meal-name').value,
    portion: row.querySelector('.meal-portion').value,
    calories: row.querySelector('.meal-cal').value,
    protein_g: row.querySelector('.meal-pro').value,
    carbs_g: row.querySelector('.meal-carb').value,
    fat_g: row.querySelector('.meal-fat').value
  }));
}

function paintDraft(root) {
  const box = root.querySelector('[data-draft-totals]');
  if (box) box.textContent = draftLine(readRows(root));
}

function draftLine(rows) {
  const totals = mealTotals(rows.filter(row => String(row.name || '').trim()));
  return `This meal: ${totals.calories} kcal · ${totals.protein_g} g protein · ${totals.carbs_g} g carbs · ${totals.fat_g} g fat`;
}

export function renderMeals() {
  const view = document.getElementById('viewMeals');
  if (!view) return;
  view.innerHTML = `
<div class="home-header">
  <div class="home-gym-label">Life Coach</div>
  <div class="home-title">Meals</div>
  <div class="home-sub">Photo estimate, then edit before saving. The photo stays on this phone.</div>
</div>
<div data-today-totals></div>
<div class="meal-log">
  <label class="photo-btn">
    Take or choose a photo
    <input id="mealPhoto" type="file" accept="image/*" capture="environment">
  </label>
  <p class="meal-note" id="mealNote">Indian home cooking is estimated first: rice, dal, roti, curries, chicken, fish, eggs.</p>
  <div id="mealRows"></div>
  <button type="button" class="sheet-alt-btn" id="addMealRow">Add food</button>
  <div class="draft-totals" data-draft-totals>This meal: 0 kcal</div>
  <button type="button" class="sheet-go-btn" id="saveMeal">Save meal</button>
  <button type="button" class="sheet-alt-btn" id="openSettings">Settings</button>
  <p class="sync-status" data-sync-status></p>
</div>`;
  const rows = view.querySelector('#mealRows');
  const add = (item) => {
    rows.insertAdjacentHTML('beforeend', rowMarkup(item));
    paintDraft(view);
  };
  add();
  view.querySelector('#addMealRow').addEventListener('click', () => add());
  rows.addEventListener('click', e => {
    if (!e.target.closest('.meal-remove')) return;
    e.target.closest('.meal-row')?.remove();
    if (!rows.children.length) add();
    paintDraft(view);
  });
  rows.addEventListener('input', () => paintDraft(view));
  view.querySelector('#mealPhoto').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const note = view.querySelector('#mealNote');
    note.textContent = 'Reading the photo…';
    try {
      const blob = await downscaleImage(file);
      const items = await estimateMeal(blob);
      if (!items.length) throw new Error('No foods recognized. Add them by hand.');
      rows.innerHTML = '';
      items.forEach(add);
      note.textContent = 'Check the rows, then save. The photo is not uploaded with the meal.';
    } catch (err) {
      note.textContent = err.message || 'Could not read the photo. Add the foods by hand.';
    }
  });
  view.querySelector('#saveMeal').addEventListener('click', async () => {
    const note = view.querySelector('#mealNote');
    try {
      const meal = saveMeal(readRows(view));
      note.textContent = 'Saved on this phone.';
      rows.innerHTML = '';
      add();
      paintTodayTotals();
      paintSyncStatus();
      await sendEvent(mealEvent(meal));
      paintSyncStatus();
    } catch (err) {
      note.textContent = err.message || 'Could not save.';
    }
  });
  view.querySelector('#openSettings').addEventListener('click', showSettings);
  paintTodayTotals();
  paintSyncStatus();
}

export function renderSettings() {
  const view = document.getElementById('viewSettings');
  if (!view) return;
  const provider = getVisionProvider();
  view.innerHTML = `
<div class="home-header">
  <div class="home-gym-label">Private on this phone</div>
  <div class="home-title">Settings</div>
  <div class="home-sub">Keys stay in this browser. They are not part of the app download.</div>
</div>
<form class="settings-form" id="settingsForm">
  <label class="reg-section">Life Coach sync key</label>
  <input class="reg-input" id="syncKey" type="password" autocomplete="off" placeholder="Paste the sender key" value="${esc(getSyncKey())}">
  <label class="reg-section">Sync URL</label>
  <input class="reg-input" id="syncUrl" type="url" autocomplete="off" placeholder="Leave blank to use the Life Coach webhook" value="${esc(getSyncUrl())}">
  <p class="meal-note">The Life Coach webhook does not allow this site to call it from the browser yet. Leave the URL blank to keep trying it, or paste a proxy address if you set one up.</p>
  <div class="settings-actions">
    <button type="button" class="sheet-alt-btn" id="testWorkout">Send workout test</button>
    <button type="button" class="sheet-alt-btn" id="testMeal">Send meal test</button>
  </div>
  <label class="reg-section">Meal photo reader</label>
  <div class="provider-row">
    <button type="button" class="reg-chip ${provider === 'gemini' ? 'selected' : ''}" data-provider="gemini">Gemini</button>
    <button type="button" class="reg-chip ${provider === 'openai' ? 'selected' : ''}" data-provider="openai">OpenAI</button>
  </div>
  <input class="reg-input" id="geminiKey" type="password" autocomplete="off" placeholder="Gemini API key" value="${esc(getGeminiKey())}">
  <input class="reg-input" id="openaiKey" type="password" autocomplete="off" placeholder="OpenAI API key (optional)" value="${esc(getOpenAIKey())}">
  <p class="meal-note">Gemini is the free-tier default. Create a key at aistudio.google.com/apikey. Without a key you can still type the meal.</p>
  <button type="submit" class="sheet-go-btn">Save settings</button>
  <p class="sync-status" data-sync-status></p>
  <p class="meal-note" id="settingsNote"></p>
</form>`;
  view.querySelector('#settingsForm').addEventListener('submit', e => {
    e.preventDefault();
    setSyncKey(view.querySelector('#syncKey').value);
    setSyncUrl(view.querySelector('#syncUrl').value);
    setGeminiKey(view.querySelector('#geminiKey').value);
    setOpenAIKey(view.querySelector('#openaiKey').value);
    view.querySelector('#settingsNote').textContent = 'Saved on this phone.';
  });
  view.querySelectorAll('[data-provider]').forEach(btn => {
    btn.addEventListener('click', () => {
      setVisionProvider(btn.dataset.provider);
      view.querySelectorAll('[data-provider]').forEach(el => el.classList.toggle('selected', el === btn));
    });
  });
  view.querySelector('#testWorkout').addEventListener('click', () => sendTest(testWorkoutEvent(), view));
  view.querySelector('#testMeal').addEventListener('click', () => sendTest(testMealEvent(), view));
  paintSyncStatus();
}

async function sendTest(payload, view) {
  setSyncKey(view.querySelector('#syncKey').value);
  setSyncUrl(view.querySelector('#syncUrl').value);
  const note = view.querySelector('#settingsNote');
  if (!getSyncKey()) {
    note.textContent = 'Paste the Life Coach key first.';
    return;
  }
  note.textContent = 'Sending a test…';
  await sendEvent(payload);
  note.textContent = statusText();
  paintSyncStatus();
}

export function showSettings() {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById('viewSettings')?.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  renderSettings();
}

export function wireCoachUi() {
  window.showFitWinSettings = showSettings;
  document.getElementById('openSettingsFromProfile')?.addEventListener('click', showSettings);
}

export function refreshCoachSurfaces() {
  paintTodayTotals();
  paintSyncStatus();
}
