<template>
  <div class="flex min-h-screen bg-surface">

    <!-- ──────────────────────────────────────────────
         Sidebar — tablet (64px, icon-only) + desktop (240px, icon+text)
    ────────────────────────────────────────────── -->
    <aside class="hidden md:flex md:flex-col md:w-16 lg:w-60 shrink-0 h-screen sticky top-0
             bg-surface-card border-r border-outline-variant overflow-hidden">
      <!-- Logo -->
      <div class="flex h-16 shrink-0 items-center border-b border-outline-variant
                  justify-center lg:justify-start lg:px-4 lg:gap-3">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true">
            <path d="M10 3V17M3 10H17" stroke="white" stroke-width="2.5" stroke-linecap="round" />
          </svg>
        </div>
        <span class="hidden lg:block text-lg font-bold text-on-surface">Medi Check</span>
      </div>

      <!-- Nav items -->
      <nav class="flex-1 overflow-y-auto py-3 flex flex-col gap-1 px-2">
        <NuxtLink v-for="item in navItems" :key="item.to" :to="item.to" :title="item.label" :class="[
          'flex items-center rounded-xl transition-colors duration-150',
          isActive(item.to)
            ? 'bg-brand-container text-brand'
            : 'text-on-surface-variant hover:bg-surface hover:text-on-surface',
          'h-10 w-10 justify-center md:mx-auto lg:mx-0 lg:h-auto lg:w-full lg:gap-3 lg:px-3 lg:py-2.5 lg:justify-start',
        ]">
          <UIcon :name="item.icon" class="h-5 w-5 shrink-0" />
          <span class="hidden lg:block text-sm font-medium">{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <!-- User + Logout -->
      <div class="shrink-0 border-t border-outline-variant">
        <!-- User info -->
        <div class="flex items-center gap-3 py-3 justify-center lg:justify-start lg:px-4">
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-container text-brand text-sm font-semibold">
            {{ userInitial }}
          </div>
          <div class="hidden lg:block min-w-0">
            <p class="text-sm font-medium text-on-surface truncate">{{ currentUser.name }}</p>
            <p class="text-xs text-on-surface-variant truncate">{{ currentUser.email }}</p>
          </div>
        </div>
        <!-- Logout -->
        <button type="button" :title="'登出'" class="flex w-full items-center gap-3 py-2.5 text-sm text-app-error
                 transition-colors hover:bg-surface-variant
                 justify-center lg:justify-start lg:px-4" @click="handleLogout">
          <UIcon name="i-heroicons-arrow-right-on-rectangle" class="h-5 w-5 shrink-0" />
          <span class="hidden lg:block">登出</span>
        </button>
      </div>
    </aside>

    <!-- ──────────────────────────────────────────────
         Mobile: fixed top header
    ────────────────────────────────────────────── -->
    <header class="md:hidden fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between
             bg-surface-card border-b border-outline-variant px-4">
      <button type="button" class="flex h-9 w-9 items-center justify-center rounded-xl text-on-surface-variant
               transition-colors hover:bg-surface" aria-label="開啟選單" @click="drawerOpen = true">
        <UIcon name="i-heroicons-bars-3" class="h-5 w-5" />
      </button>

      <div class="flex items-center gap-2">
        <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-brand">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true">
            <path d="M9 2.5V15.5M2.5 9H15.5" stroke="white" stroke-width="2.5" stroke-linecap="round" />
          </svg>
        </div>
        <span class="text-base font-bold text-on-surface">Medi Check</span>
      </div>

      <!-- Balancing spacer -->
      <div class="h-9 w-9" aria-hidden="true" />
    </header>

    <!-- ──────────────────────────────────────────────
         Mobile: overlay + slide-in drawer
    ────────────────────────────────────────────── -->
    <Transition name="mc-fade">
      <div v-if="drawerOpen" class="md:hidden fixed inset-0 z-40 bg-on-surface/40" aria-hidden="true"
        @click="drawerOpen = false" />
    </Transition>

    <Transition name="mc-slide">
      <aside v-if="drawerOpen"
        class="md:hidden fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-surface-card shadow-soft"
        aria-label="導覽選單">
        <!-- Drawer top bar -->
        <div class="flex h-14 shrink-0 items-center justify-between border-b border-outline-variant px-4">
          <div class="flex items-center gap-2">
            <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-brand">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true">
                <path d="M9 2.5V15.5M2.5 9H15.5" stroke="white" stroke-width="2.5" stroke-linecap="round" />
              </svg>
            </div>
            <span class="text-base font-bold text-on-surface">Medi Check</span>
          </div>
          <button type="button" class="flex h-9 w-9 items-center justify-center rounded-xl text-on-surface-variant
                   transition-colors hover:bg-surface" aria-label="關閉選單" @click="drawerOpen = false">
            <UIcon name="i-heroicons-x-mark" class="h-5 w-5" />
          </button>
        </div>

        <!-- User info -->
        <div class="flex items-center gap-3 border-b border-outline-variant px-4 py-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full
                      bg-brand-container text-brand text-base font-semibold">
            {{ userInitial }}
          </div>
          <div class="min-w-0">
            <p class="text-sm font-medium text-on-surface truncate">{{ currentUser.name }}</p>
            <p class="text-xs text-on-surface-variant truncate">{{ currentUser.email }}</p>
          </div>
        </div>

        <!-- Nav -->
        <nav class="flex-1 overflow-y-auto py-3 px-3 flex flex-col gap-1">
          <NuxtLink v-for="item in navItems" :key="item.to" :to="item.to" :class="[
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
            isActive(item.to)
              ? 'bg-brand-container text-brand'
              : 'text-on-surface-variant hover:bg-surface hover:text-on-surface',
          ]">
            <UIcon :name="item.icon" class="h-5 w-5 shrink-0" />
            {{ item.label }}
          </NuxtLink>
        </nav>

        <!-- Logout -->
        <div class="shrink-0 border-t border-outline-variant p-3">
          <button type="button" class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium
                   text-app-error transition-colors hover:bg-surface-variant" @click="handleLogout">
            <UIcon name="i-heroicons-arrow-right-on-rectangle" class="h-5 w-5 shrink-0" />
            登出
          </button>
        </div>
      </aside>
    </Transition>

    <!-- ──────────────────────────────────────────────
         Main content
    ────────────────────────────────────────────── -->
    <main class="flex-1 overflow-y-auto pt-14 md:pt-0">
      <slot />
    </main>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

const route = useRoute()
const router = useRouter()
const { request, clearTokens, getRefreshToken } = useApi()

const drawerOpen = ref(false)

const currentUser = reactive({ name: '', email: '' })
const userInitial = computed(() => currentUser.name.charAt(0) || '?')

onMounted(async () => {
  try {
    const res = await request<{ id: string; patient_id: string | null; email: string; name: string; avatar_url: string | null; is_email_verified: boolean; status: string }>('/users/me')
    if (res.success && res.data) {
      currentUser.name  = res.data.name
      currentUser.email = res.data.email
    }
  } catch {
    // auth middleware handles redirect on 401
  }
})

const navItems = [
  { label: '首頁', icon: 'i-heroicons-home', to: '/' },
  { label: '藥品', icon: 'i-heroicons-link', to: ROUTE.medication.list() },
  { label: '排程', icon: 'i-heroicons-clock', to: ROUTE.schedule.list() },
  { label: '照護關係', icon: 'i-heroicons-user-group', to: ROUTE.careRelationships.list() },
  { label: '歷史紀錄', icon: 'i-heroicons-calendar-days', to: ROUTE.history.list() },
  { label: '設定', icon: 'i-heroicons-cog-6-tooth', to: ROUTE.setting.main() },
]

const isActive = (to: string): boolean => {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(to + '/')
}

const handleLogout = async () => {
  drawerOpen.value = false
  try {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      await request('/auth/logout', { method: 'POST', body: { refresh_token: refreshToken } })
    }
  } catch {
    // ignore logout API errors — clear tokens regardless
  } finally {
    clearTokens()
    await router.push(ROUTE.login())
  }
}

watch(() => route.path, () => {
  drawerOpen.value = false
})
</script>

<style scoped>
.mc-fade-enter-active,
.mc-fade-leave-active {
  transition: opacity 0.2s ease;
}

.mc-fade-enter-from,
.mc-fade-leave-to {
  opacity: 0;
}

.mc-slide-enter-active,
.mc-slide-leave-active {
  transition: transform 0.25s ease;
}

.mc-slide-enter-from,
.mc-slide-leave-to {
  transform: translateX(-100%);
}
</style>
