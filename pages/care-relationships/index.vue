<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">

    <!-- Header -->
    <div class="mb-6 flex items-start justify-between gap-4">
      <div>
        <p class="mb-0.5 text-sm font-semibold uppercase tracking-widest text-brand">Care Network</p>
        <h1 class="text-2xl font-bold text-on-surface">照護關係</h1>
        <p class="text-sm text-on-surface-variant">管理您的照護網路與邀請</p>
      </div>
      <UButton @click="openInviteModal">
        <template #leading><UIcon name="i-heroicons-user-plus" class="h-4 w-4" /></template>
        傳送邀請
      </UButton>
    </div>

    <!-- ── Received pending invitations (most urgent) ── -->
    <section v-if="receivedInvitations.length > 0" class="mb-6">
      <h2 class="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
        <UIcon name="i-heroicons-bell-alert" class="h-4 w-4 text-amber-500" />
        待回覆的邀請
        <span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
          {{ receivedInvitations.length }}
        </span>
      </h2>
      <div class="space-y-3">
        <div
          v-for="inv in receivedInvitations"
          :key="inv.id"
          class="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4"
        >
          <div class="flex items-start gap-3">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-200 text-sm font-bold text-amber-700">
              {{ (inv.inviter_name ?? '?').charAt(0) }}
            </div>
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-on-surface">{{ inv.inviter_name }}</p>
              <p class="mt-0.5 text-sm text-on-surface-variant">
                {{ inv.invitation_type === 'invite_caregiver'
                  ? '邀請您成為其照護者'
                  : '邀請您成為受照顧患者' }}
                <span class="ml-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                  :class="PERMISSION_BADGE[inv.permission_level]">
                  {{ PERMISSION_LABEL[inv.permission_level] }}
                </span>
              </p>
              <p class="mt-0.5 text-xs text-on-surface-variant">
                {{ formatDate(inv.sent_at) }}
              </p>
            </div>
          </div>
          <div class="mt-3 flex gap-2">
            <UButton
              size="sm"
              class="flex-1 justify-center"
              :loading="actionLoading === inv.id + '_accept'"
              @click="handleAccept(inv.id)"
            >接受</UButton>
            <UButton
              size="sm"
              variant="outline"
              color="gray"
              class="flex-1 justify-center"
              :loading="actionLoading === inv.id + '_decline'"
              @click="handleDecline(inv.id)"
            >拒絕</UButton>
          </div>
        </div>
      </div>
    </section>

    <!-- ── People I care for (I am caregiver) ── -->
    <section class="mb-6">
      <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
        我照顧的對象
      </h2>
      <div v-if="caregiverRelLoading" class="rounded-2xl bg-surface-card p-6 text-center text-sm text-on-surface-variant shadow-card">
        載入中…
      </div>
      <div v-else-if="caregiverRelationships.length === 0"
        class="rounded-2xl bg-surface-card p-6 text-center shadow-card"
      >
        <UIcon name="i-heroicons-user-group" class="mx-auto mb-2 h-8 w-8 text-outline" />
        <p class="text-sm text-on-surface-variant">尚無照護對象</p>
        <p class="mt-1 text-xs text-on-surface-variant">傳送邀請，開始照顧您的家人或朋友。</p>
      </div>
      <div v-else class="space-y-3">
        <div
          v-for="rel in caregiverRelationships"
          :key="rel.id"
          class="flex items-center gap-3 rounded-2xl bg-surface-card p-4 shadow-card"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-container text-sm font-bold text-brand">
            {{ rel.patient_name.charAt(0) }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-on-surface">{{ rel.patient_name }}</p>
            <p class="text-xs text-on-surface-variant">
              患者 ·
              <span class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                :class="PERMISSION_BADGE[rel.permission_level]">
                {{ PERMISSION_LABEL[rel.permission_level] }}
              </span>
            </p>
          </div>
          <UIcon name="i-heroicons-check-circle" class="h-5 w-5 shrink-0 text-status-taken" />
        </div>
      </div>
    </section>

    <!-- ── People who care for me (I am patient) ── -->
    <section class="mb-6">
      <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
        照顧我的人
      </h2>
      <div v-if="patientRelLoading" class="rounded-2xl bg-surface-card p-6 text-center text-sm text-on-surface-variant shadow-card">
        載入中…
      </div>
      <div v-else-if="patientRelationships.length === 0"
        class="rounded-2xl bg-surface-card p-6 text-center shadow-card"
      >
        <UIcon name="i-heroicons-heart" class="mx-auto mb-2 h-8 w-8 text-outline" />
        <p class="text-sm text-on-surface-variant">尚無照護者</p>
        <p class="mt-1 text-xs text-on-surface-variant">邀請您信任的人成為您的照護者。</p>
      </div>
      <div v-else class="space-y-3">
        <div
          v-for="rel in patientRelationships"
          :key="rel.id"
          class="flex items-center gap-3 rounded-2xl bg-surface-card p-4 shadow-card"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-container text-sm font-bold text-brand">
            {{ rel.caregiver_name.charAt(0) }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-on-surface">{{ rel.caregiver_name }}</p>
            <p class="text-xs text-on-surface-variant">
              照護者 ·
              <span class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                :class="PERMISSION_BADGE[rel.permission_level]">
                {{ PERMISSION_LABEL[rel.permission_level] }}
              </span>
            </p>
          </div>
          <UIcon name="i-heroicons-check-circle" class="h-5 w-5 shrink-0 text-status-taken" />
        </div>
      </div>
    </section>

    <!-- ── Sent pending invitations ── -->
    <section v-if="sentInvitations.length > 0" class="mb-6">
      <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
        已發送的邀請（等待中）
      </h2>
      <div class="space-y-3">
        <div
          v-for="inv in sentInvitations"
          :key="inv.id"
          class="flex items-start gap-3 rounded-2xl bg-surface-card p-4 shadow-card"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-variant text-sm font-bold text-on-surface-variant">
            {{ (inv.invitee_name ?? inv.invitee_email ?? '?').charAt(0).toUpperCase() }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-on-surface">
              {{ inv.invitee_name ?? inv.invitee_email }}
            </p>
            <p class="mt-0.5 text-sm text-on-surface-variant">
              {{ inv.invitation_type === 'invite_caregiver'
                ? '邀請成為照護者'
                : '邀請成為患者' }}
              <span class="ml-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                :class="PERMISSION_BADGE[inv.permission_level]">
                {{ PERMISSION_LABEL[inv.permission_level] }}
              </span>
            </p>
            <p class="mt-0.5 text-xs text-on-surface-variant">發送於 {{ formatDate(inv.sent_at) }}</p>
          </div>
          <UButton
            size="xs"
            variant="outline"
            color="gray"
            :loading="actionLoading === inv.id + '_revoke'"
            @click="handleRevoke(inv.id)"
          >撤回</UButton>
        </div>
      </div>
    </section>

    <!-- ── Send invitation modal ── -->
    <UModal v-model="showInviteModal">
      <div class="p-6">
        <h3 class="mb-5 text-lg font-bold text-on-surface">傳送邀請</h3>

        <div class="space-y-4">

          <!-- Invitation type -->
          <div>
            <p class="mb-2 text-sm font-medium text-on-surface">邀請類型</p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center transition-colors"
                :class="inviteForm.type === 'invite_caregiver'
                  ? 'border-brand bg-brand-container/20'
                  : 'border-outline-variant hover:border-outline'"
                @click="inviteForm.type = 'invite_caregiver'"
              >
                <UIcon name="i-heroicons-heart" class="h-5 w-5"
                  :class="inviteForm.type === 'invite_caregiver' ? 'text-brand' : 'text-on-surface-variant'" />
                <span class="text-xs font-semibold"
                  :class="inviteForm.type === 'invite_caregiver' ? 'text-brand' : 'text-on-surface'">
                  邀請照護者
                </span>
                <span class="text-[10px] text-on-surface-variant">對方照顧我</span>
              </button>
              <button
                type="button"
                class="flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center transition-colors"
                :class="inviteForm.type === 'invite_patient'
                  ? 'border-brand bg-brand-container/20'
                  : 'border-outline-variant hover:border-outline'"
                @click="inviteForm.type = 'invite_patient'"
              >
                <UIcon name="i-heroicons-user-plus" class="h-5 w-5"
                  :class="inviteForm.type === 'invite_patient' ? 'text-brand' : 'text-on-surface-variant'" />
                <span class="text-xs font-semibold"
                  :class="inviteForm.type === 'invite_patient' ? 'text-brand' : 'text-on-surface'">
                  邀請患者
                </span>
                <span class="text-[10px] text-on-surface-variant">我照顧對方</span>
              </button>
            </div>
          </div>

          <!-- Email -->
          <UFormGroup label="對方的 Email" required :error="inviteErrors.email">
            <UInput
              v-model="inviteForm.email"
              type="email"
              placeholder="example@email.com"
              @update:model-value="inviteErrors.email = undefined"
            />
          </UFormGroup>

          <!-- Permission level -->
          <UFormGroup label="權限等級" required>
            <USelect v-model="inviteForm.permissionLevel" :options="PERMISSION_OPTIONS" />
          </UFormGroup>

          <p class="text-xs text-on-surface-variant">
            <strong>{{ PERMISSION_LABEL[inviteForm.permissionLevel] }}：</strong>
            {{ PERMISSION_DESC[inviteForm.permissionLevel] }}
          </p>

        </div>

        <div class="mt-6 flex gap-3">
          <UButton variant="outline" color="gray" class="flex-1" @click="closeInviteModal">取消</UButton>
          <UButton class="flex-1" :loading="isSendingInvite" @click="handleSendInvite">傳送邀請</UButton>
        </div>
      </div>
    </UModal>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'

useHead({ title: '照護關係 — Medi Check' })

const { request } = useApi()
const toast       = useToast()

// ── API types ─────────────────────────────────────────────────────────────────
type PermissionLevel = 'read' | 'write' | 'admin'
type InvitationType  = 'invite_patient' | 'invite_caregiver'
type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'revoked'

interface CareRelationshipResponse {
  id: string
  caregiver_user_id: string
  caregiver_name: string
  patient_id: string
  patient_name: string
  permission_level: PermissionLevel
}

interface CareInvitationResponse {
  id: string
  inviter_user_id: string
  inviter_name: string | null
  patient_id: string | null
  invitee_email: string | null
  invitee_user_id: string | null
  invitee_name: string | null
  invitation_type: InvitationType
  permission_level: PermissionLevel
  status: InvitationStatus
  sent_at: string | null
  accepted_at: string | null
  declined_at: string | null
  revoked_at: string | null
  expired_at: string | null
}

interface ListRelResponse  { page: number; total_size: number; list: CareRelationshipResponse[] }
interface ListInvResponse  { page: number; total_size: number; list: CareInvitationResponse[] }

// ── Labels & badges ───────────────────────────────────────────────────────────
const PERMISSION_LABEL: Record<PermissionLevel, string> = {
  read:  '唯讀',
  write: '編輯',
  admin: '管理',
}

const PERMISSION_BADGE: Record<PermissionLevel, string> = {
  read:  'bg-surface-variant text-on-surface-variant',
  write: 'bg-brand-container text-brand',
  admin: 'bg-status-taken-bg text-status-taken',
}

const PERMISSION_OPTIONS = [
  { label: '唯讀 — 只能查看服藥紀錄',   value: 'read' },
  { label: '編輯 — 可新增與修改紀錄',   value: 'write' },
  { label: '管理 — 完整控制所有功能',   value: 'admin' },
]

const PERMISSION_DESC: Record<PermissionLevel, string> = {
  read:  '對方只能查看服藥記錄，無法進行任何修改。',
  write: '對方可以新增、編輯服藥排程與紀錄。',
  admin: '對方擁有完整管理權限，包含刪除與設定。',
}

// ── State ─────────────────────────────────────────────────────────────────────
const caregiverRelLoading    = ref(false)
const patientRelLoading      = ref(false)
const invitationsLoading     = ref(false)
const caregiverRelationships = ref<CareRelationshipResponse[]>([])
const patientRelationships   = ref<CareRelationshipResponse[]>([])
const sentInvitations        = ref<CareInvitationResponse[]>([])
const receivedInvitations    = ref<CareInvitationResponse[]>([])
const actionLoading          = ref('')

// ── Load data ─────────────────────────────────────────────────────────────────
const loadCaregiverRelationships = async () => {
  caregiverRelLoading.value = true
  try {
    const res = await request<ListRelResponse>('/care-relationships', {
      params: { direction: 'caregiver', page_size: 100 },
    })
    if (res.success && res.data) caregiverRelationships.value = res.data.list
  } catch { /* non-fatal */ }
  finally { caregiverRelLoading.value = false }
}

const loadPatientRelationships = async () => {
  patientRelLoading.value = true
  try {
    const res = await request<ListRelResponse>('/care-relationships', {
      params: { direction: 'patient', page_size: 100 },
    })
    if (res.success && res.data) patientRelationships.value = res.data.list
  } catch { /* non-fatal */ }
  finally { patientRelLoading.value = false }
}

const loadInvitations = async () => {
  invitationsLoading.value = true
  try {
    const [sentRes, receivedRes] = await Promise.all([
      request<ListInvResponse>('/care-invitations', {
        params: { direction: 'sent', status: 'pending', page_size: 100 },
      }),
      request<ListInvResponse>('/care-invitations', {
        params: { direction: 'received', status: 'pending', page_size: 100 },
      }),
    ])
    if (sentRes.success && sentRes.data)         sentInvitations.value     = sentRes.data.list
    if (receivedRes.success && receivedRes.data) receivedInvitations.value = receivedRes.data.list
  } catch { /* non-fatal */ }
  finally { invitationsLoading.value = false }
}

onMounted(() => {
  loadCaregiverRelationships()
  loadPatientRelationships()
  loadInvitations()
})

// ── Invitation actions ────────────────────────────────────────────────────────
const handleAccept = async (invId: string) => {
  actionLoading.value = invId + '_accept'
  try {
    const res = await request(`/care-invitations/${invId}/accept`, { method: 'POST' })
    if (!res.success) { toast.add({ title: '操作失敗', description: res.error?.message, color: 'red' }); return }
    toast.add({ title: '已接受邀請', color: 'green' })
    await Promise.all([loadCaregiverRelationships(), loadPatientRelationships(), loadInvitations()])
  } catch (err) {
    toast.add({ title: '操作失敗', description: extractApiError(err), color: 'red' })
  } finally { actionLoading.value = '' }
}

const handleDecline = async (invId: string) => {
  actionLoading.value = invId + '_decline'
  try {
    const res = await request(`/care-invitations/${invId}/decline`, { method: 'POST' })
    if (!res.success) { toast.add({ title: '操作失敗', description: res.error?.message, color: 'red' }); return }
    toast.add({ title: '已拒絕邀請', color: 'green' })
    await loadInvitations()
  } catch (err) {
    toast.add({ title: '操作失敗', description: extractApiError(err), color: 'red' })
  } finally { actionLoading.value = '' }
}

const handleRevoke = async (invId: string) => {
  actionLoading.value = invId + '_revoke'
  try {
    const res = await request(`/care-invitations/${invId}/revoke`, { method: 'POST' })
    if (!res.success) { toast.add({ title: '撤回失敗', description: res.error?.message, color: 'red' }); return }
    toast.add({ title: '邀請已撤回', color: 'green' })
    await loadInvitations()
  } catch (err) {
    toast.add({ title: '撤回失敗', description: extractApiError(err), color: 'red' })
  } finally { actionLoading.value = '' }
}

// ── Send invitation modal ─────────────────────────────────────────────────────
const showInviteModal = ref(false)
const isSendingInvite = ref(false)

const inviteForm = reactive({
  type:            'invite_caregiver' as InvitationType,
  email:           '',
  permissionLevel: 'read' as PermissionLevel,
})

const inviteErrors = reactive<{ email?: string }>({})

const openInviteModal = () => {
  inviteForm.type            = 'invite_caregiver'
  inviteForm.email           = ''
  inviteForm.permissionLevel = 'read'
  inviteErrors.email         = undefined
  showInviteModal.value      = true
}

const closeInviteModal = () => { showInviteModal.value = false }

const handleSendInvite = async () => {
  inviteErrors.email = undefined
  const email = inviteForm.email.trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    inviteErrors.email = '請輸入有效的 Email 地址'
    return
  }

  isSendingInvite.value = true
  try {
    const endpoint = inviteForm.type === 'invite_caregiver'
      ? '/care-invitations/me/caregiver'
      : '/care-invitations/me/patient'

    const res = await request(endpoint, {
      method: 'POST',
      body: { invitee_email: email, permission_level: inviteForm.permissionLevel },
    })

    if (!res.success) {
      toast.add({ title: '傳送失敗', description: res.error?.message, color: 'red' })
      return
    }

    toast.add({ title: '邀請已傳送', color: 'green' })
    closeInviteModal()
    await loadInvitations()
  } catch (err) {
    toast.add({ title: '傳送失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSendingInvite.value = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatDate = (dt: string | null): string => {
  if (!dt) return '—'
  return new Date(dt).toLocaleDateString('zh-TW', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>
