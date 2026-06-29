<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">
    <div class="mx-auto max-w-3xl">

      <!-- Back link -->
      <NuxtLink
        :to="ROUTE.setting.main()"
        class="mb-6 flex items-center gap-1.5 text-sm text-on-surface-variant
               transition-colors hover:text-on-surface"
      >
        <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
        返回設定
      </NuxtLink>

      <h1 class="mb-1 text-2xl font-bold text-on-surface">個人資料</h1>
      <p class="mb-6 text-sm text-on-surface-variant">管理您的個人資訊與健康聯繫方式</p>

      <!-- Desktop: side-by-side; Mobile: stacked -->
      <div class="flex flex-col gap-6 sm:flex-row sm:items-start">

        <!-- ── Avatar section ── -->
        <div class="flex shrink-0 flex-col items-center gap-3 sm:w-48">
          <div class="relative">
            <div
              class="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full
                     bg-brand-container text-5xl font-bold text-brand"
            >
              <img
                v-if="avatarPreview"
                :src="avatarPreview"
                alt="頭像"
                class="h-full w-full object-cover"
              />
              <span v-else>{{ userInitial }}</span>
            </div>
            <!-- Camera overlay -->
            <button
              type="button"
              class="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center
                     rounded-full bg-brand text-white shadow-md transition-colors hover:bg-brand-dark"
              @click="triggerFileInput"
            >
              <UIcon name="i-heroicons-camera" class="h-4 w-4" />
            </button>
          </div>

          <input
            ref="fileInputRef"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            @change="handleFileChange"
          />

          <button
            type="button"
            class="text-sm font-medium text-brand underline underline-offset-2
                   transition-opacity hover:opacity-70"
            @click="triggerFileInput"
          >上傳照片</button>
          <p class="text-center text-xs text-on-surface-variant">最大 800×800px，JPG、PNG</p>
        </div>

        <!-- ── Form section ── -->
        <div class="flex-1">
          <div class="rounded-2xl bg-surface-card p-5 shadow-card">
            <div class="space-y-4">

              <UFormGroup label="使用者名稱" required :error="formErrors.name">
                <UInput
                  v-model="form.name"
                  placeholder="請輸入姓名"
                  icon="i-heroicons-user"
                  @update:model-value="formErrors.name = undefined"
                />
              </UFormGroup>

              <UFormGroup label="電子郵件" required :error="formErrors.email">
                <UInput
                  v-model="form.email"
                  type="email"
                  placeholder="example@email.com"
                  icon="i-heroicons-envelope"
                  @update:model-value="formErrors.email = undefined"
                />
              </UFormGroup>

              <UFormGroup label="生日" required :error="formErrors.birthday">
                <UInput
                  v-model="form.birthday"
                  type="date"
                  @update:model-value="formErrors.birthday = undefined"
                />
              </UFormGroup>

              <!-- ── Change password (collapsible) ── -->
              <div class="rounded-xl border border-outline-variant">
                <button
                  type="button"
                  class="flex w-full items-center gap-3 px-4 py-3 transition-colors hover:bg-surface"
                  @click="togglePasswordSection"
                >
                  <div class="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-variant">
                    <UIcon name="i-heroicons-lock-closed" class="h-4 w-4 text-on-surface-variant" />
                  </div>
                  <p class="flex-1 text-left text-sm font-medium text-on-surface">修改密碼</p>
                  <UIcon
                    :name="showPassword ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'"
                    class="h-4 w-4 text-on-surface-variant"
                  />
                </button>

                <div v-if="showPassword" class="space-y-3 border-t border-outline-variant px-4 pb-4 pt-3">
                  <UFormGroup label="新密碼" :error="formErrors.newPassword">
                    <UInput
                      v-model="form.newPassword"
                      type="password"
                      placeholder="6–18 個字元，含大寫字母與特殊字元"
                      icon="i-heroicons-key"
                      @update:model-value="formErrors.newPassword = undefined"
                    />
                  </UFormGroup>
                  <UFormGroup label="確認新密碼" :error="formErrors.confirmPassword">
                    <UInput
                      v-model="form.confirmPassword"
                      type="password"
                      placeholder="再次輸入新密碼"
                      icon="i-heroicons-key"
                      @update:model-value="formErrors.confirmPassword = undefined"
                    />
                  </UFormGroup>

                  <!-- Password rules hint -->
                  <div class="flex items-start gap-1.5 text-xs text-on-surface-variant">
                    <UIcon name="i-heroicons-information-circle" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>密碼需 6–18 個字元，包含至少一個大寫字母（A-Z）及特殊字元（!@#$%^&amp;*）</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- Save button -->
          <UButton
            class="mt-5 w-full justify-center"
            size="lg"
            :loading="isSaving"
            @click="handleSave"
          >
            <template #leading><UIcon name="i-heroicons-check" class="h-5 w-5" /></template>
            儲存變更
          </UButton>
        </div>

      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

useHead({ title: '個人資料 — Medi Check' })

const router      = useRouter()
const { request } = useApi()
const toast       = useToast()

const form = reactive({
  name:            '',
  email:           '',
  birthday:        '',
  newPassword:     '',
  confirmPassword: '',
})

interface FormErrors {
  name?: string
  email?: string
  birthday?: string
  newPassword?: string
  confirmPassword?: string
}
const formErrors  = reactive<FormErrors>({})
const userInitial = computed(() => form.name.charAt(0) || '?')
const showPassword  = ref(false)
const isSaving      = ref(false)
const isLoading     = ref(true)
const avatarPreview = ref<string | null>(null)
const fileInputRef  = ref<HTMLInputElement | null>(null)

onMounted(async () => {
  try {
    const res = await request<{
      id: string; name: string; email: string; avatar_url: string | null; birth_date?: string | null
    }>('/users/me')
    if (res.success && res.data) {
      form.name     = res.data.name
      form.email    = res.data.email
      form.birthday = res.data.birth_date
        ? new Date(res.data.birth_date).toISOString().slice(0, 10)
        : ''
      if (res.data.avatar_url) avatarPreview.value = res.data.avatar_url
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})

const triggerFileInput = () => fileInputRef.value?.click()

const handleFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => { avatarPreview.value = ev.target?.result as string }
  reader.readAsDataURL(file)
}

const togglePasswordSection = () => {
  showPassword.value = !showPassword.value
  if (!showPassword.value) {
    form.newPassword = ''; form.confirmPassword = ''
    formErrors.newPassword = undefined; formErrors.confirmPassword = undefined
  }
}

const validatePassword = (pw: string): string => {
  if (pw.length < 6 || pw.length > 18) return '密碼需為 6-18 個字元'
  if (!/[A-Z]/.test(pw)) return '密碼需包含至少一個大寫字母（A-Z）'
  if (!/[!@#$%^&*]/.test(pw)) return '密碼需包含至少一個特殊字元（!@#$%^&*）'
  if (/\s/.test(pw)) return '密碼不允許包含空白字元'
  return ''
}

const handleSave = async () => {
  Object.assign(formErrors, {
    name: undefined, email: undefined, birthday: undefined,
    newPassword: undefined, confirmPassword: undefined,
  })

  let ok = true
  if (!form.name.trim()) { formErrors.name = '請輸入姓名'; ok = false }
  if (!form.email.trim()) {
    formErrors.email = '請輸入電子郵件'; ok = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    formErrors.email = '請輸入有效的電子郵件格式'; ok = false
  }
  if (showPassword.value && form.newPassword) {
    const pwErr = validatePassword(form.newPassword)
    if (pwErr) { formErrors.newPassword = pwErr; ok = false }
    else if (form.newPassword !== form.confirmPassword) {
      formErrors.confirmPassword = '兩次密碼輸入不一致'; ok = false
    }
  }
  if (!ok) return

  isSaving.value = true
  try {
    const body: Record<string, unknown> = {
      name:       form.name.trim(),
      email:      form.email.trim(),
      birth_date: form.birthday ? new Date(form.birthday).toISOString() : null,
    }
    const res = await request('/users/me', { method: 'PATCH', body })
    if (res.success) {
      toast.add({ title: '更新成功', color: 'green' })
      await router.push(ROUTE.setting.main())
    } else {
      toast.add({ title: '更新失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '更新失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}
</script>
