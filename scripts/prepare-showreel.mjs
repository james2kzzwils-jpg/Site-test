import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, statSync, unlinkSync } from 'node:fs';

const source = 'public/showreel/Andrey Epov Showreel.mp4';
const output = 'public/showreel/web';
const hash = createHash('sha256').update(readFileSync(source)).update(readFileSync(new URL(import.meta.url))).digest('hex').slice(0, 12);
const target = output + '-' + hash;
const args = [
  '-i', source, '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264',
  '-threads', '4', '-preset', 'fast', '-crf', '24', '-maxrate', '2000k',
  '-bufsize', '3000k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  '-c:a', 'aac', '-b:a', '128k',
];

function encode(extension, options) {
  const file = target + extension;
  if (existsSync(file) && statSync(file).size) return;
  const tmp = output + '-tmp-' + process.pid + extension;
  try {
    const run = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', ...options, tmp], { stdio: 'inherit' });
    if (run.status !== 0 || !statSync(tmp).size) throw new Error('FFmpeg unavailable or conversion failed');
    renameSync(tmp, file);
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp);
  }
}

try {
  encode('.mp4', args);
  encode('.jpg', ['-ss', '4', '-i', source, '-frames:v', '1', '-q:v', '4']);
  process.env.NEXT_PUBLIC_REEL_BASE = '/' + target.slice('public/'.length);
  console.log('Web showreel:', target, statSync(target + '.mp4').size, 'bytes');
} catch (error) {
  console.warn(error.message, '— using original showreel on demand.');
  delete process.env.NEXT_PUBLIC_REEL_BASE;
}
