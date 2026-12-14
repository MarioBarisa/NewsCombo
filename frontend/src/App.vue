<script setup>
import { sessionUserId } from './Services/sessionStorage.js'
import { RouterView } from 'vue-router'
import { onMounted, onUnmounted } from 'vue'
import AppFooter from './components/AppFooter.vue'
import NavBar from './components/NavBar.vue'
import { useThemeStore } from './stores/theme'
import { useFeedsStore } from './stores/feedStore'
import { useAuthStore } from './stores/authStore'

const themeStore = useThemeStore()
const feedsStore = useFeedsStore()
const authStore = useAuthStore()

function checkSession(event) {
  if (event.key !== 'token' && event.key !== null) return
  const token = localStorage.getItem('token')
  if (authStore.token === token) return
  if (!token || !authStore.token || sessionUserId(authStore.token) !== sessionUserId(token)) {
    window.location.reload()
  }
}

onUnmounted(() => window.removeEventListener('storage', checkSession))

onMounted(async() => {
  window.addEventListener('storage', checkSession)
  themeStore.initTheme()
  await authStore.fetchUser().catch(() => {})
  if (authStore.isAuthenticated) {
    // jedina točka inicijalizacije — ostali čekaju ensureReady()
    await feedsStore.ensureReady().catch(() => {})
  }
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
  <NavBar v-if="authStore.isAuthenticated"></NavBar>
  <div class="flex-1 min-w-0"><RouterView /></div>
  <AppFooter />
  </div>
</template>
