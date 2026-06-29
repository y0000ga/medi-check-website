<template>
  <div class="px-4 py-6 md:px-6 lg:px-8">

    <!-- Back -->
    <NuxtLink
      :to="ROUTE.medication.list()"
      class="mb-5 inline-flex items-center gap-1.5 text-sm text-on-surface-variant
             transition-colors hover:text-on-surface"
    >
      <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
      藥品
    </NuxtLink>

    <!-- Title -->
    <h1 class="mb-6 text-2xl font-bold text-on-surface">新增藥品</h1>

    <!-- Step progress -->
    <div class="mb-8">
      <StepProgress :steps="STEPS" :current="currentStep" />
    </div>

    <!-- ─────────────────────────────────────────
         Step 0: 選擇照護對象
    ───────────────────────────────────────── -->
    <div v-if="currentStep === 0" class="space-y-4">
      <div class="rounded-2xl bg-surface-card p-5">
        <h2 class="mb-1 text-base font-semibold text-on-surface">選擇照護對象</h2>
        <p class="mb-4 text-sm text-on-surface-variant">請選擇此藥品所屬的照護對象</p>

        <!-- Search -->
        <UInput
          v-model="patientSearch"
          placeholder="搜尋姓名..."
          icon="i-heroicons-magnifying-glass"
          class="mb-4"
        />

        <!-- Patient list -->
        <div class="flex flex-col gap-2">
          <button
            v-for="patient in pagedPatients"
            :key="patient.id"
            type="button"
            class="flex items-center gap-3 rounded-xl p-3 text-left transition-colors"
            :class="selectedPatient?.id === patient.id
              ? 'bg-brand-container ring-1 ring-brand'
              : 'hover:bg-surface'"
            @click="selectedPatient = patient"
          >
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full
                     bg-brand-container text-sm font-semibold text-brand"
            >{{ patient.name.charAt(0) }}</div>
            <div class="min-w-0 flex-1">
              <p class="font-medium text-on-surface">{{ patient.name }}</p>
              <p v-if="patient.relation" class="text-sm text-on-surface-variant">{{ patient.relation }}</p>
            </div>
            <UIcon
              v-if="selectedPatient?.id === patient.id"
              name="i-heroicons-check-circle"
              class="h-5 w-5 shrink-0 text-brand"
            />
          </button>

          <div v-if="filteredPatients.length === 0" class="py-6 text-center text-sm text-on-surface-variant">
            找不到符合的照護對象
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="totalPatientPages > 1" class="mt-4 flex items-center justify-center gap-1">
          <button
            class="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
            :class="patientsPage === 1 ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface'"
            @click="patientsPrev"
          >
            <UIcon name="i-heroicons-chevron-left" class="h-4 w-4" />
          </button>
          <span class="px-2 text-sm text-on-surface-variant">
            {{ patientsPage }} / {{ totalPatientPages }}
          </span>
          <button
            class="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
            :class="patientsPage === totalPatientPages ? 'cursor-not-allowed opacity-40' : 'hover:bg-surface'"
            @click="patientsNext"
          >
            <UIcon name="i-heroicons-chevron-right" class="h-4 w-4" />
          </button>
        </div>

        <p v-if="step0Error" class="mt-3 text-sm text-app-error">{{ step0Error }}</p>
      </div>
    </div>

    <!-- ─────────────────────────────────────────
         Step 1: 填寫藥品資料
    ───────────────────────────────────────── -->
    <div v-else-if="currentStep === 1" class="space-y-4">
      <div class="rounded-2xl bg-surface-card p-5">
        <h2 class="mb-1 text-base font-semibold text-on-surface">填寫藥品資料</h2>
        <p class="mb-5 text-sm text-on-surface-variant">請輸入正確的藥品資訊以建立提醒。</p>

        <div class="space-y-4">
          <UFormGroup label="藥品名稱" required :error="formErrors.name">
            <UInput
              v-model="form.name"
              placeholder="例如：阿斯匹靈"
              icon="i-heroicons-archive-box"
              @update:model-value="formErrors.name = undefined"
            />
          </UFormGroup>

          <UFormGroup label="藥品劑型" required :error="formErrors.dosageForm">
            <USelect
              v-model="form.dosageForm"
              :options="dosageFormOptions"
              @update:model-value="formErrors.dosageForm = undefined"
            />
          </UFormGroup>

          <!-- Tip -->
          <div class="flex items-start gap-2.5 rounded-xl bg-brand-container/50 px-4 py-3 text-sm text-brand">
            <UIcon name="i-heroicons-information-circle" class="mt-0.5 h-4 w-4 shrink-0" />
            <span>溫馨提示：請依照藥袋或醫囑指示填寫，確保資料正確。</span>
          </div>

          <UFormGroup label="備註（選填）">
            <UTextarea
              v-model="form.notes"
              :rows="3"
              placeholder="輸入服藥注意事項，例如：飯後服用、避免葡萄柚等..."
            />
          </UFormGroup>
        </div>
      </div>
    </div>

    <!-- ─────────────────────────────────────────
         Step 2: 確認送出
    ───────────────────────────────────────── -->
    <div v-else-if="currentStep === 2" class="space-y-4">
      <div class="rounded-2xl bg-surface-card p-5">
        <h2 class="mb-1 text-base font-semibold text-on-surface">確認送出</h2>
        <p class="mb-5 text-sm text-on-surface-variant">請確認以下資料無誤後送出。</p>

        <dl class="divide-y divide-outline-variant">
          <div class="flex items-center justify-between py-3">
            <dt class="text-sm text-on-surface-variant">照護對象</dt>
            <dd class="flex items-center gap-1.5 text-sm font-medium text-on-surface">
              <div class="flex h-6 w-6 items-center justify-center rounded-full bg-brand-container text-xs font-semibold text-brand">
                {{ selectedPatient?.name.charAt(0) }}
              </div>
              {{ selectedPatient?.name }}{{ selectedPatient?.relation ? `（${selectedPatient.relation}）` : '' }}
            </dd>
          </div>
          <div class="flex items-center justify-between py-3">
            <dt class="text-sm text-on-surface-variant">藥品名稱</dt>
            <dd class="text-sm font-medium text-on-surface">{{ form.name }}</dd>
          </div>
          <div class="flex items-center justify-between py-3">
            <dt class="text-sm text-on-surface-variant">藥品劑型</dt>
            <dd class="flex items-center gap-2 text-sm font-medium text-on-surface">
              <div
                class="flex h-6 w-6 items-center justify-center rounded-full"
                :class="getFormMeta(form.dosageForm).bgClass"
              >
                <UIcon
                  :name="getFormMeta(form.dosageForm).icon"
                  class="h-3.5 w-3.5"
                  :class="getFormMeta(form.dosageForm).textClass"
                />
              </div>
              {{ form.dosageForm }}
            </dd>
          </div>
          <div class="py-3">
            <dt class="mb-1 text-sm text-on-surface-variant">備註</dt>
            <dd class="text-sm" :class="form.notes ? 'text-on-surface' : 'text-on-surface-variant'">
              {{ form.notes || '（無）' }}
            </dd>
          </div>
        </dl>
      </div>
    </div>

    <!-- ── Action buttons ── -->
    <div class="mt-6 flex items-center gap-3">
      <UButton
        v-if="currentStep > 0"
        variant="outline"
        class="flex-1 sm:flex-none"
        @click="currentStep--"
      >
        <template #leading><UIcon name="i-heroicons-arrow-left" class="h-4 w-4" /></template>
        上一步
      </UButton>

      <div class="flex-1" />

      <UButton
        v-if="currentStep < STEPS.length - 1"
        class="flex-1 sm:flex-none"
        color="primary"
        :disabled="currentStep === 0 && !selectedPatient"
        @click="handleNext"
      >
        下一步
        <template #trailing><UIcon name="i-heroicons-arrow-right" class="h-4 w-4" /></template>
      </UButton>

      <UButton
        v-else
        class="flex-1 sm:flex-none"
        color="primary"
        :loading="isSubmitting"
        @click="handleSubmit"
      >
        確認新增
        <template #trailing><UIcon name="i-heroicons-check" class="h-4 w-4" /></template>
      </UButton>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { DOSAGE_FORMS, getFormMeta } from '~/utils/mockMedications'

interface PatientOption { id: string; name: string; relation?: string }

useHead({ title: '新增藥品 — Medi Check' })

const router = useRouter()
const { request } = useApi()
const toast = useToast()

const STEPS = ['選擇照護對象', '填寫藥品資料', '確認送出']

const PATIENTS_PAGE_SIZE = 6

// ── Step 0 state ────────────────────────────────────────────────────────
const patients        = ref<PatientOption[]>([])
const patientSearch   = ref('')
const patientsPage    = ref(1)
const selectedPatient = ref<PatientOption | null>(null)
const step0Error      = ref('')

onMounted(async () => {
  try {
    const res = await request<PatientOption[]>('/patients/options')
    if (res.success && res.data) patients.value = res.data
    else toast.add({ title: '無法載入照護對象', description: res.error?.message, color: 'red' })
  } catch (err) {
    toast.add({ title: '無法載入照護對象', description: extractApiError(err), color: 'red' })
  }
})

const filteredPatients = computed(() => {
  const q = patientSearch.value.trim().toLowerCase()
  return q ? patients.value.filter(p => p.name.toLowerCase().includes(q)) : patients.value
})

const totalPatientPages = computed(() =>
  Math.max(1, Math.ceil(filteredPatients.value.length / PATIENTS_PAGE_SIZE))
)

const pagedPatients = computed(() =>
  filteredPatients.value.slice(
    (patientsPage.value - 1) * PATIENTS_PAGE_SIZE,
    patientsPage.value * PATIENTS_PAGE_SIZE,
  )
)

const patientsPrev = () => { if (patientsPage.value > 1) patientsPage.value-- }
const patientsNext = () => { if (patientsPage.value < totalPatientPages.value) patientsPage.value++ }

watch(patientSearch, () => { patientsPage.value = 1 })

// ── Step 1 state ────────────────────────────────────────────────────────
const currentStep  = ref(0)
const isSubmitting = ref(false)

const form = reactive({ name: '', dosageForm: '', notes: '' })
const formErrors = reactive<{ name?: string; dosageForm?: string }>({})

const dosageFormOptions = [
  { label: '請選擇劑型', value: '' },
  ...DOSAGE_FORMS.map(f => ({ label: f, value: f })),
]

// ── Navigation ──────────────────────────────────────────────────────────
const handleNext = () => {
  if (currentStep.value === 0) {
    if (!selectedPatient.value) { step0Error.value = '請先選擇照護對象'; return }
    step0Error.value = ''
  }

  if (currentStep.value === 1) {
    let ok = true
    if (!form.name.trim()) { formErrors.name       = '請輸入藥品名稱'; ok = false }
    if (!form.dosageForm)  { formErrors.dosageForm = '請選擇藥品劑型'; ok = false }
    if (!ok) return
  }

  currentStep.value++
}

const handleSubmit = async () => {
  if (!selectedPatient.value) return
  isSubmitting.value = true
  try {
    const res = await request<{ id: string }>(`/patients/${selectedPatient.value.id}/medications`, {
      method: 'POST',
      body: {
        name:        form.name.trim(),
        dosage_form: form.dosageForm,
        ...(form.notes.trim() ? { note: form.notes.trim() } : {}),
      },
    })
    if (!res.success) {
      toast.add({ title: '新增失敗', description: res.error?.message, color: 'red' })
      return
    }
    toast.add({ title: '藥品已新增', color: 'green' })
    await router.push(ROUTE.medication.list())
  } catch (err) {
    toast.add({ title: '新增失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmitting.value = false
  }
}
</script>
