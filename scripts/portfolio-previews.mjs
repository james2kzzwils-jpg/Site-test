// Run after changing portfolio assets. Check in the small maps so builds
// and cold page requests don't depend on an encoder or a warm image cache.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';

const covers = {};
const gallery = {};
const sources = new Set();
for (const lang of ['en', 'ru']) {
  const { works } = JSON.parse(readFileSync('src/i18n/' + lang + '.json', 'utf8'));
  for (const project of works.projects) {
    for (const src of JSON.stringify(project).match(/\/works\/[\w./-]+\.(?:webp|jpg|png|mp4)/g) ?? []) {
      sources.add(src);
    }
  }
}
for (const src of [...sources].sort()) {
  const file = 'public' + src;
  const video = src.endsWith('.mp4');
  const { streams: [stream] } = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,duration', '-of', 'json', file,
  ]));
  const { width, height } = stream;
  const size = video ? 96 : 24;
  const seek = video ? ['-ss', String(Math.min(1, Number(stream.duration) * 0.25))] : [];
  const frame = execFileSync('ffmpeg', [
    '-nostdin', '-loglevel', 'error', ...seek, '-i', file, '-frames:v', '1',
    '-vf', 'scale=' + size + ':' + size + ':force_original_aspect_ratio=decrease',
    '-c:v', 'libwebp', '-quality', '55', '-f', 'webp', 'pipe:1',
  ]);
  if (!frame.length) throw new Error('Empty preview for ' + src);
  const map = src.includes('/cover.') ? covers : gallery;
  map[src] = {
    width, height,
    ...(video ? { bytes: statSync(file).size } : {}),
    preview: 'data:image/webp;base64,' + frame.toString('base64'),
  };
}
for (const [name, map] of Object.entries({ covers, gallery })) {
  writeFileSync('src/lib/' + name + '.json', JSON.stringify(map, null, 2) + '\n');
  console.log(name, Object.keys(map).length);
}
