import './prepare-masters.mjs';
import './prepare-showreel.mjs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';

const wideReel = '/showreel/showreel-16x9.mp4';
if (existsSync('public' + wideReel)) process.env.NEXT_PUBLIC_REEL_16X9 ||= wideReel;
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const result = spawnSync(process.execPath, [next, 'build', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
