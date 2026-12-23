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

test('robots.txt, llms.txt, llms-full.txt and RU GEO signals are live', { skip: !origin }, async () => {
  const robots = await (await fetch(origin + '/robots.txt')).text();
  for (const agent of ['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot']) {
    const idx = robots.indexOf('User-Agent: ' + agent);
    assert.ok(idx !== -1, 'Missing allow rule for ' + agent);
    const slice = robots.slice(idx, idx + 120);
    assert.ok(slice.includes('Allow: /'), agent + ' should allow /');
    assert.ok(slice.includes('Disallow: /portal'), agent + ' should disallow /portal');
  }

  for (const path of ['/llms.txt', '/llms-full.txt']) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
    const text = await res.text();
    assert.ok(text.includes('/ru'), path + ' missing /ru');
    assert.ok(text.includes('/works/cosmos'), path + ' missing /works/cosmos');
    assert.ok(/concert/i.test(text) && /LED/i.test(text), path + ' missing EN event/concert/LED terms');
    assert.ok(/концерт/i.test(text) && /ивент/i.test(text) && /реклам/i.test(text), path + ' missing RU event/concert/ad terms');
  }

  const ruHtml = await (await fetch(origin + '/ru')).text();
  const ld = Array.from(ruHtml.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g), m => JSON.parse(m[1])).flat();
  const person = ld.find(o => o['@type'] === 'Person');
  const service = ld.find(o => o['@type'] === 'ProfessionalService');
  const video = ld.find(o => o['@type'] === 'VideoObject');
  assert.ok(person && person.name === 'Андрей Эпов', 'RU Person JSON-LD name');
  assert.ok(service && service.serviceType?.some(t => /ивент|концерт/i.test(t)), 'RU ProfessionalService serviceType');
  assert.ok(video && video.contentUrl?.includes('Showreel'), 'RU Showreel VideoObject');

  for (const item of ru.faq.items) {
    assert.ok(ruHtml.includes(item.q), 'Missing SSR FAQ question on /ru: ' + item.q);
  }
});
