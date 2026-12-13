import test from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/i18n/en.json' with { type: 'json' };
import ru from '../src/i18n/ru.json' with { type: 'json' };

const origin = process.env.TEST_ORIGIN;
const publicSite = 'https://aepovcg.pro';
const ids = dict => dict.works.projects.map(p => p.id).sort();
const paths = ['', '/privacy', ...ids(en).map(id => '/works/' + id)];

test('project identifiers match across locales', () => {
  assert.deepEqual(ids(en), ids(ru));
  assert.equal(new Set(ids(en)).size, ids(en).length);
});

test('sitemap and static HTML agree in both languages', { skip: !origin }, async () => {
  const xml = await (await fetch(origin + '/sitemap.xml')).text();
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
  assert.equal(urls.length, paths.length * 2);
  const titles = new Set();
  for (const path of paths) {
    const links = { en: publicSite + (path || '/'), ru: publicSite + '/ru' + path };
    for (const [lang, url] of Object.entries(links)) {
      assert.ok(urls.includes(url), url);
      const response = await fetch(origin + new URL(url).pathname, {redirect:'manual'});
      assert.equal(response.status, 200, url);
      const html = await response.text();
      assert.ok(html.includes('<html lang="' + lang + '"'), url);
      const tags = html.replaceAll('href="https://aepovcg.pro"', 'href="https://aepovcg.pro/"').match(/<link [^>]+>/g) ?? [];
      assert.ok(tags.some(tag => tag.includes('rel="canonical"') && tag.includes('href="' + url + '"')), url);
      for (const [key, href] of Object.entries({...links, 'x-default': links.en})) {
        assert.ok(tags.some(tag => tag.toLowerCase().includes('hreflang="' + key + '"') && tag.includes('href="' + href + '"')), url);
      }
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
      assert.ok(title && !titles.has(title), url);
      titles.add(title);
      const ld = Array.from(html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g), m => JSON.parse(m[1])).flat();
      if (!path) {
        const list = ld.find(o => o['@type'] === 'ItemList');
        const projects = (lang === 'ru' ? ru : en).works.projects;
        assert.equal(list.numberOfItems, projects.length);
        assert.deepEqual(list.itemListElement.map(i => [i.position, i.name, i.url]),
          projects.map((p, i) => [i + 1, p.title, publicSite + (lang === 'ru' ? '/ru' : '') + '/works/' + p.id]));
      }
      if (!path) assert.equal(ld.find(o => o['@type'] === 'FAQPage').mainEntity[0].name, (lang === 'ru' ? ru : en).faq.items[0].q);
      if (path.startsWith('/works/')) assert.equal(ld.find(o => o['@type'] === 'CreativeWork').url, url);
    }
  }
});
