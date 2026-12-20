import '../scripts/prepare-masters.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import sharp from 'sharp';
import en from '../src/i18n/en.json' with { type: 'json' };
import ru from '../src/i18n/ru.json' with { type: 'json' };
import covers from '../src/lib/covers.json' with { type: 'json' };
import gallery from '../src/lib/gallery.json' with { type: 'json' };
import films from '../src/lib/masters.json' with { type: 'json' };

test('portfolio media has a local file, dimensions and an inline preview before hydration', () => {
  for (const { works } of [en, ru]) {
    for (const project of works.projects) {
      const { cover, bento, gallery: frames, moodboard, experiments } = project;
      const items = [cover, ...Object.values(bento ?? {}), ...(frames ?? []), ...(moodboard ?? []), ...(experiments ?? [])];
      for (const src of items) {
        if (typeof src !== 'string' || !src.startsWith('/works/')) continue;
        const data = src === cover ? covers[src] : gallery[src] ?? covers[src];
        assert.ok(existsSync('public' + src), src);
        assert.ok(data?.width > 0 && data.height > 0, 'Run node scripts/portfolio-previews.mjs for ' + src);
        assert.match(data.preview, /^data:image\/webp;base64,UklGR/, src);
      }
    }
  }
});

test('each video has a sharp poster with the same aspect ratio as its source', async () => {
  const cases = Object.entries(gallery).filter(([src]) => src.endsWith('.mp4'));
  for (const [src, frame] of cases) {
    assert.equal(frame.bytes, statSync('public' + src).size, 'Refresh the playback budget for ' + src);
  }
  const landscape = { width: 16, height: 9 };
  const portrait = { width: 9, height: 16 };
  for (const [src, frame] of [
    ...cases,
    ['/process/animatic-breakdown.mp4', landscape],
    ['/services/01-simulations.mp4', landscape],
    ['/services/02-full-cycle.mp4', portrait],
    ['/services/03-product-viz.mp4', portrait],
    ['/services/04-ai-cg.mp4', landscape],
  ]) {
    const file = 'public/posters' + src.replace(/\.mp4$/, '.webp');
    const { width, height, format } = await sharp(file).metadata();
    assert.equal(format, 'webp', file);
    assert.ok(Math.max(width, height) >= 1080, file);
    assert.ok(Math.abs(width / height - frame.width / frame.height) < 0.005, file);
  }
});

test('placement mockups stay wide and lightweight', async () => {
  for (const name of ['cosmos-pavilion', 'cosmos-detail', 'perfume-window', 'hoodi-gallery']) {
    const file = 'public/mockups/' + name + '.webp';
    const { width, height, format } = await sharp(file).metadata();
    assert.equal(format, 'webp', file);
    assert.ok(width >= 1600 && Math.abs(width / height - 16 / 9) < 0.01, file);
    assert.ok(statSync(file).size < 350_000, file);
  }
});

test('master selector describes the actual H.264 files and has lighter versions with sound', async () => {
  assert.equal(new Set(films.map(f => f.src)).size, 4);
  assert.equal(films.filter(f => f.label === '4K').length, 2);
  for (const film of films) {
    const { width, height } = await sharp('public' + film.poster).metadata();
    const bytes = statSync('public' + film.src).size;
    assert.equal(film.mb, Math.round(bytes / 1e6), film.src);
    assert.ok(statSync('public' + film.web).size < bytes / 2, film.web);
    for (const src of [film.src, film.web]) {
      // Check the front-loaded MP4 sample descriptions without reading the entire film.
      const header = Buffer.alloc(128 * 1024);
      const fd = openSync('public' + src, 'r');
      try { readSync(fd, header); } finally { closeSync(fd); }
      assert.ok(header.indexOf('moov') > 0 && header.indexOf('moov') < header.indexOf('mdat'), src);
      const avc = header.indexOf('avc1', header.indexOf('stsd'));
      assert.ok(avc > 0 && header.includes('mp4a'), src);
      const w = header.readUInt16BE(avc + 28);
      const h = header.readUInt16BE(avc + 30);
      assert.ok(Math.abs(w / h - width / height) < 0.005, src);
      if (src === film.src) {
        assert.equal(film.size, w + ' × ' + h, src);
        assert.equal(film.label, Math.min(w, h) >= 2160 && Math.max(w, h) >= 3840 ? '4K' : 'HQ', src);
      }
    }
  }
});

test('detailed stills keep their native dimensions', async () => {
  for (const [path, w, h] of [
    ['parfume-simulation/wide', 3840, 2160], ['hoodi-cloth/wide', 1920, 1080],
    ['parfume-simulation/01', 2160, 2700], ['hoodi-cloth/05', 2160, 2700],
    ['cosmos/on-site', 720, 900],
  ]) {
    const file = (path === 'cosmos/on-site' ? 'public/posters' : 'public') + '/works/' + path + '.webp';
    const { width, height } = await sharp(file).metadata();
    assert.deepEqual([width, height], [w, h], path);
  }
});

const origin = process.env.TEST_ORIGIN;
test('masters support range requests and stay out of the initial page media', { skip: !origin }, async () => {
  for (const film of films) {
    const response = await fetch(origin + film.src, { headers: { Range: 'bytes=0-255' } });
    assert.equal(response.status, 206, film.src);
    assert.equal(response.headers.get('content-range'), 'bytes 0-255/' + statSync('public' + film.src).size);
    assert.equal((await response.arrayBuffer()).byteLength, 256);
  }
  for (const path of ['/ru', '/ru/works/parfume-simulation', '/works/parfume-simulation']) {
    const html = await (await fetch(origin + path)).text();
    assert.doesNotMatch(html, /<(?:source|video|link)\b[^>]+(?:src|href)="\/masters\//);
    assert.match(html, /4K/);
  }
});

test('AI service uses fast-start files within separate preview and playback budgets', () => {
  for (const [version, budget] of [['preview', 1_000_000], ['web', 7_000_000]]) {
    const file = 'public/services/04-ai-cg-' + version + '.mp4';
    const bytes = readFileSync(file);
    assert.ok(bytes.length < budget, file);
    assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'), file);
  }
});
