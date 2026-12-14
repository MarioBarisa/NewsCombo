<template>
  <Teleport to="body">
    <Transition enter-active-class="transition-opacity duration-150 ease-[ease]"
                leave-active-class="transition-opacity duration-100 ease-[ease]"
                enter-from-class="opacity-0" leave-to-class="opacity-0">
      <div v-if="isOpen" class="modal modal-open modal-bottom sm:modal-middle" @click.self="closeModal">
        <div :class="{ 'focus-reader': focusMode }" class="modal-box max-w-4xl w-[96%] md:w-[90%] lg:w-[85%] max-h-[92dvh] sm:max-h-[88vh] md:max-h-[90vh] p-0 relative flex flex-col overflow-hidden rounded-2xl md:rounded-3xl mx-auto shadow-2xl mb-4 sm:mb-0">
          <button @click="closeModal" class="btn btn-sm btn-circle btn-ghost absolute right-3 top-3 z-50 bg-base-200/50 hover:bg-base-300 backdrop-blur-sm" aria-label="Zatvori">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div class="flex gap-2 items-center py-3 px-4 pr-14 bg-base-100">
            <button class="btn btn-sm" :class="{ 'btn-primary': focusMode }" :aria-pressed="focusMode" title="Fokus (F)" aria-keyshortcuts="F" @click="focusMode = !focusMode">Fokus</button>
            <button class="btn btn-ghost btn-sm" aria-label="Manji tekst" :disabled="reader.size <= 14" title="Manji tekst (−)" aria-keyshortcuts="-" @click="resizeText(-2)">A−</button>
            <button class="btn btn-ghost btn-sm" aria-label="Veći tekst" :disabled="reader.size >= 28" title="Veći tekst (+)" aria-keyshortcuts="Plus =" @click="resizeText(2)">A+</button>
            <button class="btn btn-sm font-serif" aria-label="Serifni font" :aria-pressed="reader.serif" :class="{ 'btn-primary': reader.serif }" title="Promijeni font (T)" aria-keyshortcuts="T" @click="toggleFont">Aa</button>
          </div>
          <div class="flex-1 min-h-0 overflow-y-auto bg-base-100">
            <article class="max-w-4xl mx-auto px-5 sm:px-8 md:px-12 py-8 md:py-10">
              <figure v-if="!focusMode && articleImage && !imageError" class="mb-6 mx-0">
                <img :src="articleImage" :alt="newsItem?.title"
                  class="w-full rounded-xl shadow-sm object-contain max-h-[350px] bg-base-200/50"
                  @error="handleImageError" loading="eager" />
              </figure>

              <header class="mb-6">
                <h1 class="text-3xl sm:text-4xl font-bold mb-4 leading-snug text-base-content tracking-tight">
                  {{ newsItem?.title }}
                </h1>
                <div v-if="!focusMode" class="flex flex-wrap justify-between items-center gap-4 bg-base-200/50 rounded-r border-l-4 border-primary pl-4 pr-3 py-3 w-full">
                  <div class="flex flex-wrap gap-4 text-sm opacity-80 items-center">
                    <div v-if="articleAuthor" class="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24"
                        stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span class="font-semibold">{{ articleAuthor }}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24"
                        stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                      </svg>
                      <span class="font-semibold">{{ articleSource }}</span>
                    </div>
                    <div v-if="newsItem?.pubDate" class="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24"
                        stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <time>{{ formatDate(newsItem.pubDate) }}</time>
                    </div>
                    <span class="badge badge-sm font-medium border-none hidden sm:inline-flex" :class="enhancedContent ? 'bg-success/20 text-success' : 'bg-info/20 text-info'">
                      {{ enhancedContent ? 'Cijeli članak' : 'Samo RSS' }}
                    </span>
                    <MatchScore v-if="comboScore" :score="comboScore" />
                  </div>
                </div>
              </header>

              <!-- članak Body -->
              <div class="prose prose-lg max-w-none">
                <!--summary -->
                <div v-if="articleSummary"
                  class="lead text-xl font-medium text-base-content/80 mb-6 p-4 bg-primary/5 border-l-4 border-primary rounded-r">
                  {{ articleSummary }}
                </div>

                <!--glavni dio članka -->
                <div :style="{ fontSize: reader.size + 'px', fontFamily: reader.serif ? 'Georgia, serif' : 'inherit' }" class="article-content text-base-content leading-relaxed space-y-5 text-lg [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-primary" v-html="articleContent">
                </div>

                <!-- članak loading indikator -->
                <div v-if="isEnhancing" class="mt-6 p-4 bg-info/10 rounded-lg flex items-center gap-3 animate-pulse">
                  <span class="loading loading-spinner loading-sm text-primary"></span>
                  <span class="text-sm">Učitavam cijeli članak s izvorne stranice...</span>
                </div>

                <!-- uspjeh indicator -->
                <div v-if="!focusMode && enhancedContent && !isEnhancing"
                  class="mt-6 p-4 bg-success/10 rounded-lg flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-success" viewBox="0 0 20 20"
                    fill="currentColor">
                    <path fill-rule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clip-rule="evenodd" />
                  </svg>
                  <span class="text-sm text-success font-medium">✓ Cijeli članak uspješno učitan</span>
                </div>
              </div>

              <!-- kategorija -->
              <div v-if="newsItem?.categories?.length" class="mt-10 pt-6 border-t border-base-300">
                <h3 class="text-sm font-bold opacity-60 mb-3 uppercase tracking-wide">Kategorije</h3>
                <div class="flex flex-wrap gap-2">
                  <span v-for="(category, idx) in newsItem.categories" :key="idx" class="badge badge-outline badge-lg">
                    {{ category }}
                  </span>
                </div>
              </div>

              <!-- čitaj više -->
              <div
                class="mt-12 p-8 bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 rounded-2xl text-center border border-primary/20">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto mb-4 text-primary" fill="none"
                  viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <h3 class="text-xl font-bold mb-2">Pogledaj originalni članak</h3>
                <p class="mb-6 opacity-80 text-sm">Posjetite izvornu stranicu za komentare i dodatne medije</p>
                <a :href="newsItem?.link" target="_blank" rel="noopener noreferrer"
                  class="btn btn-primary btn-lg gap-2 shadow-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24"
                    stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Otvori na {{ getDomain(newsItem?.link) }}
                </a>
              </div>

              <div class="h-4"></div>
            </article>
          </div>
          <div v-if="!focusMode" class="shrink-0 bg-base-100/95 backdrop-blur-lg border-t border-base-300 px-6 py-3 flex justify-between items-center shadow-lg z-10">
            <div class="flex gap-2">
              <button @click="toggleLike" :disabled="!canReact"
                :aria-pressed="isLiked" aria-label="Sviđa mi se" class="btn btn-sm btn-circle tooltip tooltip-top"
                :class="isLiked ? 'btn-error' : 'btn-ghost'"
                :data-tip="isLiked ? 'Makni srce' : 'Sviđa mi se'">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" :fill="isLiked ? 'currentColor' : 'none'"
                  viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </button>
              <button @click="toggleDislike" :disabled="!canReact"
                :aria-pressed="isDisliked" aria-label="Ne sviđa mi se" class="btn btn-sm btn-circle tooltip tooltip-top"
                :class="isDisliked ? 'btn-neutral' : 'btn-ghost'"
                :data-tip="isDisliked ? 'Poništi' : 'Ne sviđa mi se'">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24"
                  stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <button @click="toggleBookmark" :disabled="!canReact || bookmarks.loading || bookmarks.pending.has(newsItem?.link)"
                :aria-pressed="isBookmarked" aria-label="Spremi članak" class="btn btn-sm btn-circle tooltip tooltip-top ml-2"
                :class="isBookmarked ? 'btn-primary' : 'btn-ghost'" data-tip="Spremi za kasnije">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" :fill="isBookmarked ? 'currentColor' : 'none'"
                  viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round"
                    d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>
              <a v-if="newsItem?.link" :href="newsItem.link" target="_blank" rel="noopener noreferrer"
                class="btn btn-sm btn-circle btn-primary tooltip" data-tip="Otvori original">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
            <div class="hidden sm:flex text-xs opacity-60 items-center gap-2">
              <kbd class="kbd kbd-sm">ESC</kbd>
              <span>za zatvaranje</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>


<script setup>
import MatchScore from './MatchScore.vue';
import { useReaderStore } from '../stores/readerStore';
import { useArticleActions } from '../Services/articleActions';
const reader = useReaderStore();
const actions = useArticleActions();
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { API_URL } from '../config.js';
import { sanitizeContent, escapeHtml, safeArticleUrl } from '../Services/articleHtml.js';
import { useBookmarkStore } from '../stores/bookmarkStore.js';
import { useTasteStore } from '../stores/tasteStore.js';

const props = defineProps({
  newsItem: {
    type: Object,
    default: null
  },
  isOpen: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])
const taste = useTasteStore()
const focusMode = ref(false)
const imageError = ref(false)
const isEnhancing = ref(false)
const enhancedContent = ref('')
const bookmarks = useBookmarkStore()
const canReact = computed(() => Boolean(props.newsItem?.link && props.newsItem.link !== '#'))
const isBookmarked = computed(() => bookmarks.links.has(props.newsItem?.link))
let contentController = null
let contentGeneration = 0

const isLiked = computed(() => (props.newsItem?.link ? taste.isLiked(props.newsItem.link) : false))
const isDisliked = computed(() => (props.newsItem?.link ? taste.isDisliked(props.newsItem.link) : false))

// personalna ocjena (dodjeljuje je rankFeed u NewsCombo feedu)
const comboScore = computed(() => (taste.hasEnoughData && props.newsItem?._combo ? taste.scoreFor(props.newsItem) : null))

const BACKEND_PROXY = `${API_URL}/proxy-article?url=`;


const articleImage = computed(() => {
  return props.newsItem?.enclosure?.link ||
    props.newsItem?.thumbnail ||
    props.newsItem?.image ||
    props.newsItem?.['media:thumbnail']?.$?.url ||
    props.newsItem?.['media:content']?.$?.url ||
    extractImageFromHtml(props.newsItem?.description || props.newsItem?.content || '')
})

const articleAuthor = computed(() => {
  return props.newsItem?.author ||
    props.newsItem?.creator ||
    props.newsItem?.['dc:creator'] ||
    ''
})

const articleSource = computed(() => {
  return props.newsItem?.source || getDomain(props.newsItem?.link)
})

const articleSummary = computed(() => {
  const summary = props.newsItem?.contentSnippet ||
    props.newsItem?.summary ||
    ''

  if (!summary) return ''

  const cleaned = summary.replace(/<[^>]*>/g, '').trim()
  return cleaned.length > 500 ? cleaned.substring(0, 500) + '...' : cleaned
})

const articleContent = computed(() => {
  if (enhancedContent.value) {
    return enhancedContent.value
  }
  let content = props.newsItem?.['content:encoded'] ||
    props.newsItem?.content ||
    props.newsItem?.description ||
    ''

  if (!content) return '<p class="opacity-60">Učitavam cijeli članak...</p>'

  content = cleanHtml(content)
  if (!content.includes('<p>')) {
    const paragraphs = content.split(/\n\n+/).filter(p => p.trim().length > 30)
    content = paragraphs.map(p => `<p>${p.trim()}</p>`).join('')
  }

  return content
})

const closeModal = () => {
  emit('close')
}

const extractImageFromHtml = (html) => {
  if (!html) return null
  const imgRegex = /<img[^>]+src=["']([^"']+)["']/i
  const match = html.match(imgRegex)
  return match ? match[1] : null
}

const cleanHtml = html => sanitizeContent(html, props.newsItem?.link || props.newsItem?.sourceUrl)

const formatDate = (dateString) => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('hr-HR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (e) {
    return dateString
  }
}

const getDomain = (url) => {
  if (!url) return ''
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return ''
  }
}

const handleImageError = () => {
  imageError.value = true
}

const enhanceContent = async (article, controller, generation) => {
  if (!safeArticleUrl(article?.link)) return

  isEnhancing.value = true

  try {

        let htmlContent = await fetchWithProxy(article.link, controller.signal);
    if (generation !== contentGeneration || controller.signal.aborted) return


    if (htmlContent) {
      const parser = new DOMParser()
      const doc = parser.parseFromString(htmlContent, 'text/html')
      const selectors = [
        'article',
        '[itemprop="articleBody"]',
        '.article-body',
        '.article-content',
        '.post-content',
        '.entry-content',
        '[role="article"]',
        'main article',
        '.content-body',
        '#article-content',
        '.article__content', 
        '.single-article__content', 
        '.story-body', 
        '.c-article-body',
        'div[data-component="text-block"]' 
      ]


      for (const selector of selectors) {
        const element = doc.querySelector(selector)
        if (element) {
          // ukloni nepotrebne elemente
          element.querySelectorAll('script, style, iframe, .ad, .advertisement, .social-share, .related-posts').forEach(el => el.remove())

          // dohvati paragrafe
          const paragraphs = Array.from(element.querySelectorAll('p, h2, h3, blockquote, ul, ol'))
            .filter(el => {
              const text = el.textContent.trim()
              return text.length > 40 && !text.includes('cookie') && !text.includes('newsletter')
            })
            .map(el => {
              const tagName = el.tagName.toLowerCase()
              const text = escapeHtml(el.textContent.trim())

              if (tagName === 'h2') return `<h2 class="text-2xl font-bold mt-6 mb-3">${text}</h2>`
              if (tagName === 'h3') return `<h3 class="text-xl font-bold mt-4 mb-2">${text}</h3>`
              if (tagName === 'blockquote') return `<blockquote class="border-l-4 border-primary pl-4 italic my-4">${text}</blockquote>`
              if (tagName === 'ul' || tagName === 'ol') {
                const items = Array.from(el.querySelectorAll('li')).map(li => `<li>${escapeHtml(li.textContent.trim())}</li>`).join('')
                return tagName === 'ul' ? `<ul class="list-disc pl-6 my-3">${items}</ul>` : `<ol class="list-decimal pl-6 my-3">${items}</ol>`
              }

              return `<p class="mb-4">${text}</p>`
            })
            .slice(0, 30)

          if (paragraphs.length > 5) {
            enhancedContent.value = sanitizeContent(paragraphs.join(''), article.link)
            return
          }
        }
      }
    }
  } catch (error) {
    console.warn('Greška pri učitavanju:', error.message)
  } finally {
    if (generation === contentGeneration) isEnhancing.value = false
  }
}


const fetchWithProxy = async (url, signal) => {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) controller.abort();
  else signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${BACKEND_PROXY}${encodeURIComponent(url)}`, {
      headers: { Accept: 'text/html', Authorization: `Bearer ${localStorage.getItem('token')}` },
      signal: controller.signal
    });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
};

const toggleLike = () => {
  actions.react(props.newsItem, true)
}

const toggleDislike = () => {
  actions.react(props.newsItem, false)
}

// toggle bookmarka
const toggleBookmark = () => actions.bookmark(props.newsItem, enhancedContent.value)

function resizeText(change) {
  reader.size = Math.min(28, Math.max(14, reader.size + change))
  reader.save()
}

function toggleFont() {
  reader.serif = !reader.serif
  reader.save()
}

function handleReaderKey(event) {
  if (!props.isOpen || event.defaultPrevented || event.isComposing) return
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
  if (event.target.closest?.('input, textarea, select, [contenteditable]')) return

  const key = event.key.toLowerCase()
  if (key === 'escape') closeModal()
  else if (key === 'f' && !event.repeat) focusMode.value = !focusMode.value
  else if (key === 't' && !event.repeat) toggleFont()
  else if (key === '-') resizeText(-2)
  else if (key === '+' || key === '=') resizeText(2)
  else return
  event.preventDefault()
}

watch([() => props.isOpen, () => props.newsItem], ([open, article], previous, onCleanup) => {
  contentGeneration++
  const generation = contentGeneration
  contentController?.abort()
  enhancedContent.value = ''
  isEnhancing.value = false
  imageError.value = false
  document.body.style.overflow = open ? 'hidden' : ''
  focusMode.value = false
  if (!open || !article) return
  reader.markRead(article)
  if (article.link) taste.recordOpen(article)
  if (article.hasFullContent) return
  contentController = new AbortController()
  const controller = contentController
  void enhanceContent(article, controller, generation)
  onCleanup(() => controller.abort())
})

onMounted(() => {
  void bookmarks.init()
  void taste.init()
  window.addEventListener('keydown', handleReaderKey)
})

onUnmounted(() => {
  contentGeneration++
  contentController?.abort()
  window.removeEventListener('keydown', handleReaderKey)
  document.body.style.overflow = ''
})
</script>

<style scoped>
.modal-open {
  pointer-events: auto;
}

.modal-box {
  animation: modalSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: scale(0.96) translateY(-10px);
  }

  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.prose p {
  margin-bottom: 1.25rem;
  line-height: 1.8;
}

.article-content :deep(p) {
  margin-bottom: 1.5rem;
  line-height: 1.8;
}

.article-content :deep(h2) {
  font-size: 1.75rem;
  font-weight: 700;
  margin-top: 2rem;
  margin-bottom: 1rem;
}

.article-content :deep(h3) {
  font-size: 1.5rem;
  font-weight: 700;
  margin-top: 1.5rem;
  margin-bottom: 0.75rem;
}

.article-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 0.5rem;
  margin: 1.5rem 0;
}

.article-content :deep(blockquote) {
  padding-left: 1rem;
  margin: 1.5rem 0;
  font-style: italic;
  opacity: 0.8;
}

.article-content :deep(ul),
.article-content :deep(ol) {
  margin: 1rem 0;
  padding-left: 2rem;
}

.article-content :deep(li) {
  margin-bottom: 0.5rem;
}

.lead {
  font-size: 1.125rem;
  line-height: 1.75;
}

@media (max-width: 375px) {
  .prose-lg {
    font-size: 0.875rem;
    /* manji tekst članka */
  }

  .flex-wrap {
    gap: 0.5rem;
    /* manji razmak između meta info */
  }
}
.focus-reader {
  width: 100vw;
  max-width: none;
  height: 100dvh;
  max-height: 100dvh;
  border-radius: 0;
}
.focus-reader article { max-width: 46rem; margin-inline: auto; }
</style>
