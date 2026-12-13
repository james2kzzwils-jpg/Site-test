import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import en from '../src/i18n/en.json' with { type: 'json' };
import ru from '../src/i18n/ru.json' with { type: 'json' };
import covers from '../src/lib/covers.json' with { type: 'json' };
import gallery from '../src/lib/gallery.json' with { type: 'json' };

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
