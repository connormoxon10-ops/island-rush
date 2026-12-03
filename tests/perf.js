/* Where a frame's time goes, driving through Fairhaven with traffic and people about: the JavaScript (Chrome's CPU profiler: the functions with
   the most self time), every render pass timed with a GPU sync (shadow map, scene, mirror, probe, post), draw calls and triangles.
   Software GL inflates the GPU numbers, but relative costs hold.   usage: QUALITY=high node tests/perf.js ; FRAMES=n, W, H */
const { chromium } = require('playwright'); const path = require('path');
const QUALITY = process.env.QUALITY || 'high', FRAMES = +process.env.FRAMES || 90, W = +process.env.W || 1280, H = +process.env.H || 720, SYNC = process.env.SYNC !== '0';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + String(e.stack || e).slice(0, 600)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((q) => { window.__noAdapt = true; try { localStorage.setItem('island-rush-v1', JSON.stringify({ set: { quality: q, traffic: 'high', peds: 'high', cycle: 0 } })); } catch (e) { /* ignore */ } }, QUALITY);
  await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await page.waitForFunction(() => window.__ready || window.__bootError, null, { timeout: 170000 });
  await page.evaluate(() => {
    const g = window.__game; g.App.start(); window.requestAnimationFrame = () => 0; window.__now = performance.now();
    const T = g.towns[6], P = {}; g.findNearestRoadPoint(T.cx + T.cell * 0.37, T.cz + T.cell * 0.21, P); g.spawnAt(P.x, P.z, Math.atan2(P.tx, P.tz)); g.loadAround(P.x, P.z, 40); g.App.tod = 17.5;
    window.__run = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.key('KeyW', true); g.frame(window.__now); } };
    window.__run(60);
  });
  /* JS: a CPU profile over the frames (no GPU syncs, so the GPU's queue doesn't show as JS time) */
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  const js = await page.evaluate((n) => { const t = performance.now(); window.__run(n); return (performance.now() - t) / n; }, FRAMES);
  const { profile } = await cdp.send('Profiler.stop');
  const self = {}, total = profile.endTime - profile.startTime, byId = {}; for (const n of profile.nodes) byId[n.id] = n;
  const dt = profile.timeDeltas, cnt = {}; profile.samples.forEach((id, i) => { cnt[id] = (cnt[id] || 0) + (dt[i] || 0); });
  for (const id in cnt) { const n = byId[id], f = n.callFrame, k = (f.functionName || '(anon)') + ' :' + (f.lineNumber + 1); self[k] = (self[k] || 0) + cnt[id]; }
  const top = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 28);
  console.log('JS per frame (no GPU sync): ' + js.toFixed(1) + ' ms over ' + FRAMES + ' frames; self time by function:');
  for (const [k, v] of top) console.log('  ' + (v / 1000 / FRAMES).toFixed(2).padStart(6) + ' ms  ' + (100 * v / total).toFixed(1).padStart(5) + '%  ' + k);
  /* GPU: every render call timed with a sync */
  if (SYNC) {
    const r = await page.evaluate((n) => {
      const g = window.__game, R = g.renderer, gl = R.getContext(), px = new Uint8Array(4), orig = R.render.bind(R), acc = {}, sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let frameMs = 0, calls = 0, tris = 0;
      R.render = function (sc, cam) {
        const rt = R.getRenderTarget(), key = (sc.isScene && sc.children.length > 30 ? 'scene' : 'post') + (rt ? (rt.isWebGLCubeRenderTarget ? ':cube' : ':rt' + (rt.width < 400 ? 'Small' : '')) : ':screen') + (cam.isOrthographicCamera ? ':ortho' : '');
        sync(); const t = performance.now(); const c0 = R.info.render.calls; orig(sc, cam); sync(); const d = performance.now() - t;
        const a = acc[key] || (acc[key] = { ms: 0, n: 0, calls: 0 }); a.ms += d; a.n++; a.calls += R.info.render.calls - c0;
      };
      for (let i = 0; i < n; i++) { window.__now += 1000 / 30; g.key('KeyW', true); sync(); const t = performance.now(); g.frame(window.__now); sync(); frameMs += performance.now() - t; calls += R.info.render.calls; tris += R.info.render.triangles; }
      R.render = orig;
      return { frame: frameMs / n, calls: calls / n, tris: tris / n, acc, sm: R.shadowMap.enabled, smSize: g.L.sun.shadow.mapSize.x, px: R.domElement.width + 'x' + R.domElement.height };
    }, Math.min(FRAMES, 40));
    console.log('\nWith GPU sync: ' + r.frame.toFixed(1) + ' ms/frame at ' + r.px + ', ' + Math.round(r.calls) + ' draw calls, ' + Math.round(r.tris / 1000) + 'k triangles, shadow map ' + r.smSize);
    for (const [k, a] of Object.entries(r.acc).sort((x, y) => y[1].ms - x[1].ms)) console.log('  ' + (a.ms / Math.min(FRAMES, 40)).toFixed(1).padStart(6) + ' ms/frame  ' + String(a.n).padStart(4) + ' renders  ' + String(Math.round(a.calls / a.n)).padStart(5) + ' calls each  ' + k);
  }
  console.log(logs.length ? logs.slice(0, 5).join('\n') : 'no page errors');
  await browser.close();
})();
