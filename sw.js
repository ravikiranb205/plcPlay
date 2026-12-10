/* FitWin service worker.
   Paths are relative to this file so the app works at /plcPlay/ on
   GitHub Pages and at the same subpath on a local server.

   Update strategy:
   - HTML, CSS, JS, and JSON are network-first. An online open stores the
     new copy; offline falls back to the last good copy.
   - Images, icons, and fonts are cache-first, then refreshed in the background.
   - Installing a new worker (this file changed) precaches the shell, drops
     older fitwin-* caches, and takes control. The page reloads once.
   - Only caches named fitwin-* are deleted. GitHub Pages shares an origin
     across project sites, so other apps' caches are left alone.
*/
const CACHE = 'fitwin-v26';

const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/workout.js',
  './js/timer.js',
  './js/store.js',
  './js/generator.js',
  './js/profile.js',
  './js/nutrition.js',
  './js/coach.js',
  './js/coach-ui.js',
  './data/workouts.json',
  './data/home-workouts.json',
  './data/outdoor-workouts.json',
  './data/gym-pool.json',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './images/tile-gym.jpg',
  './images/tile-home.jpg',
  './images/tile-outdoor.jpg'
];

const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Exo+2:wght@400;500;600;700&family=Orbitron:wght@500;700;800&display=swap';

const IMAGES = [
  './images/gifs/9090-hip.gif',
  './images/gifs/arnold-press.gif',
  './images/gifs/barbell-bench.gif',
  './images/gifs/barbell-curl.gif',
  './images/gifs/barbell-hip-thrust.gif',
  './images/gifs/barbell-incline-bench.gif',
  './images/gifs/barbell-shoulder-press.gif',
  './images/gifs/barbell-squat.gif',
  './images/gifs/bench-dips.gif',
  './images/gifs/bent-over-barbell-row.gif',
  './images/gifs/bent-over-two-db-row.gif',
  './images/gifs/bicycle-crunch.gif',
  './images/gifs/birddog-anim.gif',
  './images/gifs/burpee-anim.gif',
  './images/gifs/butt-kick.gif',
  './images/gifs/butterfly.gif',
  './images/gifs/bw-squat.gif',
  './images/gifs/cable-crossover.gif',
  './images/gifs/cable-rope-oh-ext.gif',
  './images/gifs/cable-row.gif',
  './images/gifs/cable-seated-lateral.gif',
  './images/gifs/calf-raise.gif',
  './images/gifs/cat-cow.gif',
  './images/gifs/chest-press.gif',
  './images/gifs/childs-pose.gif',
  './images/gifs/close-grip-bench.gif',
  './images/gifs/concentration-curl.gif',
  './images/gifs/db-bench.gif',
  './images/gifs/db-curl.gif',
  './images/gifs/db-shoulder-press.gif',
  './images/gifs/dead-bug.gif',
  './images/gifs/dips-chest.gif',
  './images/gifs/dips-triceps.gif',
  './images/gifs/dumbbell-flyes.gif',
  './images/gifs/dumbbell-lunges.gif',
  './images/gifs/ez-bar-skullcrusher.gif',
  './images/gifs/face-pull.gif',
  './images/gifs/front-db-raise.gif',
  './images/gifs/front-two-db-raise.gif',
  './images/gifs/glute-bridge.gif',
  './images/gifs/goblet-squat.gif',
  './images/gifs/hammer-curl.gif',
  './images/gifs/hamstring-scoop.gif',
  './images/gifs/hanging-leg-raise.gif',
  './images/gifs/highknees-anim.gif',
  './images/gifs/incline-db-curl.gif',
  './images/gifs/incline-db-press.gif',
  './images/gifs/incline-pushup.gif',
  './images/gifs/jacks-anim.gif',
  './images/gifs/kb-bob-weave.gif',
  './images/gifs/kb-cross.gif',
  './images/gifs/kb-flurry.gif',
  './images/gifs/kb-front-kick.gif',
  './images/gifs/kb-hook.gif',
  './images/gifs/kb-jab-cross-hook.gif',
  './images/gifs/kb-jab-cross.gif',
  './images/gifs/kb-jab.gif',
  './images/gifs/kb-knee.gif',
  './images/gifs/kb-roundhouse.gif',
  './images/gifs/kb-shadowbox.gif',
  './images/gifs/kb-sprawl.gif',
  './images/gifs/kb-uppercut.gif',
  './images/gifs/lat-pulldown.gif',
  './images/gifs/lateral-raise.gif',
  './images/gifs/leg-curl.gif',
  './images/gifs/leg-extension.gif',
  './images/gifs/leg-press.gif',
  './images/gifs/leg-raises.gif',
  './images/gifs/mountain-climbers.gif',
  './images/gifs/oh-triceps-ext.gif',
  './images/gifs/one-arm-db-row.gif',
  './images/gifs/one-leg-barbell-squat.gif',
  './images/gifs/pike-pushup.gif',
  './images/gifs/plank.gif',
  './images/gifs/preacher-curl.gif',
  './images/gifs/pullups.gif',
  './images/gifs/pushdown.gif',
  './images/gifs/pushup.gif',
  './images/gifs/rdl.gif',
  './images/gifs/reverse-flyes.gif',
  './images/gifs/reverse-grip-pushdown.gif',
  './images/gifs/reverse-lunge.gif',
  './images/gifs/rope-pushdown.gif',
  './images/gifs/russian-twist.gif',
  './images/gifs/seated-calf-raise.gif',
  './images/gifs/seated-db-press.gif',
  './images/gifs/seated-leg-curl.gif',
  './images/gifs/seated-rear-delt-raise.gif',
  './images/gifs/shoulder-press-machine.gif',
  './images/gifs/side-plank.gif',
  './images/gifs/skater-hops.gif',
  './images/gifs/split-squat-db.gif',
  './images/gifs/squat-jumps.gif',
  './images/gifs/st-arm-circles.gif',
  './images/gifs/st-band-pull-apart.gif',
  './images/gifs/st-calf-wall.gif',
  './images/gifs/st-dynamic-chest.gif',
  './images/gifs/st-elbows-back.gif',
  './images/gifs/st-jogging-treadmill.gif',
  './images/gifs/st-kneeling-hip-flexor.gif',
  './images/gifs/st-one-arm-against-wall.gif',
  './images/gifs/st-rope-jumping.gif',
  './images/gifs/st-seated-floor-hamstring.gif',
  './images/gifs/st-shoulder-circles.gif',
  './images/gifs/st-shoulder-stretch.gif',
  './images/gifs/st-standing-biceps.gif',
  './images/gifs/st-standing-quad.gif',
  './images/gifs/st-triceps-stretch.gif',
  './images/gifs/st-upper-back.gif',
  './images/gifs/step-up.gif',
  './images/gifs/straight-arm-pulldown.gif',
  './images/gifs/sun-anim.gif',
  './images/gifs/thoracic-anim.gif',
  './images/gifs/trail-running.gif',
  './images/gifs/upright-barbell-row.gif',
  './images/gifs/v-bar-pulldown.gif',
  './images/gifs/walking-lunge.gif',
  './images/gifs/wide-lat-pulldown.gif',
  './images/gifs/worlds-greatest.gif',
  './images/home/ill-chair.jpg',
  './images/home/ill-downdog.jpg',
  './images/home/ill-pigeon.jpg',
  './images/home/ill-triangle.jpg',
  './images/home/ill-warrior2.jpg',
  './images/ill-bike.jpg',
  './images/ill-sprint.jpg',
  './images/ill-walk.jpg',
  './images/tile-gym.jpg',
  './images/tile-home.jpg',
  './images/tile-outdoor.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async url => {
      const resp = await fetch(new Request(url, { cache: 'reload' }));
      if (!resp.ok) throw new Error('FitWin failed to cache ' + url + ' (' + resp.status + ')');
      await cache.put(url, resp);
    }));
    await self.skipWaiting();
  })());
});

let warming = null;
function startWarm() {
  if (!warming) {
    warming = (async () => {
      await warm(IMAGES);
      await warmFonts();
    })();
  }
  return warming;
}

self.addEventListener('activate', event => {
  // Become active as soon as the shell is ready. Demo images and fonts
  // continue in the background so a slow asset doesn't block install.
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => k.startsWith('fitwin-') && k !== CACHE).map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'fitwin-warm') return;
  event.waitUntil((async () => {
    await startWarm();
    event.source?.postMessage({ type: 'fitwin-warmed' });
  })());
});

async function warm(urls) {
  const cache = await caches.open(CACHE);
  let index = 0;
  async function worker() {
    while (index < urls.length) {
      const url = urls[index++];
      try {
        const resp = await fetch(new Request(url, { cache: 'reload' }));
        if (resp && resp.ok) await cache.put(url, resp);
      } catch { /* demo asset; the shell still works without it */ }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
}

async function warmFonts() {
  try {
    const cache = await caches.open(CACHE);
    const resp = await fetch(FONT_CSS, { cache: 'reload' });
    if (!resp || !resp.ok) return;
    const text = await resp.clone().text();
    await cache.put(FONT_CSS, resp);
    const urls = [...text.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/["']/g, ''));
    await Promise.all(urls.map(async url => {
      try {
        const font = await fetch(url, { mode: 'cors', cache: 'reload' });
        if (font && (font.ok || font.type === 'opaque')) await cache.put(url, font);
      } catch { /* system fonts still render the UI */ }
    }));
  } catch { /* fonts are optional */ }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const isAsset = sameOrigin && /\.(?:png|jpe?g|gif|webp|svg|ico)$/i.test(url.pathname);

  if (req.mode === 'navigate' || (sameOrigin && isShellPath(url.pathname))) {
    event.respondWith(networkFirst(req, { navigation: req.mode === 'navigate' }));
  } else if (isAsset || isFont) {
    event.respondWith(staleWhileRevalidate(req));
  }
});

function isShellPath(pathname) {
  return /\/(?:index\.html|manifest\.json|styles\.css|[^/]+\.(?:js|json))$/i.test(pathname)
    || pathname.endsWith('/');
}

async function networkFirst(req, { navigation }) {
  const cache = await caches.open(CACHE);
  try {
    const resp = await fetch(req);
    if (resp && resp.ok) cache.put(req, resp.clone()).catch(() => {});
    return resp;
  } catch {
    const cached = await cache.match(req);
    if (cached) return cached;
    if (navigation) {
      return (await cache.match('./index.html'))
        || (await cache.match('./'))
        || offlineResponse();
    }
    return offlineResponse();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const refresh = fetch(req).then(resp => {
    if (resp && (resp.ok || resp.type === 'opaque')) cache.put(req, resp.clone()).catch(() => {});
    return resp;
  }).catch(() => null);
  if (cached) return cached;
  const resp = await refresh;
  return resp || offlineResponse();
}

function offlineResponse() {
  return new Response('Offline', {
    status: 503,
    statusText: 'Offline',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
