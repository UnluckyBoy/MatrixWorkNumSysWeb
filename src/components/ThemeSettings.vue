<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  PRESET_COLORS,
  primaryColor,
  themeMode,
  resetTheme,
  setMode,
  setPrimary,
  type ThemeMode,
} from '../theme'

const visible = ref(false)

const modeOptions: { label: string; value: ThemeMode }[] = [
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
]

function onModeChange(mode: ThemeMode) {
  setMode(mode)
}

function onCustomColorChange(color: string | null) {
  if (color) setPrimary(color)
}

function onReset() {
  resetTheme()
  ElMessage.success('样式已恢复默认')
}
</script>

<template>
  <el-popover
    v-model:visible="visible"
    placement="bottom-end"
    :width="290"
    trigger="click"
    popper-class="theme-popover"
  >
    <template #reference>
      <el-button
        class="theme-trigger"
        size="small"
        title="样式设置"
        aria-label="样式设置"
      >
        <el-icon><Setting /></el-icon>
      </el-button>
    </template>

    <div class="theme-panel">
      <div class="theme-panel-title">
        <el-icon><Brush /></el-icon>
        <span>样式设置</span>
      </div>

      <div class="theme-section">
        <div class="theme-section-label">显示模式</div>
        <el-radio-group
          :model-value="themeMode"
          size="small"
          @update:model-value="onModeChange"
        >
          <el-radio-button
            v-for="option in modeOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <div class="theme-section">
        <div class="theme-section-label">主题色</div>
        <div class="swatch-list">
          <button
            v-for="color in PRESET_COLORS"
            :key="color.value"
            type="button"
            class="swatch"
            :class="{ active: primaryColor.toLowerCase() === color.value.toLowerCase() }"
            :style="{ backgroundColor: color.value }"
            :title="color.name"
            :aria-label="color.name"
            @click="setPrimary(color.value)"
          >
            <el-icon v-if="primaryColor.toLowerCase() === color.value.toLowerCase()">
              <Check />
            </el-icon>
          </button>
        </div>
        <div class="custom-color-row">
          <span>自定义</span>
          <el-color-picker
            :model-value="primaryColor"
            size="small"
            @update:model-value="onCustomColorChange"
          />
        </div>
      </div>

      <div class="theme-panel-footer">
        <el-button size="small" @click="onReset">恢复默认</el-button>
      </div>
    </div>
  </el-popover>
</template>

<style scoped>
.theme-trigger {
  padding: 6px;
  margin: 0;
}

.theme-panel-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 16px;
}

.theme-section + .theme-section {
  margin-top: 16px;
}

.theme-section-label {
  font-size: 12px;
  color: var(--el-text-color-regular);
  margin-bottom: 8px;
}

.swatch-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.swatch {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 14px;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  padding: 0;
}

.swatch:hover {
  transform: scale(1.1);
}

.swatch.active {
  box-shadow: 0 0 0 2px var(--el-bg-color), 0 0 0 4px var(--el-color-primary);
}

.custom-color-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}

.theme-panel-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
