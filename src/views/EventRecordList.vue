<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  fetchEvents,
  fetchEvent,
  deleteEvent,
  eventPdfUrl,
  eventSignatureUrl,
} from '../api'
import type { EventRecord } from '../types'

interface DetailField {
  label: string
  key: keyof EventRecord
  full?: boolean
  value: string
}

const keyword = ref('')
const department = ref('')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const items = ref<EventRecord[]>([])
const loading = ref(false)

const detailVisible = ref(false)
const detail = ref<EventRecord | null>(null)

function statusType(status?: string): 'success' | 'warning' | 'info' | 'danger' {
  if (status === '已完成') return 'success'
  if (status?.startsWith('已退回')) return 'danger'
  return 'warning'
}

const detailFields = computed<DetailField[]>(() => {
  const record = detail.value
  if (!record) return []
  const fields: Array<Omit<DetailField, 'value'>> = [
    { label: '事件单编号', key: 'event_no' },
    { label: '申请人姓名', key: 'name' },
    { label: '联系电话', key: 'phone' },
    { label: '申请科室', key: 'department' },
    { label: '申请日期', key: 'apply_date' },
    { label: '备注说明', key: 'remark', full: true },
    { label: '提交时间', key: 'created_at', full: true },
  ]
  return fields.map((field) => ({
    ...field,
    value: String(record[field.key] ?? '—'),
  }))
})

function fmt(value?: string | null): string {
  return value ? value.replace('T', ' ') : '—'
}

async function load() {
  loading.value = true
  try {
    const result = await fetchEvents({
      keyword: keyword.value,
      department: department.value,
      page: page.value,
      page_size: pageSize.value,
    })
    items.value = result.items
    total.value = result.total
  } catch {
    // 网络层已统一提示错误
  } finally {
    loading.value = false
  }
}

function search() {
  if (page.value !== 1) {
    page.value = 1
  } else {
    load()
  }
}

function reset() {
  keyword.value = ''
  department.value = ''
  search()
}

async function openDetail(row: EventRecord) {
  try {
    detail.value = await fetchEvent(row.id)
    detailVisible.value = true
  } catch {
    // 网络层已统一提示错误
  }
}

function download(row?: EventRecord | null) {
  if (!row) return
  const link = document.createElement('a')
  link.href = eventPdfUrl(row.id)
  link.download = `${row.event_no}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
}

async function remove(row: EventRecord) {
  try {
    await ElMessageBox.confirm(
      `确认删除 ${row.name} 的事件单（${row.event_no}）？归档 PDF 和签名图片也会一并删除。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  try {
    await deleteEvent(row.id)
    ElMessage.success('事件单已删除')
    if (items.value.length === 1 && page.value > 1) {
      page.value -= 1
    } else {
      await load()
    }
  } catch {
    // 网络层已统一提示错误
  }
}

onMounted(() => load())

watch([page, pageSize], () => load())
</script>

<template>
  <div class="page-card">
    <h1 class="page-heading">事件记录</h1>
    <p class="page-desc">共 {{ total }} 条事件单，支持按姓名、事件单编号、科室或备注关键字检索。</p>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索姓名 / 编号 / 科室 / 备注"
        clearable
        @keyup.enter="search"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <el-input v-model="department" placeholder="科室筛选" clearable style="width: 180px" />
      <el-button type="primary" @click="search">查询</el-button>
      <el-button @click="reset">重置</el-button>
    </div>

    <el-table
      class="desktop-table"
      :data="items"
      v-loading="loading"
      stripe
      border
      style="width: 100%"
      empty-text="暂无事件单记录"
    >
      <el-table-column prop="event_no" label="事件单编号" width="160" />
      <el-table-column prop="name" label="申请人" width="100" />
      <el-table-column prop="department" label="科室" width="120" />
      <el-table-column prop="phone" label="联系电话" width="130" />
      <el-table-column prop="apply_date" label="申请日期" width="120" />
      <el-table-column prop="remark" label="备注说明" min-width="180" show-overflow-tooltip />
      <el-table-column label="提交时间" width="170">
        <template #default="{ row }">{{ fmt(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="150">
        <template #default="{ row }">
          <el-tag class="status-tag" :type="statusType(row.status)" effect="light">{{ row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row)">查看</el-button>
          <el-button link type="primary" :disabled="row.current_level !== 'done'" @click="download(row)">下载 PDF</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div v-loading="loading" class="mobile-list">
      <div v-if="items.length === 0" class="empty-box">暂无事件单记录</div>
      <div v-for="row in items" :key="row.id" class="record-card">
        <div class="record-card-head">
          <span class="record-card-name">{{ row.name }} · {{ row.department }}</span>
          <el-tag class="status-tag" :type="statusType(row.status)" effect="light">{{ row.status }}</el-tag>
        </div>
        <div class="record-card-no">{{ row.event_no }}</div>
        <div class="record-card-grid">
          <div>
            <div class="record-card-label">联系电话</div>
            <div>{{ row.phone }}</div>
          </div>
          <div>
            <div class="record-card-label">申请日期</div>
            <div>{{ row.apply_date }}</div>
          </div>
          <div>
            <div class="record-card-label">备注说明</div>
            <div>{{ row.remark }}</div>
          </div>
          <div>
            <div class="record-card-label">提交时间</div>
            <div>{{ fmt(row.created_at) }}</div>
          </div>
        </div>
        <div class="record-card-actions">
          <el-button size="small" @click="openDetail(row)">查看详情</el-button>
          <el-button size="small" type="primary" :disabled="row.current_level !== 'done'" @click="download(row)">下载 PDF</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">删除</el-button>
        </div>
      </div>
    </div>

    <div class="pager">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        background
      />
    </div>

    <el-dialog v-model="detailVisible" title="事件单详情" width="90%" style="max-width: 680px">
      <div v-if="detail" class="detail-grid">
        <div v-for="field in detailFields" :key="field.key" :class="{ 'detail-item-full': field.full }">
          <div class="detail-item-label">{{ field.label }}</div>
          <div class="detail-item-value">{{ field.value }}</div>
        </div>
      </div>
      <div v-if="detail" class="detail-status-row">
        <span>当前状态：</span>
        <el-tag :type="statusType(detail.status)" effect="light">{{ detail.status }}</el-tag>
        <span v-if="detail.review_note" class="detail-note">最近审核意见：{{ detail.review_note }}</span>
      </div>
      <div v-if="detail" class="detail-signatures">
        <div class="detail-signature-item">
          <div class="detail-item-label">申请人签名</div>
          <img v-if="detail.has_applicant_signature" :src="eventSignatureUrl(detail.id, 'applicant')" alt="申请人签名" />
          <span v-else class="signature-missing">未签名</span>
        </div>
        <div class="detail-signature-item">
          <div class="detail-item-label">科室负责人签名</div>
          <img v-if="detail.has_dept_signature" :src="eventSignatureUrl(detail.id, 'dept')" alt="科室负责人签名" />
          <span v-else class="signature-missing">未签名</span>
        </div>
        <div class="detail-signature-item">
          <div class="detail-item-label">医务科审核签名</div>
          <img v-if="detail.has_medical_signature" :src="eventSignatureUrl(detail.id, 'medical')" alt="医务科签名" />
          <span v-else class="signature-missing">未签名</span>
        </div>
        <div class="detail-signature-item">
          <div class="detail-item-label">院领导审核签名</div>
          <img v-if="detail.has_leader_signature" :src="eventSignatureUrl(detail.id, 'leader')" alt="院领导签名" />
          <span v-else class="signature-missing">未签名</span>
        </div>
      </div>
      <template #footer>
        <el-button @click="download(detail)" type="primary" :disabled="detail?.current_level !== 'done'">下载 PDF</el-button>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.detail-status-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}
.detail-note {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
