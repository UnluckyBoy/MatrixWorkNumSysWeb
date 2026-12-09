import type { FormItemRule } from 'element-plus'

/** 11 位纯数字联系电话校验规则（Element Plus rules 片段） */
export const phoneRules: FormItemRule[] = [
  { required: true, message: '请输入联系电话', trigger: 'blur' },
  { pattern: /^\d{11}$/, message: '联系电话必须为 11 位数字', trigger: 'blur' },
]

/** 后端同样按 11 位数字校验，前后端规则保持一致 */
export const PHONE_PATTERN = /^\d{11}$/
