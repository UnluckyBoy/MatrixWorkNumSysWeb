import { ref, watch } from 'vue'

export type ThemeMode = 'light' | 'dark'

export interface PresetColor {
  name: string
  value: string
}

export const PRESET_COLORS: PresetColor[] = [
  { name: '科技蓝', value: '#409EFF' },
  { name: '薄荷绿', value: '#67C23A' },
  { name: '活力橙', value: '#E6A23C' },
  { name: '热情红', value: '#F56C6C' },
  { name: '优雅紫', value: '#9B59B6' },
  { name: '青碧色', value: '#14B8A6' },
]

export const DEFAULT_PRIMARY = '#409EFF'
const STORAGE_KEY = 'matrix-theme-settings'

interface ThemeSettings {
  mode: ThemeMode
  primary: string
}

function isValidHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
}

function loadSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ThemeSettings>
      return {
        mode: parsed.mode === 'dark' ? 'dark' : 'light',
        primary: isValidHex(parsed.primary) ? parsed.primary : DEFAULT_PRIMARY,
      }
    }
  } catch {
    // 本地存储不可用时静默回退默认值
  }
  return { mode: 'light', primary: DEFAULT_PRIMARY }
}

const initial = loadSettings()

export const themeMode = ref<ThemeMode>(initial.mode)
export const primaryColor = ref<string>(initial.primary)

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.slice(1)
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ]
}

function rgbToHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((n) => Math.round(n).toString(16).padStart(2, '0'))
      .join('')
  )
}

/** 按占比将 color 与 target 混合，ratio 为 target 的比例 */
function mix(color: string, target: string, ratio: number): string {
  const a = hexToRgb(color)
  const b = hexToRgb(target)
  return rgbToHex([
    a[0] * (1 - ratio) + b[0] * ratio,
    a[1] * (1 - ratio) + b[1] * ratio,
    a[2] * (1 - ratio) + b[2] * ratio,
  ])
}

function applyTheme() {
  const root = document.documentElement
  const primary = isValidHex(primaryColor.value) ? primaryColor.value : DEFAULT_PRIMARY

  root.classList.toggle('dark', themeMode.value === 'dark')

  // Element Plus 主色阶，切换主题色时组件与自定义 brand 变量一起更新
  root.style.setProperty('--el-color-primary', primary)
  root.style.setProperty('--el-color-primary-light-3', mix(primary, '#ffffff', 0.3))
  root.style.setProperty('--el-color-primary-light-5', mix(primary, '#ffffff', 0.5))
  root.style.setProperty('--el-color-primary-light-7', mix(primary, '#ffffff', 0.7))
  root.style.setProperty('--el-color-primary-light-8', mix(primary, '#ffffff', 0.8))
  root.style.setProperty('--el-color-primary-light-9', mix(primary, '#ffffff', 0.9))
  root.style.setProperty('--el-color-primary-dark-2', mix(primary, '#000000', 0.2))

  root.style.setProperty('--brand', primary)
  root.style.setProperty('--brand-dark', mix(primary, '#000000', 0.2))

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: themeMode.value, primary } satisfies ThemeSettings),
    )
  } catch {
    // 忽略存储异常
  }
}

/** 应用初始主题并监听后续变更，应用入口调用一次即可 */
export function initTheme() {
  applyTheme()
  watch([themeMode, primaryColor], applyTheme)
}

export function setMode(mode: ThemeMode) {
  themeMode.value = mode === 'dark' ? 'dark' : 'light'
}

export function setPrimary(color: string) {
  if (isValidHex(color)) primaryColor.value = color
}

export function resetTheme() {
  themeMode.value = 'light'
  primaryColor.value = DEFAULT_PRIMARY
}
