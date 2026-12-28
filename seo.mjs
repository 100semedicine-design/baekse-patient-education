// 주제별 주소(/hypertension-diagnosis 등)마다 검색엔진·카카오톡 미리보기용 제목과 설명을 만듭니다.
const escapeHtml = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function dataArray(html, name) {
  const start = html.indexOf('const ' + name + ' = ');
  if (start < 0) throw new Error('Missing data: ' + name);
  let depth = 0, from = -1, quote = false, escaped = false;
  for (let i = html.indexOf('=', start) + 1; i < html.length; i++) {
    const c = html[i];
    if (quote) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quote = false; continue; }
    if (c === '"') { quote = true; continue; }
    if (c === '[' || c === '{') { if (!depth) from = i; depth++; }
    else if (c === ']' || c === '}') { depth--; if (!depth) return JSON.parse(html.slice(from, i + 1)); }
  }
  throw new Error('Unterminated data: ' + name);
}

const sectionOf = route => {
  const [first] = route.split('-');
  return first;
};

export function collectRoutes(html, site) {
  const routes = {};
  const sectionKeys = Object.keys(site.sections);
  const updatedOf = route => site.updated[sectionKeys.find(key => route === key || route.startsWith(key + '-')) ?? sectionOf(route)] ?? null;
  routes['/'] = { title: '백세 교육서재 | 백세내과의원 환자 교육자료', description: site.description, updated: Object.values(site.updated).sort().at(-1) };
  routes['/research'] = { title: '논문 요약 | 백세 교육서재', description: '체중 관리와 대사질환 관련 주요 연구의 결과와 한계를 환자 눈높이로 요약했습니다.', updated: site.updated.research };
  for (const [key, section] of Object.entries(site.sections)) {
    routes['/' + key] = { title: section.title + ' | 백세 교육서재', description: section.description, updated: site.updated[key] };
  }
  const topicLabels = {};
  for (const match of html.matchAll(/data-topic="([^"]+)" data-topic-group="([^"]+)">([^<]+)</g)) {
    const [, topic, group, label] = match;
    topicLabels[topic] = label.trim();
    const section = site.sections[group];
    routes['/' + topic] = {
      title: label.trim() + ' · ' + section.title + ' | 백세 교육서재',
      description: section.title + ' 환자 교육자료 중 "' + label.trim() + '" 안내입니다. ' + section.description,
      updated: site.updated[group]
    };
  }
  const groups = [
    ['diabetes-medicine', dataArray(html, 'diabetesMedicines')],
    ['dyslipidemia-medicine', dataArray(html, 'lipidMedicines')],
    ['injection', dataArray(html, 'weightInjections')],
    ['endoscopy-gastroscopy', dataArray(html, 'gastroscopyGuides')],
    ['endoscopy-colonoscopy', dataArray(html, 'colonoscopyGuides')],
    ['dyslipidemia-results', dataArray(html, 'lipidResultGuides')],
    ...Object.entries(dataArray(html, 'vaccineProducts')).map(([key, items]) => ['vaccination-' + key, items])
  ];
  for (const [topic, items] of groups) {
    const groupKey = topic === 'injection' ? 'injection' : topic.split('-')[0];
    const section = site.sections[groupKey];
    const parent = topicLabels[topic] ?? section.title;
    for (const item of items) {
      const route = topic + '-' + item.id;
      const name = item.title ?? item.name;
      routes['/' + route] = {
        title: name + ' · ' + parent + ' | 백세 교육서재',
        description: section.title + ' 환자 교육자료 중 ' + parent + ' > ' + name + ' 안내입니다.',
        updated: updatedOf(route)
      };
      for (const sub of item.subguides ?? item.medicines ?? []) {
        routes['/' + route + '-' + sub.id] = {
          title: (sub.title ?? sub.name) + ' · ' + name + ' | 백세 교육서재',
          description: section.title + ' 환자 교육자료 중 ' + name + ' > ' + (sub.title ?? sub.name) + ' 안내입니다.',
          updated: updatedOf(route)
        };
      }
    }
  }
  return routes;
}

// 없어지거나 이름이 바뀐 주소를 지금 주소로 이어 줍니다. 목록은 public.html 의 legacyRoutes 하나로 관리합니다.
export function collectRedirects(html, routes) {
  const redirects = Object.fromEntries(Object.entries(dataArray(html, 'legacyRoutes')).map(([from, to]) => ['/' + from, '/' + to]));
  for (const [from, to] of Object.entries(redirects)) {
    if (routes[from] || !routes[to]) throw new Error('Bad redirect: ' + from + ' -> ' + to);
  }
  return redirects;
}

export function headTags(path, meta, site) {
  const url = site.origin + path;
  const image = site.origin + '/assets/og-image.png';
  return [
    '<title>' + escapeHtml(meta.title) + '</title>',
    '<meta name="description" content="' + escapeHtml(meta.description) + '">',
    '<link rel="canonical" href="' + escapeHtml(url) + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="' + escapeHtml(site.siteName) + '">',
    '<meta property="og:locale" content="ko_KR">',
    '<meta property="og:title" content="' + escapeHtml(meta.title.replace(/ \| 백세 교육서재$/, '')) + '">',
    '<meta property="og:description" content="' + escapeHtml(meta.description) + '">',
    '<meta property="og:url" content="' + escapeHtml(url) + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    ''
  ].join('\n');
}

export function sitemapXml(routes, site) {
  const urls = Object.entries(routes).map(([path, meta]) =>
    '  <url><loc>' + escapeHtml(site.origin + path) + '</loc>' + (meta.updated ? '<lastmod>' + meta.updated + '</lastmod>' : '') + '</url>');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n';
}

export function robotsTxt(site) {
  return 'User-agent: *\nAllow: /\nDisallow: /manage\nDisallow: /api/\n\nSitemap: ' + site.origin + '/sitemap.xml\n';
}
