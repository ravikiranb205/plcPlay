// Life Coach sync and meal log. Keys stay in localStorage only.
// The webhook URL is not a secret; the bearer key never lives in this file.

export const WEBHOOK_URL = 'https://api2.cursor.sh/automations/webhook/c44b04da-c21d-56b6-ab8b-d40e16d18a5f';

const KEY_SYNC = 'fitwin_sync_key';
const KEY_URL = 'fitwin_sync_url';
const KEY_QUEUE = 'fitwin_sync_queue';
const KEY_STATUS = 'fitwin_sync_status';
const KEY_GEMINI = 'fitwin_gemini_key';
const KEY_OPENAI = 'fitwin_openai_key';
const KEY_PROVIDER = 'fitwin_vision_provider';
const KEY_MEALS = 'fitwin_meals';

export const KCAL_RANGE = [2200, 2300];
export const PROTEIN_RANGE = [160, 180];

let storage = globalThis.localStorage;
let poster = (url, opts) => fetch(url, opts);

export function useStorage(next) { storage = next; }
export function usePoster(next) { poster = next; }

export function memoryStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k)
  };
}

function read(key, fallback) {
  try {
    const raw = storage.getItem(key);
    if (raw == null || raw === '') return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  storage.setItem(key, JSON.stringify(value));
}

export function getSyncKey() {
  try { return (storage.getItem(KEY_SYNC) || '').trim(); }
  catch { return ''; }
}
export function setSyncKey(value) {
  storage.setItem(KEY_SYNC, String(value || '').trim());
}
export function getSyncUrl() {
  try { return (storage.getItem(KEY_URL) || '').trim(); }
  catch { return ''; }
}
export function setSyncUrl(value) {
  storage.setItem(KEY_URL, String(value || '').trim());
}
export function endpoint() {
  return getSyncUrl() || WEBHOOK_URL;
}
export function getGeminiKey() {
  try { return (storage.getItem(KEY_GEMINI) || '').trim(); }
  catch { return ''; }
}
export function setGeminiKey(value) {
  storage.setItem(KEY_GEMINI, String(value || '').trim());
}
export function getOpenAIKey() {
  try { return (storage.getItem(KEY_OPENAI) || '').trim(); }
  catch { return ''; }
}
export function setOpenAIKey(value) {
  storage.setItem(KEY_OPENAI, String(value || '').trim());
}
export function getVisionProvider() {
  try { return storage.getItem(KEY_PROVIDER) === 'openai' ? 'openai' : 'gemini'; }
  catch { return 'gemini'; }
}
export function setVisionProvider(value) {
  storage.setItem(KEY_PROVIDER, value === 'openai' ? 'openai' : 'gemini');
}

export function num(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function mealTotals(items) {
  const totals = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  for (const item of items || []) {
    totals.calories += num(item.calories);
    totals.protein_g += num(item.protein_g);
    totals.carbs_g += num(item.carbs_g);
    totals.fat_g += num(item.fat_g);
  }
  totals.calories = Math.round(totals.calories);
  totals.protein_g = round1(totals.protein_g);
  totals.carbs_g = round1(totals.carbs_g);
  totals.fat_g = round1(totals.fat_g);
  return totals;
}

export function isSameLocalDay(iso, now = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return d.getFullYear() === now.getFullYear()
    && d.getMonth() === now.getMonth()
    && d.getDate() === now.getDate();
}

export function getMeals() {
  const meals = read(KEY_MEALS, []);
  return Array.isArray(meals) ? meals : [];
}

export function todaysMeals(now = new Date()) {
  return getMeals().filter(m => isSameLocalDay(m.eatenAt, now));
}

export function todayTotals(now = new Date()) {
  return mealTotals(todaysMeals(now).flatMap(m => m.items || []));
}

export function saveMeal(items, eatenAt = new Date().toISOString()) {
  const clean = (items || [])
    .map(item => ({
      name: String(item.name || '').trim(),
      portion: String(item.portion || '').trim(),
      calories: Math.round(num(item.calories)),
      protein_g: round1(num(item.protein_g)),
      carbs_g: round1(num(item.carbs_g)),
      fat_g: round1(num(item.fat_g))
    }))
    .filter(item => item.name);
  if (!clean.length) throw new Error('Add at least one food.');
  const totals = mealTotals(clean);
  const meal = { id: `meal_${Date.now()}`, eatenAt, items: clean, totals };
  const meals = getMeals();
  meals.unshift(meal);
  write(KEY_MEALS, meals.slice(0, 200));
  return meal;
}

export function sessionType(workout) {
  const place = workout?.sessionPlace;
  if (place === 'gym' || place === 'home' || place === 'outdoor') return place;
  const id = String(workout?.id || '');
  if (id.startsWith('home') || String(workout?.type || '').includes('home')) return 'home';
  if (workout?.noWeightLog || id.startsWith('outdoor')) return 'outdoor';
  return 'gym';
}

export function durationMin(workout) {
  const raw = String(workout?.stats?.minutes ?? '');
  const n = parseInt(raw.replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? n : null;
}

export function workoutExercises(workout, lastWeight) {
  return (workout?.exercises || []).map(ex => {
    const reps = (ex.sets || []).map(set => set.reps).filter(Boolean);
    const logged = lastWeight ? lastWeight(ex.name) : null;
    const weight = typeof logged === 'number' && Number.isFinite(logged) ? logged : null;
    return {
      name: ex.name,
      sets: (ex.sets || []).length,
      reps: reps.length ? reps.join(', ') : null,
      weight
    };
  });
}

export function workoutEvent(workout, lastWeight, completedAt = new Date().toISOString()) {
  return {
    event: 'workout',
    completedAt,
    type: sessionType(workout),
    durationMin: durationMin(workout),
    exercises: workoutExercises(workout, lastWeight)
  };
}

export function mealEvent(meal) {
  return {
    event: 'meal',
    eatenAt: meal.eatenAt,
    items: meal.items,
    totals: meal.totals
  };
}

export function testWorkoutEvent(now = new Date().toISOString()) {
  return {
    event: 'workout',
    test: true,
    completedAt: now,
    type: 'gym',
    durationMin: 1,
    exercises: [{ name: 'Test press', sets: 1, reps: '1', weight: null }]
  };
}

export function testMealEvent(now = new Date().toISOString()) {
  const items = [{
    name: 'Test dal',
    portion: '1 bowl',
    calories: 180,
    protein_g: 10,
    carbs_g: 24,
    fat_g: 4
  }];
  return { event: 'meal', test: true, eatenAt: now, items, totals: mealTotals(items) };
}

function getQueue() {
  const q = read(KEY_QUEUE, []);
  return Array.isArray(q) ? q : [];
}

function setQueue(q) {
  write(KEY_QUEUE, q);
}

export function getSyncStatus() {
  return read(KEY_STATUS, { state: 'idle', pending: 0, message: 'Not synced yet' });
}

function setStatus(status) {
  const next = { ...status, pending: getQueue().length, at: new Date().toISOString() };
  write(KEY_STATUS, next);
  return next;
}

export function enqueue(payload) {
  const q = getQueue();
  q.push({ id: `q_${Date.now()}_${q.length}`, payload, tries: 0 });
  setQueue(q);
  return setStatus({ state: 'queued', message: 'Saved on this phone. Sending when it can.' });
}

export async function postPayload(payload) {
  const key = getSyncKey();
  if (!key) {
    const err = new Error('Add your Life Coach sync key in Settings.');
    err.code = 'no-key';
    throw err;
  }
  const res = await poster(endpoint(), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = new Error(`Life Coach responded ${res.status}`);
    err.code = 'http';
    err.status = res.status;
    throw err;
  }
  return res;
}

export async function flushQueue() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return setStatus({ state: 'queued', message: 'Offline. Will send when you are back online.' });
  }
  const key = getSyncKey();
  const q = getQueue();
  if (!q.length) return getSyncStatus();
  if (!key) return setStatus({ state: 'queued', message: 'Waiting for a Life Coach key in Settings.' });

  const remain = [];
  let sent = 0;
  let lastError = '';
  for (const item of q) {
    try {
      await postPayload(item.payload);
      sent += 1;
    } catch (err) {
      item.tries = (item.tries || 0) + 1;
      remain.push(item);
      lastError = err && err.message ? err.message : 'Could not send';
    }
  }
  setQueue(remain);
  if (!remain.length) return setStatus({ state: 'sent', message: sent ? 'Sent to Life Coach.' : 'Nothing waiting.' });
  const cors = /failed to fetch|networkerror|load failed/i.test(lastError);
  return setStatus({
    state: 'error',
    message: cors
      ? 'Saved here. The Life Coach site does not allow this page to call it directly yet.'
      : `Saved here. ${lastError}`
  });
}

export function parseModelJson(text) {
  if (!text) throw new Error('The vision model returned nothing.');
  const fenced = String(text).match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = (fenced ? fenced[1] : String(text)).trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('The vision model did not return JSON.');
  const data = JSON.parse(raw.slice(start, end + 1));
  const items = Array.isArray(data.items) ? data.items : Array.isArray(data.foods) ? data.foods : [];
  return items.map(item => ({
    name: String(item.name || item.food || '').trim(),
    portion: String(item.portion || item.amount || '').trim(),
    calories: Math.round(num(item.calories ?? item.kcal)),
    protein_g: round1(num(item.protein_g ?? item.protein)),
    carbs_g: round1(num(item.carbs_g ?? item.carbs)),
    fat_g: round1(num(item.fat_g ?? item.fat))
  })).filter(item => item.name);
}

export const VISION_PROMPT = `You estimate a home-cooked meal from a photo. The food is often Indian home cooking: rice, dal, roti, chapati, curries, chicken, fish, eggs, sabzi, yogurt, idli, dosa.
Return strict JSON only, no markdown, in this shape:
{"items":[{"name":"","portion":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0}]}
Use one row per food you can see. Portion is a short household amount (for example "1 roti", "1 cup rice", "1 katori dal").
Numbers are your best estimate for the visible portion. If you are unsure, still give a conservative estimate. Do not invent drinks or sides that are not visible.`;

export async function downscaleImage(file, maxEdge = 1024) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Could not prepare the photo.');
  return blob;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read the photo.'));
    reader.readAsDataURL(blob);
  });
}

export async function estimateMeal(blob) {
  const provider = getVisionProvider();
  const b64 = await blobToBase64(blob);
  if (provider === 'openai') return estimateOpenAI(b64);
  return estimateGemini(b64);
}

async function estimateGemini(b64) {
  const key = getGeminiKey();
  if (!key) throw new Error('Add a Gemini key in Settings, or enter the meal by hand.');
  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: VISION_PROMPT },
            { inline_data: { mime_type: 'image/jpeg', data: b64 } }
          ]
        }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    }
  );
  if (!res.ok) throw new Error(`Gemini responded ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n');
  return parseModelJson(text);
}

async function estimateOpenAI(b64) {
  const key = getOpenAIKey();
  if (!key) throw new Error('Add an OpenAI key in Settings, or enter the meal by hand.');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: VISION_PROMPT },
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } }
        ]
      }]
    })
  });
  if (!res.ok) throw new Error(`OpenAI responded ${res.status}`);
  const data = await res.json();
  return parseModelJson(data?.choices?.[0]?.message?.content);
}

export async function sendEvent(payload) {
  enqueue(payload);
  return flushQueue();
}

export function initCoach() {
  if (typeof window === 'undefined') return;
  window.addEventListener('online', () => { flushQueue(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') flushQueue();
  });
  flushQueue();
}
