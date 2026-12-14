import { createRouter, createWebHistory } from 'vue-router'
import LandingView from '../views/LandingView.vue'
import { useAuthStore } from '../stores/authStore'

const routes = [
  { path: '/tos', name: 'TermsOfService', component: () => import('../views/TermsOfService.vue') },
  { path: '/privacy', name: 'PrivacyPolicy', component: () => import('../views/PrivacyPolicy.vue') },
  { path: '/landing', name: 'Landing', component: LandingView, meta: { guest: true } },
  { path: '/', name: 'Home', component: () => import('../views/HomeView.vue'), meta: { auth: true } },
  { path: '/profile', name: 'Profile', component: () => import('../views/ProfileView.vue'), meta: { auth: true } },
  { path: '/settings', name: 'Settings', component: () => import('../views/SettingsView.vue'), meta: { auth: true } },
  { path: '/settings/feeds', name: 'SettingsFeeds', component: () => import('../views/SettingsFeeds.vue'), meta: { auth: true } },
  { path: '/bookmarks', name: 'ArticleView', component: () => import('../views/ArticleView.vue'), meta: { auth: true } },
  { path: '/taste', name: 'TasteProfile', component: () => import('../views/TasteProfileView.vue'), meta: { auth: true } }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (from.matched.length === 0) return false
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  
  if (to.meta.auth && !authStore.isAuthenticated) {
    return '/landing'
  } else if (to.meta.guest && authStore.isAuthenticated) {
    return '/'
  }
})

export default router
