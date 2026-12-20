import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import sharp from 'sharp';
import en from '../src/i18n/en.json' with { type: 'json' };
import ru from '../src/i18n/ru.json' with { type: 'json' };

const origin = process.env.TEST_ORIGIN;

test('the three WebGL fallbacks have transparent edges and the same dimensions', async () => {
  for (let i = 0; i < 3; i++) {
    const file = 'public/artist/cast-' + i + '.webp';
    const image = sharp(file);
    const meta = await image.metadata();
    assert.equal(meta.hasAlpha, true);
    assert.equal(meta.width, 940);
    assert.equal(meta.height, 940);
    assert.equal((await image.extractChannel('alpha').raw().toBuffer())[0], 0);
    assert.ok(statSync(file).size < 200_000);
  }
});

test('the mobile landscape is lighter and the social image matches the sharing format', async () => {
  const bytes = name => statSync('public/artist/' + name + '.webp').size;
  assert.ok(bytes('alpine-small') < 60_000);
  assert.ok(bytes('alpine-small') < bytes('alpine'));
  const { width, height } = await sharp('public/artist/social.jpg').metadata();
  assert.deepEqual([width, height], [1200, 630]);
});

for (const [path, dict, name] of [['', en, 'Andrey Epov'], ['/ru', ru, 'Андрей Епов']]) {
  test(name + ' has crawlable work, navigation, FAQ and contact links before JS', { skip: !origin }, async () => {
    const response = await fetch(origin + path + (path ? '' : '/'));
    assert.equal(response.status, 200);
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.ok(html.includes('>' + name + '</h1>'));
    assert.ok(html.includes('/artist/cast-0.webp'));
    assert.ok(html.includes('/artist/social.jpg'));
    for (const project of dict.works.projects) {
      assert.ok(html.includes('href="' + path + '/works/' + project.id + '"'), project.id);
    }
    for (const id of ['works', 'services', 'about', 'faq', 'contact', 'brief', 'schedule']) {
      assert.ok(html.includes('id="' + id + '"'), id);
    }
    assert.ok(html.includes('mailto:' + dict.contact.info.email));
    assert.ok(html.includes('href="/portal/login"'));
    assert.ok(html.includes(dict.faq.items[0].q));
    assert.doesNotMatch(html, /<video[^>]+src="\/showreel\//);
    assert.equal((await fetch(origin + path + '/works/missing-project')).status, 404);
  });
}
