<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { submitApplication, pdfUrl } from '../api'
import { auth, canAccess } from '../auth'
import SignaturePad from '../components/SignaturePad.vue'
import { phoneRules } from '../utils/validation'
import type {
  ApplicationForm,
  ApplicationSubmissionResult,
  SignatureKind,
} from '../types'

/** 记录页为管理员专属，仅对有权限的角色显示入口 */
const canViewRecords = computed(() => canAccess(auth.role, 'records'))
import { MatrixWebConfig } from '../utils/MatrixWebConfig.ts'

const router = useRouter()

const formRef = ref<FormInstance | null>(null)
const loading = ref(false)
const successVisible = ref(false)
const successRecord = ref<ApplicationSubmissionResult | null>(null)

const signatureVisible = ref(false)
const activeSignature = ref<SignatureKind>('applicant')
const signatureTitle = computed(() =>
  activeSignature.value === 'applicant' ? '申请人签名' : '科室负责人签名',
)
const departmentOptions = MatrixWebConfig.getDepartOptions();
const educationOptions = MatrixWebConfig.getEducation();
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
  dept_head_signature: '',
  sign_date: '',
});

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  id_card: [
    { required: true, message: '请输入身份证号', trigger: 'blur' },
    { min: 15, max: 18, message: '身份证号长度应为 15-18 位', trigger: 'blur' },
  ],
  department: [{ required: true, message: '请选择申请科室', trigger: 'change' }],
  position: [{ required: true, message: '请输入岗位/职务', trigger: 'blur' }],
  phone: phoneRules,
  hire_date: [{ required: true, message: '请选择入职日期', trigger: 'change' }],
  applicant_signature: [{ required: true, message: '请填写申请人签名', trigger: 'change' }],
  dept_head_signature: [{ required: true, message: '请填写科室负责人签名', trigger: 'change' }],
  sign_date: [{ required: true, message: '请选择签署日期', trigger: 'change' }],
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

function downloadPdf() {
  if (!successRecord.value) return
  const link = document.createElement('a')
  link.href = pdfUrl(successRecord.value.id, successRecord.value.download_token)
  link.download = `${successRecord.value.app_no}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function goRecords() {
  successVisible.value = false
  router.push({ name: 'records' })
}
</script>

<template>
  <div class="page-card">
    <h1 class="page-heading">工号申请</h1>
    <p class="page-desc">请如实填写以下信息，签名与签署日期均为必填项。</p>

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
                placeholder="选择科室"
                filterable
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
                @click="openSignature('applicant')"
              >
                <img v-if="form.applicant_signature" :src="form.applicant_signature" alt="申请人签名" />
                <span v-else>点击签名/上传图片</span>
              </div>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="8">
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
        <div class="success-title">申请已提交并完成归档</div>
        <div class="success-sub">系统已自动生成含签名的 PDF 申请表，可在申请记录中随时下载</div>
        <div class="success-no">申请编号：{{ successRecord?.app_no }}</div>
      </div>
      <template #footer>
        <el-button @click="downloadPdf">下载 PDF</el-button>
        <el-button v-if="canViewRecords" type="primary" @click="goRecords">
          查看申请记录
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>
