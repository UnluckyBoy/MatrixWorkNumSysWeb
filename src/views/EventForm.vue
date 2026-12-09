<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { submitEvent } from '../api'
import SignaturePad from '../components/SignaturePad.vue'
import { phoneRules } from '../utils/validation'
import type { EventForm, EventSubmissionResult } from '../types'

const emit = defineEmits<{
  (event: 'submitted'): void
}>()

const formRef = ref<FormInstance | null>(null)
const loading = ref(false)
const successVisible = ref(false)
const successRecord = ref<EventSubmissionResult | null>(null)

const signatureVisible = ref(false)
const signatureTitle = '申请人签名'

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
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入申请人姓名', trigger: 'blur' }],
  phone: phoneRules,
  department: [{ required: true, message: '请选择或输入申请科室', trigger: 'change' }],
  apply_date: [{ required: true, message: '请选择申请日期', trigger: 'change' }],
  remark: [
    { required: true, message: '请填写备注说明', trigger: 'blur' },
    { min: 1, max: 2000, message: '备注说明不能超过 2000 字', trigger: 'blur' },
  ],
  applicant_signature: [{ required: true, message: '请填写申请人签名', trigger: 'change' }],
}

function openSignature() {
  signatureVisible.value = true
}

function onSignatureConfirm(dataUrl: string) {
  form.applicant_signature = dataUrl
  signatureVisible.value = false
  formRef.value?.validateField('applicant_signature').catch(() => {})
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

function goRecords() {
  successVisible.value = false
  emit('submitted')
}
</script>

<template>
  <div class="page-card">
    <h1 class="page-heading">事件单申请</h1>
    <p class="page-desc">请填写事件单信息，备注说明与签名均为必填项。提交后进入多级审核流程，全部通过后自动生成 PDF 并归档。</p>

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
                placeholder="选择或输入科室"
                filterable
                allow-create
                default-first-option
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
          <el-col :xs="24">
            <el-form-item label="申请人签名" prop="applicant_signature">
              <div
                class="signature-field"
                :class="{ filled: form.applicant_signature }"
                @click="openSignature"
              >
                <img v-if="form.applicant_signature" :src="form.applicant_signature" alt="申请人签名" />
                <span v-else>点击手写签名/上传图片</span>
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
        <div class="success-title">事件单已提交，进入审核流程</div>
        <div class="success-sub">将依次由科室负责人、医务科、院领导审核；全部通过后可下载含各级签名的 PDF</div>
        <div class="success-no">事件单编号：{{ successRecord?.event_no }}</div>
      </div>
      <template #footer>
        <el-button type="primary" @click="goRecords">返回</el-button>
      </template>
    </el-dialog>
  </div>
</template>
