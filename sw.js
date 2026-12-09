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
const CACHE = 'fitwin-v23';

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

const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;900&family=Inter:wght@400;500;600&display=swap';

const IMAGES = [
  './images/day3-ex1-alt.jpg',
  './images/day3-ex1.jpg',
  './images/day3-ex2-alt.jpg',
  './images/day3-ex2.jpg',
  './images/day3-ex3-alt.jpg',
  './images/day3-ex3.jpg',
  './images/day3-ex4-alt.jpg',
  './images/day3-ex4.jpg',
  './images/day3-ex5-alt.jpg',
  './images/day3-ex5.jpg',
  './images/day3-ex6-alt.jpg',
  './images/day3-ex6.jpg',
  './images/day3-ex7-alt.jpg',
  './images/day3-ex7.jpg',
  './images/day3-ex8-alt.jpg',
  './images/day3-ex8.jpg',
  './images/day4-ex1-alt.jpg',
  './images/day4-ex1.jpg',
  './images/day4-ex2-alt.jpg',
  './images/day4-ex2.jpg',
  './images/day4-ex3-alt.jpg',
  './images/day4-ex3.jpg',
  './images/day4-ex4-alt.jpg',
  './images/day4-ex4.jpg',
  './images/day4-ex5-alt.jpg',
  './images/day4-ex5.jpg',
  './images/day4-ex6-alt.jpg',
  './images/day4-ex6.jpg',
  './images/day5-ex1-alt.jpg',
  './images/day5-ex2-alt.jpg',
  './images/day5-ex4-alt.jpg',
  './images/day5-ex5-alt.jpg',
  './images/day5-ex6-alt.jpg',
  './images/gifs/9090-hip.gif',
  './images/gifs/arnold-press.gif',
  './images/gifs/bench-dips.gif',
  './images/gifs/bicycle-crunch.gif',
  './images/gifs/birddog-anim.gif',
  './images/gifs/burpee-anim.gif',
  './images/gifs/bw-squat.gif',
  './images/gifs/cable-row.gif',
  './images/gifs/calf-raise.gif',
  './images/gifs/cat-cow.gif',
  './images/gifs/chest-press.gif',
  './images/gifs/db-bench.gif',
  './images/gifs/db-curl.gif',
  './images/gifs/dead-bug.gif',
  './images/gifs/face-pull.gif',
  './images/gifs/glute-bridge.gif',
  './images/gifs/hammer-curl.gif',
  './images/gifs/hamstring-scoop.gif',
  './images/gifs/highknees-anim.gif',
  './images/gifs/incline-db-press.gif',
  './images/gifs/incline-pushup.gif',
  './images/gifs/jacks-anim.gif',
  './images/gifs/lat-pulldown.gif',
  './images/gifs/lateral-raise.gif',
  './images/gifs/leg-curl.gif',
  './images/gifs/leg-extension.gif',
  './images/gifs/leg-press.gif',
  './images/gifs/leg-raises.gif',
  './images/gifs/mountain-climbers.gif',
  './images/gifs/oh-triceps-ext.gif',
  './images/gifs/pike-pushup.gif',
  './images/gifs/plank.gif',
  './images/gifs/pool-1arm-row.gif',
  './images/gifs/pool-bb-row.gif',
  './images/gifs/pool-bb-shoulder.gif',
  './images/gifs/pool-bb-squat.gif',
  './images/gifs/pool-bench.gif',
  './images/gifs/pool-bulgarian.gif',
  './images/gifs/pool-cable-lateral.gif',
  './images/gifs/pool-conc-curl.gif',
  './images/gifs/pool-crossover.gif',
  './images/gifs/pool-db-flyes.gif',
  './images/gifs/pool-db-lunge.gif',
  './images/gifs/pool-dips.gif',
  './images/gifs/pool-front-raise.gif',
  './images/gifs/pool-goblet.gif',
  './images/gifs/pool-hanging-raise.gif',
  './images/gifs/pool-hip-thrust.gif',
  './images/gifs/pool-incline-curl.gif',
  './images/gifs/pool-oh-rope.gif',
  './images/gifs/pool-pec-deck.gif',
  './images/gifs/pool-preacher.gif',
  './images/gifs/pool-pullups.gif',
  './images/gifs/pool-rear-delt.gif',
  './images/gifs/pool-rev-pushdown.gif',
  './images/gifs/pool-reverse-flyes.gif',
  './images/gifs/pool-russian.gif',
  './images/gifs/pool-seated-calf.gif',
  './images/gifs/pool-seated-curl.gif',
  './images/gifs/pool-skullcrusher.gif',
  './images/gifs/pool-straightarm.gif',
  './images/gifs/pool-upright-row.gif',
  './images/gifs/pool-vbar.gif',
  './images/gifs/prep-armcircles.gif',
  './images/gifs/prep-bandpull.gif',
  './images/gifs/prep-behindhead.gif',
  './images/gifs/prep-bicepstretch.gif',
  './images/gifs/prep-calfstretch.gif',
  './images/gifs/prep-cheststretch.gif',
  './images/gifs/prep-hipflexor.gif',
  './images/gifs/prep-jumprope.gif',
  './images/gifs/prep-latstretch.gif',
  './images/gifs/prep-quadstretch.gif',
  './images/gifs/prep-seatedham.gif',
  './images/gifs/prep-shouldercircles.gif',
  './images/gifs/prep-shoulderstretch.gif',
  './images/gifs/prep-tricepstretch.gif',
  './images/gifs/prep-upperback.gif',
  './images/gifs/pushdown.gif',
  './images/gifs/pushup.gif',
  './images/gifs/rdl.gif',
  './images/gifs/real-birddog.gif',
  './images/gifs/real-burpee.gif',
  './images/gifs/real-buttkicks.gif',
  './images/gifs/real-catcow.gif',
  './images/gifs/real-chair.gif',
  './images/gifs/real-downdog.gif',
  './images/gifs/real-highknees.gif',
  './images/gifs/real-jacks.gif',
  './images/gifs/real-jog.gif',
  './images/gifs/real-mtnclimb.gif',
  './images/gifs/real-pigeon.gif',
  './images/gifs/real-squatjump.gif',
  './images/gifs/real-sun.gif',
  './images/gifs/real-thoracic.gif',
  './images/gifs/real-triangle.gif',
  './images/gifs/real-warrior2.gif',
  './images/gifs/reverse-lunge.gif',
  './images/gifs/rope-pushdown.gif',
  './images/gifs/seated-db-press.gif',
  './images/gifs/shoulder-press-machine.gif',
  './images/gifs/side-plank.gif',
  './images/gifs/skater-hops.gif',
  './images/gifs/squat-jumps.gif',
  './images/gifs/step-up.gif',
  './images/gifs/sun-anim.gif',
  './images/gifs/thoracic-anim.gif',
  './images/gifs/walking-lunge.gif',
  './images/gifs/wide-lat-pulldown.gif',
  './images/gifs/worlds-greatest.gif',
  './images/home/9090-hip.jpg',
  './images/home/bicycle-crunch.jpg',
  './images/home/bw-squat.jpg',
  './images/home/cat-cow.jpg',
  './images/home/dead-bug.jpg',
  './images/home/glute-bridge.jpg',
  './images/home/hamstring-scoop.jpg',
  './images/home/ill-birddog.jpg',
  './images/home/ill-burpee.jpg',
  './images/home/ill-chair.jpg',
  './images/home/ill-downdog.jpg',
  './images/home/ill-highknees.jpg',
  './images/home/ill-jacks.jpg',
  './images/home/ill-pigeon.jpg',
  './images/home/ill-sun.jpg',
  './images/home/ill-thoracic.jpg',
  './images/home/ill-triangle.jpg',
  './images/home/ill-warrior2.jpg',
  './images/home/leg-raises.jpg',
  './images/home/mountain-climbers.jpg',
  './images/home/pike-pushup.jpg',
  './images/home/plank.jpg',
  './images/home/pushup.jpg',
  './images/home/reverse-lunge.jpg',
  './images/home/side-plank.jpg',
  './images/home/skater-hops.jpg',
  './images/home/squat-jumps.jpg',
  './images/home/worlds-greatest.jpg',
  './images/scene-bike.jpg',
  './images/scene-run.jpg',
  './images/scene-sprint.jpg',
  './images/scene-walk.jpg',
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
