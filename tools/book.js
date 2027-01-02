// Renders the pictures of the collection (art/book.png) from the game's own models. Needs Playwright.
// Usage: node tools/book.js <url of the running game> <output png>, then save the png as art/book.webp at 960 by 1120.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', e => console.log(e.message)); await p.addInitScript(() => { window.HOLD = true; }); await p.goto(process.argv[2]); await p.waitForFunction('window.READY', null, { timeout: 120000 });
  const png = await p.evaluate(async () => {
    await loadLate(35); for (const q of BOSSES) await loadBoss(q.id);
    const S = 640, rt = new T.WebGLRenderTarget(S, S, { encoding: T.sRGBEncoding }), out = document.createElement('canvas'); out.width = 1920; out.height = 2240; const x = out.getContext('2d'), sc = new T.Scene(), c = new T.PerspectiveCamera(22, 1, .1, 50);
    const key = new T.DirectionalLight(0xfff0e0, 1.5), rim = new T.DirectionalLight(0xff4fc0, .9); key.position.set(-2, 4, 5); rim.position.set(4, 2, -2); sc.add(key, rim, new T.HemisphereLight(0xbfd0ff, 0x403060, .9)); sc.environment = scene.environment; R.setClearColor(0, 0); R.setPixelRatio(1);
    const shot = i => { R.setRenderTarget(rt); R.clear(); R.render(sc, c); const d = new Uint8Array(S * S * 4); R.readRenderTargetPixels(rt, 0, 0, S, S, d); R.setRenderTarget(null); const k = document.createElement('canvas'); k.width = k.height = S; const im = new ImageData(S, S); for (let y = 0; y < S; y++) im.data.set(d.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); k.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(k, i % 6 * 320, (i / 6 | 0) * 320, 320, 320); };
    let i = 0; for (const id of ['walker1', 'runner', 'riot', 'brute', 'bloater', 'spitter', 'screamer', ...BOSSES.map(q => q.id)]) {
      const m = CR[id]; sc.add(m); const big = i > 6 || i === 4, D = i === 9 ? 5.6 : big ? 4.9 : 3.9; put(m, 0, 0, 0, 0, 1, i === 9 ? .95 : -.35); tint(m, 0, 1, 1, 1); VAT.frame(m, 0, i < 7 ? 'grab' : 'idle', .1, false, i < 7 ? 'grab' : 'idle', .1, false, 0, false); flush(m, 1); c.position.set(0, big ? 1.42 : 1.35, D); c.lookAt(0, big ? 1.3 : 1.28, 0); shot(i++); sc.remove(m);
    }
    key.intensity = 3; c.updateProjectionMatrix();
    for (const g of Gear.gun) { g.computeBoundingBox(); const m = new T.Mesh(g, gearMat), q = g.boundingBox, v = q.getCenter(new T.Vector3()), w = q.getSize(new T.Vector3()); m.position.set(-v.x, -v.y, -v.z); const o = new T.Group(); o.add(m); o.rotation.set(.25, 1.15, 0); sc.add(o); const D = Math.max(w.z, w.y * 1.3) * 2.75; c.position.set(0, 0, D); c.lookAt(0, 0, 0); shot(i++); sc.remove(o); }
    return out.toDataURL('image/png');
  });
  fs.writeFileSync(process.argv[3], Buffer.from(png.split(',')[1], 'base64')); await b.close();
})();
