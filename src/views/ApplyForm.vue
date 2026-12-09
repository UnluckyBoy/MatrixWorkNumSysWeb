<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { submitApplication } from '../api'
import SignaturePad from '../components/SignaturePad.vue'
import { phoneRules } from '../utils/validation'
import type { ApplicationForm, ApplicationSubmissionResult } from '../types'

const emit = defineEmits<{
  (event: 'submitted'): void
}>()

const formRef = ref<FormInstance | null>(null)
const loading = ref(false)
const successVisible = ref(false)
const successRecord = ref<ApplicationSubmissionResult | null>(null)

const signatureVisible = ref(false)
const signatureTitle = '申请人签名'

const departmentOptions = [
  '内科', '外科', '儿科', '妇产科', '急诊科', '重症医学科', '护理部',
  '药学部', '检验科', '放射科', '超声科', '医务科', '信息科', '行政办公室',
]
const educationOptions = ['博士研究生', '硕士研究生', '本科', '大专', '中专', '其他']

const form = reactive<ApplicationForm>({
  name: '',
  gender: '',
  id_card: '',
  department: '',
  position: '',
  title: '',
  education: '',
  phone: '',
  email: '',
  hire_date: '',
  license_no: '',
  applicant_signature: '',
  sign_date: '',
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  id_card: [
    { required: true, message: '请输入身份证号', trigger: 'blur' },
    { min: 15, max: 18, message: '身份证号长度应为 15-18 位', trigger: 'blur' },
  ],
  department: [{ required: true, message: '请选择或输入申请科室', trigger: 'change' }],
  position: [{ required: true, message: '请输入岗位/职务', trigger: 'blur' }],
  phone: phoneRules,
  hire_date: [{ required: true, message: '请选择入职日期', trigger: 'change' }],
  applicant_signature: [{ required: true, message: '请填写申请人签名', trigger: 'change' }],
  sign_date: [{ required: true, message: '请选择签署日期', trigger: 'change' }],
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
    const result = await submitApplication({ ...form })
    successRecord.value = result
    successVisible.value = true
    formRef.value.resetFields()
  } catch {
    // 请求拦截器已统一提示错误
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
    <h1 class="page-heading">工号申请</h1>
    <p class="page-desc">请如实填写以下信息，签名与签署日期均为必填项。提交后进入多级审核流程，全部审核通过后自动生成 PDF 并归档。</p>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      :disabled="loading"
      @submit.prevent="handleSubmit"
    >
      <div class="section-block">
        <div class="section-title">基本信息</div>
        <el-row :gutter="18">
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="姓名" prop="name">
              <el-input v-model="form.name" placeholder="请输入真实姓名" maxlength="32" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="性别" prop="gender">
              <el-select v-model="form.gender" placeholder="请选择" style="width: 100%">
                <el-option label="男" value="男" />
                <el-option label="女" value="女" />
                <el-option label="其他" value="其他" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="身份证号" prop="id_card">
              <el-input v-model="form.id_card" placeholder="请输入身份证号" maxlength="18" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="联系电话" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入 11 位数字手机号" maxlength="11" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="电子邮箱">
              <el-input v-model="form.email" placeholder="选填" maxlength="128" clearable />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="section-block">
        <div class="section-title">任职信息</div>
        <el-row :gutter="18">
          <el-col :xs="24" :sm="12" :md="8">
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
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="岗位/职务" prop="position">
              <el-input v-model="form.position" placeholder="如：住院医师、护士" maxlength="64" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="职称">
              <el-input v-model="form.title" placeholder="选填，如：主治医师" maxlength="64" clearable />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="学历">
              <el-select v-model="form.education" placeholder="请选择" clearable style="width: 100%">
                <el-option v-for="item in educationOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="入职日期" prop="hire_date">
              <el-date-picker
                v-model="form.hire_date"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择日期"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="执业证书编号">
              <el-input v-model="form.license_no" placeholder="选填" maxlength="64" clearable />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="section-block">
        <div class="section-title">签名与日期</div>
        <el-row :gutter="18">
          <el-col :xs="24" :sm="12" :md="8">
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
          <el-col :xs="24" :sm="12" :md="8">
            <el-form-item label="签署日期" prop="sign_date">
              <el-date-picker
                v-model="form.sign_date"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="选择日期"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="form-actions">
        <el-button @click="formRef?.resetFields()">重置</el-button>
        <el-button type="primary" :loading="loading" native-type="submit">
          <el-icon v-if="!loading"><Promotion /></el-icon>
          <span>提交申请</span>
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
        <div class="success-title">申请已提交，进入审核流程</div>
        <div class="success-sub">将依次由科室负责人、医务科、院领导审核；全部通过后可下载含各级签名的 PDF</div>
        <div class="success-no">申请编号：{{ successRecord?.app_no }}</div>
      </div>
      <template #footer>
        <el-button type="primary" @click="goRecords">返回</el-button>
      </template>
    </el-dialog>
  </div>
</template>
