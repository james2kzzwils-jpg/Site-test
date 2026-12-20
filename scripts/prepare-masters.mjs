// Store the two largest originals as lossless parts outside public/. Only the
// reassembled MP4s are served, so seeking and HTTP range requests still work.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const masters = {
  indigo: '16b525e38a50b42a606ed970d57504804c940ca6fab1811bb7a90752808ce8bb',
  ribbon: 'd1efe0b9c5a387636e60e50bce8a1e364ed58dce0773da3e38bf25afa04da438',
};

mkdirSync('public/masters', { recursive: true });
for (const [name, checksum] of Object.entries(masters)) {
  const dest = 'public/masters/' + name + '.mp4';
  if (existsSync(dest) && createHash('sha256').update(readFileSync(dest)).digest('hex') === checksum) continue;
  const temp = dest + '.' + process.pid + '.tmp';
  const hash = createHash('sha256');
  try {
    const count = name === 'ribbon' ? 3 : 2;
    for (let part = 1; part <= count; part++) {
      const path = fileURLToPath(new URL('../media/' + name + '.mp4.part' + part, import.meta.url));
      const bytes = readFileSync(path);
      hash.update(bytes);
      appendFileSync(temp, bytes, { flag: part === 1 ? 'wx' : 'a' });
    }
    if (hash.digest('hex') !== checksum) throw new Error('Check the media parts for ' + name);
    renameSync(temp, dest);
  } finally {
    if (existsSync(temp)) unlinkSync(temp);
  }
}
