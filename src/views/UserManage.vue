<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules,
} from 'element-plus'
import { auth } from '../auth'
import {
  createUser,
  deleteUser,
  fetchUsers,
  resetUserPassword,
  updateUser,
} from '../api'
import type { ManagedUser, UserCreatePayload, UserRole } from '../types'

const loading = ref(false)
const users = ref<ManagedUser[]>([])

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'admin', label: '管理员' },
  { value: 'specialist', label: '科室专员' },
  { value: 'user', label: '普通用户' },
]

async function load() {
  loading.value = true
  try {
    users.value = await fetchUsers()
  } finally {
    loading.value = false
  }
}

onMounted(load)

/* ---------------- 创建账号 ---------------- */
const createVisible = ref(false)
const createRef = ref<FormInstance | null>(null)
const createForm = reactive<UserCreatePayload>({
  username: '',
  password: '',
  role: 'user',
})
const createRules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

function openCreate() {
  createForm.username = ''
  createForm.password = ''
  createForm.role = 'user'
  createVisible.value = true
}

async function submitCreate() {
  if (!createRef.value) return
  try {
    await createRef.value.validate()
  } catch {
    return
  }
  try {
    await createUser({ ...createForm })
    ElMessage.success('账号已创建')
    createVisible.value = false
    await load()
  } catch {
    // 网络层已统一提示错误
  }
}

/* ---------------- 修改角色 / 启停 ---------------- */
async function onRoleChange(row: ManagedUser, value: UserRole) {
  try {
    await updateUser(row.id, { role: value })
    ElMessage.success('角色已更新')
    await load()
  } catch {
    await load()
  }
}

async function onActiveChange(row: ManagedUser, value: boolean) {
  try {
    await updateUser(row.id, { is_active: value })
    ElMessage.success(value ? '账号已启用' : '账号已停用')
    await load()
  } catch {
    await load()
  }
}

/* ---------------- 重置密码 ---------------- */
const resetVisible = ref(false)
const resetTarget = ref<ManagedUser | null>(null)
const resetPassword = ref('')

function openReset(row: ManagedUser) {
  resetTarget.value = row
  resetPassword.value = ''
  resetVisible.value = true
}

async function submitReset() {
  if (!resetTarget.value) return
  if (resetPassword.value.length < 6) {
    ElMessage.warning('密码至少 6 位')
    return
  }
  try {
    await resetUserPassword(resetTarget.value.id, resetPassword.value)
    ElMessage.success('密码已重置')
    resetVisible.value = false
  } catch {
    // 网络层已统一提示错误
  }
}

/* ---------------- 删除账号 ---------------- */
async function remove(row: ManagedUser) {
  try {
    await ElMessageBox.confirm(
      `确定删除账号「${row.username}」吗？此操作不可恢复。`,
      '删除确认',
      { type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteUser(row.id)
    ElMessage.success('账号已删除')
    await load()
  } catch {
    // 网络层已统一提示错误
  }
}

function isSelf(row: ManagedUser): boolean {
  return row.username === auth.username
}
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">账号管理</h2>
        <p class="page-desc">创建账号、分配角色、启停账号与重置密码。仅管理员可操作。</p>
      </div>
      <el-button type="primary" @click="openCreate">新建账号</el-button>
    </div>

    <el-table :data="users" v-loading="loading" stripe style="width: 100%">
      <el-table-column prop="username" label="账号" min-width="140">
        <template #default="{ row }">
          <span>{{ row.username }}</span>
          <el-tag v-if="isSelf(row)" size="small" type="info" class="self-tag">当前</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="角色" width="150">
        <template #default="{ row }">
          <el-select
            :model-value="row.role"
            size="small"
            @change="(v: UserRole) => onRoleChange(row, v)"
          >
            <el-option
              v-for="opt in ROLE_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-switch
            :model-value="row.is_active"
            :disabled="isSelf(row)"
            @change="(v: boolean) => onActiveChange(row, v)"
          />
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="创建时间" min-width="180" />
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openReset(row)">重置密码</el-button>
          <el-button
            link
            type="danger"
            :disabled="isSelf(row)"
            @click="remove(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="createVisible" title="新建账号" width="90%" style="max-width: 460px">
      <el-form
        ref="createRef"
        :model="createForm"
        :rules="createRules"
        label-position="top"
      >
        <el-form-item label="账号" prop="username">
          <el-input v-model="createForm.username" placeholder="请输入登录账号" />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input
            v-model="createForm.password"
            type="password"
            show-password
            placeholder="至少 6 位"
          />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="createForm.role" style="width: 100%">
            <el-option
              v-for="opt in ROLE_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="submitCreate">创建</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="resetVisible"
      title="重置密码"
      width="90%"
      style="max-width: 420px"
    >
      <p class="reset-hint">
        为账号「{{ resetTarget?.username }}」设置新密码，该账号旧会话将立即失效。
      </p>
      <el-input
        v-model="resetPassword"
        type="password"
        show-password
        placeholder="新密码（至少 6 位）"
      />
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReset">确认重置</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.page-title {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 500;
}

.page-desc,
.reset-hint {
  margin: 0;
  font-size: 13px;
  color: #64748b;
  line-height: 1.6;
}

.self-tag {
  margin-left: 8px;
}

.reset-hint {
  margin-bottom: 14px;
}
</style>
