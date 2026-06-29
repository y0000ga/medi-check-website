<template>
  <AuthShell>

    <!-- ──────────────────────────────────────────────
         Desktop left brand panel
    ────────────────────────────────────────────── -->
    <template #brand>
      <div class="flex flex-col gap-12">

        <!-- Logo + wordmark -->
        <div class="flex items-center gap-4">
          <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M16 6V26M6 16H26" stroke="white" stroke-width="3.5" stroke-linecap="round"/>
            </svg>
          </div>
          <span class="text-3xl font-bold text-white">Medi Check</span>
        </div>

        <!-- Tagline -->
        <p class="max-w-xs text-lg font-medium leading-relaxed text-white/90">
          輕鬆管理每日服藥，守護自己與家人的健康
        </p>

        <!-- Feature bullets -->
        <ul class="flex flex-col gap-5">
          <li
            v-for="feature in features"
            :key="feature.text"
            class="flex items-center gap-3 text-white/90"
          >
            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <UIcon :name="feature.icon" class="h-5 w-5 text-white" />
            </div>
            <span class="text-base font-medium">{{ feature.text }}</span>
          </li>
        </ul>
      </div>

      <!-- Bottom: trust badge + slide dots -->
      <div class="flex flex-col gap-4">
        <p class="text-xs font-semibold uppercase tracking-widest text-white/50">
          Trusted by 50,000+ users
        </p>
        <div class="flex items-center gap-2" aria-hidden="true">
          <span class="h-2 w-8 rounded-full bg-white"></span>
          <span class="h-2 w-2 rounded-full bg-white/40"></span>
          <span class="h-2 w-2 rounded-full bg-white/40"></span>
        </div>
      </div>
    </template>

    <!-- ──────────────────────────────────────────────
         Form panel (all screen sizes)
    ────────────────────────────────────────────── -->
    <template #form>

      <!-- Mobile / tablet: logo header (hidden on desktop) -->
      <div class="mb-8 flex flex-col items-center gap-2 lg:hidden">
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand shadow-card">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M14 5V23M5 14H23" stroke="white" stroke-width="3" stroke-linecap="round"/>
          </svg>
        </div>
        <h1 class="text-xl font-bold text-brand">Medi Check</h1>
        <p class="text-sm text-on-surface-variant">開始您的個人化健康旅程</p>
      </div>

      <!-- Desktop: page heading (hidden on mobile / tablet) -->
      <div class="mb-8 hidden lg:block">
        <h1 class="text-3xl font-bold text-on-surface">建立您的健康帳號</h1>
        <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">
          開始您的精準用藥管理之旅
        </p>
      </div>

      <!-- Backend error alert -->
      <UAlert
        v-if="formError"
        class="mb-6"
        color="red"
        variant="soft"
        :description="formError"
      />

      <!-- Register form -->
      <form class="flex flex-col gap-5" @submit.prevent="handleRegister">

        <!-- 使用者名稱 -->
        <UFormGroup label="使用者名稱" :error="errors.name">
          <UInput
            v-model="name"
            class="w-full"
            autocomplete="name"
            placeholder="請輸入您的姓名"
            icon="i-heroicons-user"
            @update:model-value="clearFieldError('name')"
          />
        </UFormGroup>

        <!-- 電子郵件 -->
        <UFormGroup label="電子郵件" :error="errors.email">
          <UInput
            v-model="email"
            class="w-full"
            type="email"
            autocomplete="email"
            placeholder="example@email.com"
            icon="i-heroicons-envelope"
            @update:model-value="clearFieldError('email')"
          />
        </UFormGroup>

        <!-- 出生日期 -->
        <UFormGroup label="出生日期" :error="errors.birthday">
          <UInput
            v-model="birthday"
            class="w-full"
            type="date"
            :max="today"
            icon="i-heroicons-calendar-days"
            @update:model-value="clearFieldError('birthday')"
          />
        </UFormGroup>

        <!-- 設定密碼 -->
        <UFormGroup label="設定密碼" :error="errors.password">
          <UInput
            v-model="password"
            class="w-full"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="6–18 個字元，含大寫字母與特殊字元"
            icon="i-heroicons-lock-closed"
            @update:model-value="clearFieldError('password')"
          >
            <template #trailing>
              <button
                type="button"
                class="flex items-center px-1 text-on-surface-variant transition-colors hover:text-on-surface"
                :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'"
                @click="showPassword = !showPassword"
              >
                <UIcon
                  :name="showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'"
                  class="h-5 w-5"
                />
              </button>
            </template>
          </UInput>
        </UFormGroup>

        <!-- 服務條款同意 (checkbox) — between password and confirm password -->
        <UFormGroup :error="errors.terms">
          <label class="flex cursor-pointer items-start gap-3">
            <input
              v-model="agreedToTerms"
              id="terms-checkbox"
              type="checkbox"
              class="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-outline-variant accent-sky-600"
              @change="clearFieldError('terms')"
            />
            <span class="select-none text-sm leading-relaxed text-on-surface-variant">
              我同意
              <NuxtLink
                to="/terms"
                class="text-brand transition-colors hover:text-brand-dark"
                @click.stop
              >服務條款</NuxtLink>
              與
              <NuxtLink
                to="/privacy"
                class="text-brand transition-colors hover:text-brand-dark"
                @click.stop
              >隱私權政策</NuxtLink>
              ，並了解系統將如何保護我的個人醫療數據。
            </span>
          </label>
        </UFormGroup>

        <!-- 確認密碼 -->
        <UFormGroup label="確認密碼" :error="errors.confirmPassword">
          <UInput
            v-model="confirmPassword"
            class="w-full"
            :type="showConfirmPassword ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="請再次輸入密碼"
            icon="i-heroicons-lock-closed"
            @update:model-value="clearFieldError('confirmPassword')"
          >
            <template #trailing>
              <button
                type="button"
                class="flex items-center px-1 text-on-surface-variant transition-colors hover:text-on-surface"
                :aria-label="showConfirmPassword ? '隱藏密碼' : '顯示密碼'"
                @click="showConfirmPassword = !showConfirmPassword"
              >
                <UIcon
                  :name="showConfirmPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'"
                  class="h-5 w-5"
                />
              </button>
            </template>
          </UInput>
        </UFormGroup>

        <!-- Submit -->
        <UButton
          type="submit"
          block
          size="lg"
          color="primary"
          :loading="isSubmitting"
          class="mt-1"
        >
          註冊 →
        </UButton>
      </form>

      <!-- Social login section -->
      <UDivider class="my-6" label="或其他方式註冊" />

      <div class="grid grid-cols-2 gap-3">
        <!-- Google -->
        <UButton
          variant="outline"
          block
          @click="handleSocialLogin('google')"
        >
          <template #leading>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M17.64 9.2045C17.64 8.5663 17.5827 7.9527 17.4764 7.3636H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9454 17.64 9.2045Z" fill="#4285F4"/>
              <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4204 9 14.4204C6.65591 14.4204 4.67182 12.8372 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853"/>
              <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.5932 3.68182 9C3.68182 8.4068 3.78409 7.83 3.96409 7.29V4.9582H0.957273C0.347727 6.1732 0 7.5477 0 9C0 10.4523 0.347727 11.8268 0.957273 13.0418L3.96409 10.71Z" fill="#FBBC05"/>
              <path d="M9 3.5795C10.3214 3.5795 11.5077 4.0336 12.4405 4.9255L15.0218 2.3441C13.4632 0.8918 11.4259 0 9 0C5.48182 0 2.43818 2.0168 0.957275 4.9582L3.96409 7.29C4.67182 5.1627 6.65591 3.5795 9 3.5795Z" fill="#EA4335"/>
            </svg>
          </template>
          Google
        </UButton>

        <!-- Apple -->
        <UButton
          variant="outline"
          block
          @click="handleSocialLogin('apple')"
        >
          <template #leading>
            <svg width="15" height="18" viewBox="0 0 15 18" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12.4146 9.55273C12.4023 7.92676 13.1572 6.7207 14.6035 5.8418C13.7959 4.71094 12.5654 4.08691 10.9307 3.96094C9.38574 3.83789 7.69629 4.84863 7.0957 4.84863C6.45996 4.84863 4.95117 4.00195 3.76172 4.00195C1.30176 4.03711 -0.28418 5.88574 -0.28418 9.62402C-0.28418 10.8242 -0.0781251 12.0654 0.333008 13.3477C0.885742 14.9854 2.91895 18.8555 5.03711 18.7939C6.14063 18.7676 6.9209 18.0293 8.35352 18.0293C9.74121 18.0293 10.4639 18.7939 11.6885 18.7939C13.8271 18.7617 15.6719 15.2314 16.2002 13.5879C13.2725 12.2285 12.4146 9.63184 12.4146 9.55273ZM10.0352 2.73633C11.2305 1.30371 11.1162 0 11.0811 -0.459961C10.0352 -0.400391 8.82227 0.232422 8.12988 1.00781C7.37305 1.83691 6.94238 2.86035 7.03125 4.00195C8.16699 4.09277 9.19629 3.53906 10.0352 2.73633Z"/>
            </svg>
          </template>
          Apple
        </UButton>
      </div>

      <!-- Login link -->
      <p class="mt-8 text-center text-sm text-on-surface-variant">
        已有帳號？
        <NuxtLink
          :to="ROUTE.login()"
          class="font-semibold text-brand transition-colors hover:text-brand-dark"
        >
          登入
        </NuxtLink>
      </p>

      <!-- Copyright -->
      <p class="mt-3 text-center text-xs text-on-surface-variant/60">
        © 2025 Medi Check.
      </p>
    </template>

  </AuthShell>
</template>

<script setup lang="ts">
import AuthShell from '~/components/auth/AuthShell.vue'
import { ROUTE } from '~/constants/route'
import { validateRegisterForm } from '~/utils/registerValidation'

definePageMeta({ layout: 'auth' })

useHead({
  title: '註冊 — Medi Check',
  meta: [{ name: 'description', content: '建立您的帳號，開始管理您的服藥與健康紀錄。' }],
})

const features = [
  { icon: 'i-heroicons-bell-alert', text: '精準定時提醒，不再漏掉任何劑量' },
  { icon: 'i-heroicons-user-group', text: '多位家人管理，遠端掌握健康狀態' },
  { icon: 'i-heroicons-shield-check', text: '醫療級資安保護，您的數據隱私至上' },
]

const name            = ref('')
const email           = ref('')
const birthday        = ref('')
const password        = ref('')
const confirmPassword = ref('')
const agreedToTerms   = ref(false)
const showPassword    = ref(false)
const showConfirmPassword = ref(false)
const isSubmitting    = ref(false)
const formError       = ref('')
const errors = reactive<{
  name?: string
  email?: string
  birthday?: string
  password?: string
  confirmPassword?: string
  terms?: string
}>({})
const router = useRouter()
const { request } = useApi()

const today = new Date().toISOString().slice(0, 10)

const clearFieldError = (field: keyof typeof errors) => {
  if (errors[field]) delete errors[field]
}

const handleRegister = async () => {
  formError.value = ''

  const result = validateRegisterForm({
    name: name.value,
    email: email.value,
    birthday: birthday.value,
    password: password.value,
    confirmPassword: confirmPassword.value,
    agreedToTerms: agreedToTerms.value,
  })

  errors.name            = result.errors.name
  errors.email           = result.errors.email
  errors.birthday        = result.errors.birthday
  errors.password        = result.errors.password
  errors.confirmPassword = result.errors.confirmPassword
  errors.terms           = result.errors.terms

  if (!result.valid) return

  isSubmitting.value = true
  try {
    const res = await request<{ user_id: string; access_token: string; refresh_token: string }>(
      '/auth/sign-up',
      {
        method: 'POST',
        body: {
          name: result.values.name,
          email: result.values.email,
          birth_date: result.values.birthday,
          password: result.values.password,
        },
      }
    )
    if (!res.success) {
      formError.value = res.error?.message ?? '註冊失敗，請確認資料後重試。'
      return
    }
    await router.push(ROUTE.login())
  } catch (err: unknown) {
    formError.value = extractApiError(err) || '註冊失敗，請確認資料後重試。'
  } finally {
    isSubmitting.value = false
  }
}

const handleSocialLogin = (provider: 'google' | 'apple') => {
  console.warn(`[Medi Check] Social login via ${provider} is not yet implemented.`)
}
</script>
