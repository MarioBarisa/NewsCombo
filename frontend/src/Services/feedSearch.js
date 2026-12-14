export function normalize(value) {
  return String(value || '').toLocaleLowerCase('hr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');
}

function score(value, term) {
  const text = normalize(value);
  if (!term) return 0;
  if (text === term) return 3;
  if (text.startsWith(term)) return 2;
  return text.includes(term) ? 1 : 0;
}

export function searchFeeds(groups, feeds, query) {
  const term = normalize(query.trim());
  const sources = [];
  const matches = [];
  for (const feed of feeds) {
    const url = normalize(feed.url).replace(/^https?:\/\/(www\.)?/, '');
    const rank = Math.max(score(feed.name, term), score(feed.domain, term), score(url, term),
      score(feed.url, term));
    if (!term || rank) sources.push({ feed, rank });
  }
  for (const group of groups) {
    const names = group.feeds.map(feed => feed.name);
    const rank = score(group.name, term);
    if (term && !rank && !names.some(name => normalize(name).includes(term))) continue;
    let hint = names.slice(0, 3).join(', ');
    if (names.length > 3) hint += ' +' + (names.length - 3);
    matches.push({ group, rank, hint: hint || 'Prazna grupa' });
  }
  sources.sort((a, b) => b.rank - a.rank);
  matches.sort((a, b) => b.rank - a.rank);
  const sourcesFirst = sources.length > 0 && !!term && sources[0].rank >= (matches[0]?.rank || 0);
  return { sources, matches, sourcesFirst };
}
