<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">
    <div class="mx-auto max-w-lg">

      <h1 class="mb-5 text-2xl font-bold text-on-surface">設定</h1>

      <!-- ── User info card ── -->
      <button
        type="button"
        class="mb-6 flex w-full items-center gap-4 rounded-2xl bg-surface-card p-4 shadow-card
               transition-colors hover:bg-surface"
        @click="navigateToProfile"
      >
        <div
          class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full
                 bg-brand-container text-xl font-bold text-brand"
        >{{ userInitial }}</div>
        <div class="min-w-0 flex-1 text-left">
          <p class="font-bold text-on-surface">{{ userName }}</p>
          <p class="mt-0.5 text-sm text-on-surface-variant">{{ userEmail }}</p>
        </div>
        <UIcon name="i-heroicons-chevron-right" class="h-5 w-5 shrink-0 text-on-surface-variant" />
      </button>

      <!-- ── Settings list ── -->
      <div class="overflow-hidden rounded-2xl bg-surface-card shadow-card">

        <!-- 個人資料 -->
        <button
          type="button"
          class="flex w-full items-center gap-3 px-4 py-4 transition-colors hover:bg-surface"
          @click="navigateToProfile"
        >
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100">
            <UIcon name="i-heroicons-user" class="h-4 w-4 text-sky-600" />
          </div>
          <p class="flex-1 text-left text-sm font-medium text-on-surface">個人資料</p>
          <UIcon name="i-heroicons-chevron-right" class="h-4 w-4 text-on-surface-variant" />
        </button>

        <div class="border-t border-outline-variant" />

        <!-- 通知設定 -->
        <button
          type="button"
          class="flex w-full items-center gap-3 px-4 py-4 transition-colors hover:bg-surface"
          @click="navigateToNotifications"
        >
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100">
            <UIcon name="i-heroicons-bell" class="h-4 w-4 text-amber-600" />
          </div>
          <p class="flex-1 text-left text-sm font-medium text-on-surface">通知設定</p>
          <UIcon name="i-heroicons-chevron-right" class="h-4 w-4 text-on-surface-variant" />
        </button>

        <div class="border-t border-outline-variant" />

        <!-- 語言 -->
        <div class="flex items-center gap-3 px-4 py-3">
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100">
            <UIcon name="i-heroicons-globe-alt" class="h-4 w-4 text-teal-600" />
          </div>
          <p class="flex-1 text-sm font-medium text-on-surface">語言</p>
          <USelect
            v-model="language"
            :options="LANGUAGE_OPTIONS"
            size="sm"
            class="w-36"
          />
        </div>

        <div class="border-t border-outline-variant" />

        <!-- 深色模式 -->
        <div class="flex items-center gap-3 px-4 py-4">
          <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
            <UIcon name="i-heroicons-moon" class="h-4 w-4 text-on-surface-variant" />
          </div>
          <div class="flex-1">
            <p class="text-sm font-medium text-on-surface">深色模式</p>
            <p class="text-xs text-on-surface-variant">夜間閱讀更舒適</p>
          </div>
          <UToggle v-model="darkMode" />
        </div>

      </div>

      <!-- ── Danger zone ── -->
      <div class="mt-6">
        <div class="mb-4 border-t border-outline-variant" />
        <button
          type="button"
          class="flex w-full items-center justify-center gap-2 rounded-2xl border-2
                 border-app-error/30 py-3 text-sm font-semibold text-app-error
                 transition-colors hover:bg-app-error/5"
          @click="handleLogout"
        >
          <UIcon name="i-heroicons-arrow-right-on-rectangle" class="h-5 w-5" />
          登出
        </button>
      </div>

      <!-- ── Version ── -->
      <p class="mt-8 text-center text-xs text-on-surface-variant">
        Medi Check v2.4.1 Build 20231027<br />
        © 2024 Medi Check Health
      </p>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

useHead({ title: '設定 — Medi Check' })

const router                          = useRouter()
const { request, clearTokens }        = useApi()
const toast                           = useToast()

const userName  = ref('')
const userEmail = ref('')
const userInitial = computed(() => userName.value.charAt(0) || '?')

onMounted(async () => {
  try {
    const res = await request<{ name: string; email: string }>('/users/me')
    if (res.success && res.data) {
      userName.value  = res.data.name
      userEmail.value = res.data.email
    }
  } catch { /* non-critical — page is still usable */ }
})

const LANGUAGE_OPTIONS = [{ label: '繁體中文（台灣）', value: 'zh-TW' }]
const language = ref('zh-TW')
const darkMode = ref(false)

const navigateToProfile       = () => router.push(ROUTE.setting.profile.edit())
const navigateToNotifications = () => router.push(ROUTE.setting.notifications())

const handleLogout = async () => {
  try {
    await request('/auth/logout', { method: 'POST' })
  } catch { /* ignore — clear tokens regardless */ }
  clearTokens()
  await router.push(ROUTE.login())
}
</script>
