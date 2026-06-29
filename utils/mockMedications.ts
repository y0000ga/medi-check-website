export interface Patient {
  id: string
  name: string
  relation: string
}

export interface Medication {
  id: string
  name: string
  subname: string
  form: string
  patientName: string
  patientId: string
  notes: string
}

// Mock data: 實際資料來源為 GET /patients，後端依當前使用者的照護關係（CareRelationship）過濾回傳。
export const MOCK_PATIENTS: Patient[] = [
  { id: 'p1', name: '王曉明', relation: '本人' },
  { id: 'p2', name: '王奶奶', relation: '奶奶' },
  { id: 'p3', name: '王小明', relation: '兒子' },
]

export const MOCK_MEDICATIONS: Medication[] = [
  { id: 'm1', name: '阿斯匹靈', subname: 'Aspirin',     form: '錠劑', patientName: '王曉明（本人）', patientId: 'p1', notes: '' },
  { id: 'm2', name: '阿莫西林', subname: 'Amoxicillin', form: '膠囊', patientName: '王奶奶',         patientId: 'p2', notes: '飯後服用，避免空腹。' },
  { id: 'm3', name: '止咳糖漿', subname: 'Cough Syrup', form: '液劑', patientName: '王曉明（本人）', patientId: 'p1', notes: '' },
  { id: 'm4', name: '維生素 D3', subname: 'Vitamin D3', form: '膠囊', patientName: '王奶奶',         patientId: 'p2', notes: '每日一顆，早餐後服用。' },
]

export const DOSAGE_FORMS = ['錠劑', '膠囊', '液劑', '注射', '貼片', '吸入', '其他'] as const
export type DosageForm = typeof DOSAGE_FORMS[number]

interface FormMeta { icon: string; bgClass: string; textClass: string }

export const FORM_META: Record<string, FormMeta> = {
  錠劑: { icon: 'i-heroicons-ellipsis-horizontal', bgClass: 'bg-sky-100',    textClass: 'text-sky-600' },
  膠囊: { icon: 'i-heroicons-archive-box',          bgClass: 'bg-purple-100', textClass: 'text-purple-600' },
  液劑: { icon: 'i-heroicons-beaker',               bgClass: 'bg-cyan-100',   textClass: 'text-cyan-600' },
  注射: { icon: 'i-heroicons-arrow-down-circle',    bgClass: 'bg-rose-100',   textClass: 'text-rose-600' },
  貼片: { icon: 'i-heroicons-squares-2x2',          bgClass: 'bg-amber-100',  textClass: 'text-amber-600' },
  吸入: { icon: 'i-heroicons-cloud',                bgClass: 'bg-teal-100',   textClass: 'text-teal-600' },
  其他: { icon: 'i-heroicons-ellipsis-horizontal-circle', bgClass: 'bg-surface-variant', textClass: 'text-on-surface-variant' },
}

export const getFormMeta = (form: string): FormMeta =>
  FORM_META[form] ?? FORM_META['其他']
