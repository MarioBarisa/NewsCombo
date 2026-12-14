import { useReaderStore } from '../stores/readerStore.js';
import { useTasteStore } from '../stores/tasteStore.js';
import { useBookmarkStore } from '../stores/bookmarkStore.js';

export function useArticleActions() {
  const reader = useReaderStore();
  const taste = useTasteStore();
  const bookmarks = useBookmarkStore();

  async function react(article, heart) {
    const liked = taste.isLiked(article.link);
    const disliked = taste.isDisliked(article.link);
    const toggle = heart ? taste.toggleHeart : taste.toggleDislike;
    await toggle(article);
    reader.notify('', () => {
      if (liked) return taste.toggleHeart(article);
      if (disliked) return taste.toggleDislike(article);
      return toggle(article);
    });
  }

  async function bookmark(article, body) {
    if (bookmarks.loading || bookmarks.pending.has(article.link)) return;
    const result = await bookmarks.toggle(article, body);
    if (!result) {
      reader.notify('Promjena nije spremljena. Pokušaj ponovno.');
      return;
    }
    const saved = bookmarks.links.has(article.link);
    if (!saved && !result.removed) return;
    reader.notify(saved ? '' : 'Članak uklonjen.', () => {
      if (bookmarks.links.has(article.link) !== saved) return;
      if (!saved) return bookmarks.restore(result.removed);
      return bookmarks.toggle(article, body);
    });
  }

  return { react, bookmark };
}
