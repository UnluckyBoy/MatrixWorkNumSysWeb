<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { adminLogin } from '../api'
import { network } from '../network/NetWork'
import { setIdentity } from '../auth'

const emit = defineEmits<{
  (event: 'success'): void
  (event: 'cancel'): void
}>()

const visible = ref(true)
const formRef = ref<FormInstance | null>(null)
const loading = ref(false)
const succeeded = ref(false)
const form = ref({ username: '', password: '' })

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function submit() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    const result = await adminLogin(form.value.username, form.value.password)
    network.setToken(result.token)
    setIdentity(result.username, result.role, result.role_label)
    ElMessage.success(`登录成功，身份：${result.role_label}`)
    succeeded.value = true
    visible.value = false
    emit('success')
  } catch {
    // 网络层已统一提示错误
  } finally {
    loading.value = false
  }
}

function cancel() {
  visible.value = false
}

function onClosed() {
  if (!succeeded.value) emit('cancel')
}
</script>

<template>
  <el-dialog
    v-model="visible"
    title="账号登录"
    width="90%"
    style="max-width: 420px"
    :close-on-click-modal="false"
    :show-close="false"
    @closed="onClosed"
  >
    <p class="login-hint">支持管理员、科室专员、普通用户登录，登录后按账号角色开放对应功能；未登录仅可使用工号申请。</p>
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      :disabled="loading"
      @submit.prevent="submit"
    >
      <el-form-item label="账号" prop="username">
        <el-input
          v-model="form.username"
          placeholder="请输入账号"
          autocomplete="username"
          clearable
        />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="请输入密码"
          autocomplete="current-password"
          show-password
          @keyup.enter="submit"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="loading" @click="cancel">取消</el-button>
      <el-button type="primary" :loading="loading" @click="submit">登录</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.login-hint {
  margin: 0 0 16px;
  font-size: 13px;
  color: #64748b;
}
</style>
