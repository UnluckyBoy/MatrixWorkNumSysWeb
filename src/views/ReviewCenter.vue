<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import SignaturePad from '../components/SignaturePad.vue'
import {
  fetchPending,
  fetchReviewRecord,
  fetchReviewLevels,
  submitReviewAction,
} from '../api'
import type {
  ReviewLevel,
  RecordType,
  ReviewPendingItem,
  ReviewRecordDetail,
} from '../types'

const props = defineProps<{
  level: ReviewLevel
  token: string
}>()

const levels = ref<Record<string, string>>({
  dept: '科室负责人',
  medical: '医务科',
  leader: '院领导',
})
const recordType = ref<RecordType>('application')
const loading = ref(false)
const items = ref<ReviewPendingItem[]>([])

const detailVisible = ref(false)
const detailLoading = ref(false)
const detail = ref<ReviewRecordDetail | null>(null)
const currentId = ref(0)

const action = ref<'approve' | 'return'>('approve')
const note = ref('')
const signature = ref('')
const signatureVisible = ref(false)
const submitting = ref(false)

const levelName = computed(() => levels.value[props.level] || props.level)

const applicantFields = computed(() => {
  const d = detail.value
  if (!d) return []
  return [
    { label: '编号', value: String(d[dKey.value] ?? '—') },
    { label: '申请人', value: String(d.name ?? '—') },
    { label: '科室', value: String(d.department ?? '—') },
    { label: '状态', value: String(d.status ?? '—') },
  ]
})

const dKey = computed(() => (recordType.value === 'application' ? 'app_no' : 'event_no'))

function fmt(value: string) {
  return value ? value.replace('T', ' ') : '—'
}

async function load() {
  loading.value = true
  try {
    const result = await fetchPending(recordType.value, props.level, props.token)
    items.value = result.items
  } catch {
    // 审核请求错误在页面内提示
  } finally {
    loading.value = false
  }
}

async function openDetail(row: ReviewPendingItem) {
  currentId.value = row.id
  action.value = 'approve'
  note.value = ''
  signature.value = ''
  detailLoading.value = true
  detailVisible.value = true
  try {
    detail.value = await fetchReviewRecord(recordType.value, props.level, props.token, row.id)
  } catch {
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

function onSignatureConfirm(dataUrl: string) {
  signature.value = dataUrl
  signatureVisible.value = false
}

async function submit() {
  if (!signature.value) {
    ElMessage.warning('请先审核签名')
    return
  }
  if (action.value === 'return' && !note.value.trim()) {
    ElMessage.warning('退回时请填写审核意见')
    return
  }
  const label = action.value === 'approve' ? '通过' : '退回'
  try {
    await ElMessageBox.confirm(
      `确认${label}该申请？${action.value === 'approve' ? '通过后流转到下一级。' : '退回后将回到上一级重签。'}`,
      `${label}确认`,
      { type: 'warning', confirmButtonText: `确认${label}`, cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  submitting.value = true
  try {
    const result = await submitReviewAction(
      recordType.value,
      props.level,
      props.token,
      currentId.value,
      { action: action.value, signature: signature.value, note: note.value },
    )
    ElMessage.success(result.message || '审核已提交')
    detailVisible.value = false
    await load()
  } catch {
    // 错误提示由拦截器/页面处理
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    levels.value = await fetchReviewLevels()
  } catch {
    // 使用默认层级名称
  }
  await load()
})
</script>

<template>
  <div class="review-page">
    <div class="review-head">
      <h1 class="page-heading">审核中心 · {{ levelName }}</h1>
      <p class="page-desc">你正在以「{{ levelName }}」身份审核。专属链接仅对该层级有效，请勿转发。</p>
    </div>

    <div class="review-toolbar">
      <el-radio-group v-model="recordType" @change="load">
        <el-radio-button value="application">工号申请</el-radio-button>
        <el-radio-button value="event">事件单</el-radio-button>
      </el-radio-group>
      <el-button :loading="loading" @click="load">刷新</el-button>
    </div>

    <el-table :data="items" v-loading="loading" border style="width: 100%">
      <el-table-column prop="no" label="编号" min-width="150" />
      <el-table-column prop="name" label="申请人" min-width="100" />
      <el-table-column prop="department" label="科室" min-width="120" />
      <el-table-column prop="status" label="状态" min-width="160" />
      <el-table-column prop="created_at" label="提交时间" min-width="160">
        <template #default="{ row }">{{ fmt(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openDetail(row)">审核</el-button>
        </template>
      </el-table-column>
      <template #empty><div class="empty-tip">暂无待审记录</div></template>
    </el-table>

    <el-dialog
      v-model="detailVisible"
      :title="`审核详情 · ${levelName}`"
      width="92%"
      style="max-width: 860px"
      :close-on-click-modal="false"
    >
      <div v-loading="detailLoading">
        <template v-if="detail">
          <div class="detail-info">
            <div v-for="field in applicantFields" :key="field.label" class="detail-item">
              <span class="detail-label">{{ field.label }}</span>
              <span class="detail-value">{{ field.value }}</span>
            </div>
          </div>

          <div v-if="detail.remark" class="detail-block">
            <div class="detail-subtitle">备注说明</div>
            <div class="detail-text">{{ detail.remark }}</div>
          </div>

          <div class="detail-block">
            <div class="detail-subtitle">各级签名</div>
            <div class="sign-grid">
              <div class="sign-cell">
                <span class="sign-label">申请人</span>
                <img v-if="detail.signatures.applicant" :src="detail.signatures.applicant" alt="申请人签名" />
                <span v-else class="sign-empty">未签名</span>
              </div>
              <div class="sign-cell">
                <span class="sign-label">科室负责人</span>
                <img v-if="detail.signatures.dept" :src="detail.signatures.dept" alt="科室负责人签名" />
                <span v-else class="sign-empty">未签名</span>
              </div>
              <div class="sign-cell">
                <span class="sign-label">医务科</span>
                <img v-if="detail.signatures.medical" :src="detail.signatures.medical" alt="医务科签名" />
                <span v-else class="sign-empty">未签名</span>
              </div>
              <div class="sign-cell">
                <span class="sign-label">院领导</span>
                <img v-if="detail.signatures.leader" :src="detail.signatures.leader" alt="院领导签名" />
                <span v-else class="sign-empty">未签名</span>
              </div>
            </div>
          </div>

          <div v-if="detail.approval_logs.length" class="detail-block">
            <div class="detail-subtitle">审核记录</div>
            <el-timeline>
              <el-timeline-item
                v-for="(log, index) in detail.approval_logs"
                :key="index"
                :timestamp="fmt(log.created_at)"
              >
                {{ log.level }} · {{ log.action === 'approve' ? '通过' : '退回' }}
                <span v-if="log.note">：{{ log.note }}</span>
              </el-timeline-item>
            </el-timeline>
          </div>

          <div class="detail-block audit-form">
            <div class="detail-subtitle">我的审核</div>
            <el-radio-group v-model="action">
              <el-radio value="approve">通过</el-radio>
              <el-radio value="return">退回上一级重签</el-radio>
            </el-radio-group>
            <el-input
              v-model="note"
              type="textarea"
              :rows="2"
              maxlength="500"
              placeholder="审核意见（退回时必填）"
              style="margin-top: 12px"
            />
            <div class="signature-field" :class="{ filled: signature }" @click="signatureVisible = true">
              <img v-if="signature" :src="signature" alt="审核签名" />
              <span v-else>点击手写审核签名</span>
            </div>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" :disabled="!detail" @click="submit">
          提交审核
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="signatureVisible"
      title="审核签名"
      width="90%"
      style="max-width: 680px"
      :close-on-click-modal="false"
    >
      <SignaturePad
        v-if="signatureVisible"
        @confirm="onSignatureConfirm"
        @cancel="signatureVisible = false"
      />
    </el-dialog>
  </div>
</template>

<style scoped>
.review-page { padding: 4px 0; }
.review-head { margin-bottom: 18px; }
.page-heading { font-size: 20px; margin: 0 0 6px; }
.page-desc { color: var(--el-text-color-secondary); font-size: 13px; margin: 0; }
.review-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.empty-tip { color: var(--el-text-color-secondary); padding: 20px 0; }
.detail-info { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
.detail-item { display: flex; flex-direction: column; gap: 4px; }
.detail-label { font-size: 12px; color: var(--el-text-color-secondary); }
.detail-value { font-size: 14px; }
.detail-block { margin-bottom: 18px; }
.detail-subtitle { font-size: 14px; font-weight: 500; margin-bottom: 10px; }
.detail-text { white-space: pre-wrap; line-height: 1.6; }
.sign-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.sign-cell { display: flex; flex-direction: column; align-items: center; gap: 8px; border: 1px solid var(--el-border-color); border-radius: 8px; padding: 10px; min-height: 90px; }
.sign-label { font-size: 12px; color: var(--el-text-color-secondary); }
.sign-cell img { max-width: 100%; max-height: 56px; object-fit: contain; }
.sign-empty { font-size: 12px; color: var(--el-text-color-placeholder); }
.audit-form .signature-field { margin-top: 12px; height: 90px; border: 1px dashed var(--el-border-color); border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.audit-form .signature-field.filled { border-style: solid; }
.audit-form .signature-field img { max-width: 100%; max-height: 100%; object-fit: contain; }
.audit-form .signature-field span { color: var(--el-text-color-secondary); font-size: 13px; }
@media (max-width: 768px) {
  .detail-info, .sign-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
