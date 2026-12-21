// Regenerate when the source edits change. Commit the results so that the
// server doesn't need to launch a video encoder to serve a page.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const gallery = JSON.parse(readFileSync('src/lib/gallery.json', 'utf8'));
const videos = Object.keys(gallery).filter(src => src.endsWith('.mp4'));
const additional = [
  '/process/animatic-breakdown.mp4',
  '/services/01-simulations.mp4',
  '/services/02-full-cycle.mp4',
  '/services/03-product-viz.mp4',
  '/services/04-ai-cg.mp4',
];

// Avoid fades, blank slates and title cards. Times are in seconds.
const positions = {
  '/works/batara-travel/01.mp4': 13.5,
  '/works/cosmos/01.mp4': 101,
  '/works/cosmos/02.mp4': 37,
  '/works/metallplace/01.mp4': 19.5,
  '/works/metallplace/02.mp4': 3,
  '/works/parfume-simulation/vid-01.mp4': 0.3,
  '/works/parfume-simulation/vid-03.mp4': 5.7,
  '/works/thyname-animation/final.mp4': 22.5,
  '/works/thyname-animation/speaking.mp4': 0.3,
  '/services/01-simulations.mp4': 5,
  '/services/02-full-cycle.mp4': 13,
  '/services/04-ai-cg.mp4': 8,
  '/process/animatic-breakdown.mp4': 0.1,
};

function encode(src, options, output, audio = ['-an']) {
  mkdirSync(dirname(output), { recursive: true });
  execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-i', 'public' + src,
    '-map', '0:v:0', ...audio, ...options, output]);
}

for (const src of [...videos, ...additional]) {
  const output = 'public/posters' + src.replace(/\.mp4$/, '.webp');
  encode(src, [
    '-ss', String(positions[src] ?? 1), '-frames:v', '1',
    '-vf', "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease",
    '-c:v', 'libwebp', '-quality', '87',
  ], output);
}

// The service accordion should never pull the 24 MB master on mouseover.
encode('/services/04-ai-cg.mp4', [
  '-vf', 'scale=640:-2,fps=24', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-preset', 'slow', '-crf', '24', '-maxrate', '600k', '-bufsize', '900k', '-movflags', '+faststart',
], 'public/services/04-ai-cg-preview.mp4');

// Use the matching high-resolution source for the muted work card.
encode('/masters/silk.mp4', [
  '-vf', 'scale=800:-2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-preset', 'medium', '-threads', '4', '-crf', '20', '-maxrate', '1300k', '-bufsize', '2200k',
  '-movflags', '+faststart',
], 'public/works/parfume-simulation/preview-hd.mp4');

// Preserve the full 1080p frame and optional audio when the panel is open.
encode('/services/04-ai-cg.mp4', [
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-threads', '4',
  '-crf', '18', '-maxrate', '4300k', '-bufsize', '6000k', '-movflags', '+faststart',
], 'public/services/04-ai-cg-web.mp4', ['-map', '0:a:0?', '-c:a', 'aac', '-b:a', '160k']);
