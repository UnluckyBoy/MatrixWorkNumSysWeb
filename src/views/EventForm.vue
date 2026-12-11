<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { submitEvent, eventPdfUrl } from '../api'
import { auth, canAccess } from '../auth'
import SignaturePad from '../components/SignaturePad.vue'
import { phoneRules } from '../utils/validation'
import type { EventForm, EventSubmissionResult, SignatureKind } from '../types'

const router = useRouter()

/** 记录页为管理员专属，仅对有权限的角色显示入口 */
const canViewRecords = computed(() => canAccess(auth.role, 'event-records'))

const formRef = ref<FormInstance | null>(null)
const loading = ref(false)
const successVisible = ref(false)
const successRecord = ref<EventSubmissionResult | null>(null)

const signatureVisible = ref(false)
const activeSignature = ref<SignatureKind>('applicant')
const signatureTitle = computed(() =>
  activeSignature.value === 'applicant' ? '申请人签名' : '科室负责人签名',
)

const departmentOptions = [
  '内科', '外科', '儿科', '妇产科', '急诊科', '重症医学科', '护理部',
  '药学部', '检验科', '放射科', '超声科', '医务科', '信息科', '行政办公室',
]

const form = reactive<EventForm>({
  name: '',
  phone: '',
  department: '',
  apply_date: '',
  remark: '',
  applicant_signature: '',
  dept_head_signature: '',
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入申请人姓名', trigger: 'blur' }],
  phone: phoneRules,
  department: [{ required: true, message: '请选择申请科室', trigger: 'change' }],
  apply_date: [{ required: true, message: '请选择申请日期', trigger: 'change' }],
  remark: [
    { required: true, message: '请填写备注说明', trigger: 'blur' },
    { min: 1, max: 2000, message: '备注说明不能超过 2000 字', trigger: 'blur' },
  ],
  applicant_signature: [{ required: true, message: '请填写申请人签名', trigger: 'change' }],
  dept_head_signature: [{ required: true, message: '请填写科室负责人签名', trigger: 'change' }],
}

function openSignature(kind: SignatureKind) {
  activeSignature.value = kind
  signatureVisible.value = true
}

function onSignatureConfirm(dataUrl: string) {
  const prop: 'applicant_signature' | 'dept_head_signature' =
    activeSignature.value === 'applicant' ? 'applicant_signature' : 'dept_head_signature'
  form[prop] = dataUrl
  signatureVisible.value = false
  formRef.value?.validateField(prop).catch(() => {})
}

async function handleSubmit() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    const result = await submitEvent({ ...form })
    successRecord.value = result
    successVisible.value = true
    formRef.value.resetFields()
  } catch {
    // 网络层已统一提示错误
  } finally {
    loading.value = false
  }
}

function downloadPdf() {
  if (!successRecord.value) return
  const link = document.createElement('a')
  link.href = eventPdfUrl(successRecord.value.id, successRecord.value.download_token)
  link.download = `${successRecord.value.event_no}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function goRecords() {
  successVisible.value = false
  router.push({ name: 'event-records' })
}
</script>

<template>
  <div class="page-card">
    <h1 class="page-heading">事件单申请</h1>
    <p class="page-desc">请填写事件单信息，备注说明与签名均为必填项。</p>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      :disabled="loading"
      @submit.prevent="handleSubmit"
    >
      <div class="section-block">
        <div class="section-title">申请信息</div>
        <el-row :gutter="18">
          <el-col :xs="24" :sm="12" :md="6">
            <el-form-item label="申请人姓名" prop="name">
              <el-input v-model="form.name" placeholder="请输入申请人姓名" maxlength="32" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <el-form-item label="联系电话" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入 11 位数字手机号" maxlength="11" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <el-form-item label="申请科室" prop="department">
              <el-select
                v-model="form.department"
                placeholder="选择科室"
                filterable
                style="width: 100%"
              >
                <el-option v-for="item in departmentOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6">
            <el-form-item label="申请日期" prop="apply_date">
              <el-date-picker
                v-model="form.apply_date"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择日期"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="section-block">
        <div class="section-title">备注说明</div>
        <el-form-item prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="4"
            maxlength="2000"
            show-word-limit
            placeholder="请填写事件说明、原因及相关情况（必填）"
          />
        </el-form-item>
      </div>

      <div class="section-block">
        <div class="section-title">签名</div>
        <el-row :gutter="18">
          <el-col :xs="24" :sm="12">
            <el-form-item label="申请人签名" prop="applicant_signature">
              <div
                class="signature-field"
                :class="{ filled: form.applicant_signature }"
                @click="openSignature('applicant')"
              >
                <img v-if="form.applicant_signature" :src="form.applicant_signature" alt="申请人签名" />
                <span v-else>点击签名/上传图片</span>
              </div>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="科室负责人签名" prop="dept_head_signature">
              <div
                class="signature-field"
                :class="{ filled: form.dept_head_signature }"
                @click="openSignature('dept')"
              >
                <img v-if="form.dept_head_signature" :src="form.dept_head_signature" alt="科室负责人签名" />
                <span v-else>点击签名/上传图片</span>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="form-actions">
        <el-button @click="formRef?.resetFields()">重置</el-button>
        <el-button type="primary" :loading="loading" native-type="submit">
          <el-icon v-if="!loading"><Promotion /></el-icon>
          <span>提交事件单</span>
        </el-button>
      </div>
    </el-form>

    <el-dialog
      v-model="signatureVisible"
      :title="signatureTitle"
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

    <el-dialog
      v-model="successVisible"
      title="提交成功"
      width="90%"
      style="max-width: 480px"
      :close-on-click-modal="false"
    >
      <div class="success-panel">
        <el-icon class="success-icon"><CircleCheckFilled /></el-icon>
        <div class="success-title">事件单已提交并完成归档</div>
        <div class="success-sub">系统已自动生成含签名的 PDF 事件单，可在事件记录中随时下载</div>
        <div class="success-no">事件单编号：{{ successRecord?.event_no }}</div>
      </div>
      <template #footer>
        <el-button @click="downloadPdf">下载 PDF</el-button>
        <el-button v-if="canViewRecords" type="primary" @click="goRecords">
          查看事件记录
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>
