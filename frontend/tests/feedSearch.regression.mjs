import assert from 'node:assert/strict';
import { searchFeeds } from '../src/Services/feedSearch.js';

const feeds = [
  { name: 'TheHackerNews', domain: 'feeds.example', url: 'https://feeds.example/TheHackerNews' },
  { name: 'Hacker News', domain: 'hnrss.org', url: 'https://hnrss.org/frontpage' }
];
const groups = [{ name: '💻', feeds }, { name: 'Računala', feeds: [] }];
for (const query of ['hacker', 'HACKER NEWS', 'hnrss.org', 'hnrss.org/frontpage', 'https://hnrss.org/frontpage']) {
  const result = searchFeeds(groups, feeds, query);
  assert.equal(result.sourcesFirst, true);
  assert.equal(result.sources[0].feed, feeds[1]);
}
assert.equal(searchFeeds(groups, feeds, 'hacker').matches[0].group, groups[0]);
assert.equal(searchFeeds([{ name: 'Hacker', feeds }], feeds, 'hacker').sourcesFirst, false);
assert.equal(searchFeeds(groups, feeds, 'racunala').matches[0].group, groups[1]);
assert.equal(searchFeeds(groups, feeds, '').sourcesFirst, false);
assert.equal(searchFeeds(groups, feeds, '').sources[0].feed, feeds[0]);
