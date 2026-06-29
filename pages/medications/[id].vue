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
      <!-- Header row -->
      <div class="mb-5 flex items-start justify-between gap-4">
        <div class="flex items-center gap-4">
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
            :class="getFormMeta(med.form).bgClass"
          >
            <UIcon
              :name="getFormMeta(med.form).icon"
              class="h-7 w-7"
              :class="getFormMeta(med.form).textClass"
            />
          </div>
          <div>
            <h1 class="text-2xl font-bold text-on-surface">{{ med.name }}</h1>
            <p class="text-sm text-on-surface-variant">{{ med.subname }}</p>
          </div>
        </div>

        <UButton
          variant="outline"
          size="sm"
          :to="ROUTE.medication.edit(med.id)"
        >
          <template #leading><UIcon name="i-heroicons-pencil-square" class="h-4 w-4" /></template>
          編輯
        </UButton>
      </div>

      <!-- Detail card -->
      <div class="rounded-2xl bg-surface-card p-5">
        <dl class="divide-y divide-outline-variant">
          <div class="flex items-center justify-between py-3">
            <dt class="flex items-center gap-2 text-sm text-on-surface-variant">
              <UIcon name="i-heroicons-archive-box" class="h-4 w-4" />
              劑型
            </dt>
            <dd class="flex items-center gap-2 text-sm font-medium text-on-surface">
              <div
                class="flex h-6 w-6 items-center justify-center rounded-full"
                :class="getFormMeta(med.form).bgClass"
              >
                <UIcon
                  :name="getFormMeta(med.form).icon"
                  class="h-3.5 w-3.5"
                  :class="getFormMeta(med.form).textClass"
                />
              </div>
              {{ med.form }}
            </dd>
          </div>

          <div class="flex items-center justify-between py-3">
            <dt class="flex items-center gap-2 text-sm text-on-surface-variant">
              <UIcon name="i-heroicons-user" class="h-4 w-4" />
              照護對象
            </dt>
            <dd class="flex items-center gap-1.5 text-sm font-medium text-on-surface">
              <div class="flex h-6 w-6 items-center justify-center rounded-full bg-brand-container text-xs font-semibold text-brand">
                {{ med.patientName.charAt(0) }}
              </div>
              {{ med.patientName }}
            </dd>
          </div>

          <div class="py-3">
            <dt class="mb-2 flex items-center gap-2 text-sm text-on-surface-variant">
              <UIcon name="i-heroicons-document-text" class="h-4 w-4" />
              備註
            </dt>
            <dd class="text-sm text-on-surface">
              {{ med.notes || '（無備註）' }}
            </dd>
          </div>
        </dl>
      </div>

      <!-- Actions -->
      <div class="mt-6 flex gap-3">
        <UButton
          block
          :to="ROUTE.medication.edit(med.id)"
        >
          <template #leading><UIcon name="i-heroicons-pencil-square" class="h-4 w-4" /></template>
          編輯藥品資料
        </UButton>
      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { getFormMeta } from '~/utils/mockMedications'

interface MedicationDetail {
  id: string; name: string; dosage_form: string
  patient_id: string; patient_name: string; note: string | null
}
interface Medication {
  id: string; name: string; subname: string; form: string
  patientName: string; patientId: string; notes: string
}

const route     = useRoute()
const id        = computed(() => String(route.params.id ?? ''))
const { request } = useApi()

const med       = ref<Medication | null>(null)
const isLoading = ref(false)

onMounted(async () => {
  isLoading.value = true
  try {
    const res = await request<MedicationDetail>(`/medications/${id.value}`)
    if (res.success && res.data) {
      const m = res.data
      med.value = {
        id: m.id, name: m.name, subname: '',
        form: m.dosage_form, patientName: m.patient_name,
        patientId: m.patient_id, notes: m.note ?? '',
      }
    }
  } catch {
    // med stays null → not found state
  } finally {
    isLoading.value = false
  }
})

useHead({ title: computed(() => med.value ? `${med.value.name} — Medi Check` : '藥品 — Medi Check') })
</script>
