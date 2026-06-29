<template>
  <div class="px-4 py-6 md:px-6 lg:px-8">

    <!-- Back -->
    <NuxtLink
      :to="med ? ROUTE.medication.detail(med.id) : ROUTE.medication.list()"
      class="mb-5 inline-flex items-center gap-1.5 text-sm text-on-surface-variant
             transition-colors hover:text-on-surface"
    >
      <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
      {{ med ? med.name : '藥品' }}
    </NuxtLink>

    <h1 class="mb-6 text-2xl font-bold text-on-surface">編輯藥品</h1>

    <!-- Not found -->
    <div v-if="!isLoading && !med" class="flex flex-col items-center py-16 text-center">
      <div class="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-surface-variant">
        <UIcon name="i-heroicons-exclamation-circle" class="h-12 w-12 text-outline" />
      </div>
      <h2 class="mb-2 text-lg font-semibold text-on-surface">找不到此藥品</h2>
      <p class="mb-6 text-sm text-on-surface-variant">該藥品紀錄不存在或已被移除。</p>
      <UButton variant="outline" :to="ROUTE.medication.list()">回到藥品列表</UButton>
    </div>

    <template v-else-if="med">
      <!-- Form card -->
      <div class="rounded-2xl bg-surface-card p-5">
        <div class="space-y-4">

          <!-- 照護對象 (read-only — patient reassignment not supported via API) -->
          <UFormGroup label="照護對象">
            <USelect v-model="formPatientId" :options="patientOptions" disabled />
          </UFormGroup>

          <!-- 藥品名稱 -->
          <UFormGroup label="藥品名稱" required :error="errors.name">
            <UInput
              v-model="formName"
              placeholder="例如：阿斯匹靈"
              icon="i-heroicons-archive-box"
              @update:model-value="errors.name = undefined"
            />
          </UFormGroup>

          <!-- 劑型 -->
          <UFormGroup label="劑型" required :error="errors.dosageForm">
            <USelect
              v-model="formDosageForm"
              :options="dosageFormOptions"
              @update:model-value="errors.dosageForm = undefined"
            />
          </UFormGroup>

          <!-- 備註 -->
          <UFormGroup label="備註（選填）">
            <UTextarea
              v-model="formNotes"
              :rows="3"
              placeholder="輸入服藥注意事項，例如：飯後服用、避免葡萄柚等..."
            />
          </UFormGroup>
        </div>
      </div>

      <!-- Info cards -->
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div class="flex items-start gap-3 rounded-xl bg-brand-container/40 px-4 py-3">
          <UIcon name="i-heroicons-qr-code" class="mt-0.5 h-5 w-5 shrink-0 text-brand" />
          <div>
            <p class="text-sm font-semibold text-brand">用藥提醒小撇步</p>
            <p class="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
              您可以掃描藥袋上的 QR Code，系統會自動帶入藥品資訊，讓填寫更輕鬆便捷。
            </p>
          </div>
        </div>
        <div class="flex items-start gap-3 rounded-xl bg-surface-variant/60 px-4 py-3">
          <UIcon name="i-heroicons-shield-check" class="mt-0.5 h-5 w-5 shrink-0 text-on-surface-variant" />
          <div>
            <p class="text-sm font-semibold text-on-surface">您的資料受保護</p>
            <p class="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
              所有的藥歷記錄均透過加密處理，僅您與授權的照護者可以查看。
            </p>
          </div>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="mt-6 flex gap-3">
        <UButton
          variant="outline"
          class="flex-1"
          :to="ROUTE.medication.detail(med.id)"
        >取消</UButton>
        <UButton
          class="flex-1"
          color="primary"
          :loading="isSubmitting"
          @click="handleSave"
        >
          <template #leading><UIcon name="i-heroicons-check" class="h-4 w-4" /></template>
          儲存變更
        </UButton>
      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { DOSAGE_FORMS } from '~/utils/mockMedications'

interface MedicationDetail {
  id: string; name: string; dosage_form: string
  patient_id: string; patient_name: string; note: string | null
}

const route  = useRoute()
const router = useRouter()
const id     = computed(() => String(route.params.id ?? ''))
const { request } = useApi()
const toast = useToast()

const isLoading    = ref(false)
const isSubmitting = ref(false)
const errors = reactive<{ name?: string; dosageForm?: string }>({})

const medName      = ref('')
const medId        = ref('')
const formName       = ref('')
const formDosageForm = ref('')
const formNotes      = ref('')
const formPatientId  = ref('')
const patientLabel   = ref('')

const med = computed(() => medId.value ? { id: medId.value, name: medName.value } : null)

onMounted(async () => {
  isLoading.value = true
  try {
    const res = await request<MedicationDetail>(`/medications/${id.value}`)
    if (res.success && res.data) {
      const m = res.data
      medId.value          = m.id
      medName.value        = m.name
      formName.value       = m.name
      formDosageForm.value = m.dosage_form
      formNotes.value      = m.note ?? ''
      formPatientId.value  = m.patient_id
      patientLabel.value   = m.patient_name
    }
  } catch {
    // med stays null → not found state
  } finally {
    isLoading.value = false
  }
})

useHead({ title: computed(() => med.value ? `編輯 ${med.value.name} — Medi Check` : '編輯藥品 — Medi Check') })

const patientOptions = computed(() =>
  patientLabel.value ? [{ label: patientLabel.value, value: formPatientId.value }] : []
)

const dosageFormOptions = [
  { label: '請選擇劑型', value: '' },
  ...DOSAGE_FORMS.map(f => ({ label: f, value: f })),
]

const handleSave = async () => {
  let ok = true
  if (!formName.value.trim())  { errors.name       = '請輸入藥品名稱'; ok = false }
  if (!formDosageForm.value)   { errors.dosageForm = '請選擇藥品劑型'; ok = false }
  if (!ok) return

  isSubmitting.value = true
  try {
    const res = await request(`/medications/${id.value}`, {
      method: 'PATCH',
      body: {
        name:        formName.value.trim(),
        dosage_form: formDosageForm.value,
        ...(formNotes.value.trim() ? { note: formNotes.value.trim() } : {}),
      },
    })
    if (!res.success) {
      toast.add({ title: '儲存失敗', description: res.error?.message, color: 'red' })
      return
    }
    toast.add({ title: '已儲存', color: 'green' })
    await router.push(ROUTE.medication.detail(id.value))
  } catch (err) {
    toast.add({ title: '儲存失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmitting.value = false
  }
}
</script>
