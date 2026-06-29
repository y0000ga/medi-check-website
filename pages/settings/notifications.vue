<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">
    <div class="mx-auto max-w-lg">

      <!-- Back link -->
      <NuxtLink
        :to="ROUTE.setting.main()"
        class="mb-6 flex items-center gap-1.5 text-sm text-on-surface-variant
               transition-colors hover:text-on-surface"
      >
        <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
        返回設定
      </NuxtLink>

      <h1 class="mb-1 text-2xl font-bold text-on-surface">通知設定</h1>
      <p class="mb-6 text-sm text-on-surface-variant">管理您的提醒偏好，確保健康管理不間斷。</p>

      <!-- Notification items card -->
      <div class="overflow-hidden rounded-2xl bg-surface-card shadow-card">

        <!-- 服藥提醒 -->
        <div class="flex items-center gap-4 px-4 py-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-container">
            <UIcon name="i-heroicons-link" class="h-5 w-5 text-brand" />
          </div>
          <div class="flex-1">
            <p class="font-semibold text-on-surface">服藥提醒</p>
            <p class="mt-0.5 text-sm text-on-surface-variant">在預定服藥時間前通知您服藥</p>
          </div>
          <UToggle v-model="medication" />
        </div>

        <UDivider />

        <!-- 逾時提醒 -->
        <div class="flex items-center gap-4 px-4 py-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
            <UIcon name="i-heroicons-exclamation-circle" class="h-5 w-5 text-app-error" />
          </div>
          <div class="flex-1">
            <p class="font-semibold text-on-surface">逾時提醒</p>
            <p class="mt-0.5 text-sm text-on-surface-variant">服藥時間過後仍未確認時發出提醒</p>
          </div>
          <UToggle v-model="overdue" />
        </div>

        <UDivider />

        <!-- 邀請通知 -->
        <div class="flex items-center gap-4 px-4 py-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
            <UIcon name="i-heroicons-user-plus" class="h-5 w-5 text-on-surface-variant" />
          </div>
          <div class="flex-1">
            <p class="font-semibold text-on-surface">邀請通知</p>
            <p class="mt-0.5 text-sm text-on-surface-variant">收到新的照護邀請時通知您</p>
          </div>
          <UToggle v-model="invitation" />
        </div>

        <UDivider />

        <!-- 每日摘要 -->
        <div class="flex items-center gap-4 px-4 py-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
            <UIcon name="i-heroicons-document-text" class="h-5 w-5 text-on-surface-variant" />
          </div>
          <div class="flex-1">
            <p class="font-semibold text-on-surface">每日摘要</p>
            <p class="mt-0.5 text-sm text-on-surface-variant">每日晚間顯示當日服藥完成率摘要</p>
          </div>
          <UToggle v-model="summary" />
        </div>

      </div>

      <!-- Footer note -->
      <p class="mt-5 text-center text-xs leading-relaxed text-on-surface-variant">
        所有提醒設定將會同步至您的穿戴裝置。<br />
        建議保持通知開啟，以維持最佳照護效果。
      </p>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

useHead({ title: '通知設定 — Medi Check' })

const medication = ref(true)
const overdue    = ref(true)
const invitation = ref(true)
const summary    = ref(false)
</script>
