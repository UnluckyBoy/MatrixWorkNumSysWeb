<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'

interface Point {
  x: number
  y: number
}

type DrawEvent = TouchEvent | MouseEvent

const emit = defineEmits<{
  (event: 'confirm', dataUrl: string): void
  (event: 'cancel'): void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
let drawing = false
let lastPoint: Point | null = null

function ctx(): CanvasRenderingContext2D | null {
  return canvasRef.value?.getContext('2d') ?? null
}

// 弹窗打开时有过渡动画，初始拿到的尺寸可能为 0；这里按真实 CSS 尺寸校准画布
function initCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  // offsetWidth 不受弹窗缩放动画影响，比 getBoundingClientRect 更稳定
  const width = canvas.offsetWidth
  const height = canvas.offsetHeight
  if (!width || !height) return
  const dpr = window.devicePixelRatio || 1
  const targetWidth = Math.round(width * dpr)
  const targetHeight = Math.round(height * dpr)
  if (canvas.width === targetWidth && canvas.height === targetHeight) return
  canvas.width = targetWidth
  canvas.height = targetHeight
  const c = canvas.getContext('2d')
  if (!c) return
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.lineWidth = 2.6
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = '#111827'
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, width, height)
}

onMounted(() => {
  nextTick(() => {
    initCanvas()
    // 等弹窗进场动画结束后再校准一次
    setTimeout(initCanvas, 400)
  })
})

onBeforeUnmount(() => {
  detachMouse()
})

function getPoint(event: DrawEvent): Point | null {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  const source =
    'touches' in event
      ? event.touches[0] ?? event.changedTouches[0]
      : event
  if (!source) return null
  // 弹窗动画期间 rect 会被 transform 缩放，按比例换算回画布内部坐标
  const scaleX = rect.width ? canvas.offsetWidth / rect.width : 1
  const scaleY = rect.height ? canvas.offsetHeight / rect.height : 1
  return {
    x: (source.clientX - rect.left) * scaleX,
    y: (source.clientY - rect.top) * scaleY,
  }
}

function startDraw(event: DrawEvent) {
  // 每次落笔前校准，兼容横竖屏切换与弹窗动画导致的尺寸变化
  initCanvas()
  const point = getPoint(event)
  if (!point) return
  drawing = true
  lastPoint = point
  if (event.type === 'mousedown') attachMouse()
}

function moveDraw(event: DrawEvent) {
  if (!drawing || !lastPoint) return
  const point = getPoint(event)
  const c = ctx()
  if (!point || !c) return
  c.beginPath()
  c.moveTo(lastPoint.x, lastPoint.y)
  c.lineTo(point.x, point.y)
  c.stroke()
  lastPoint = point
}

function endDraw() {
  drawing = false
  lastPoint = null
  detachMouse()
}

// 鼠标按下后在 document 上监听，避免移出画布就断笔
function attachMouse() {
  document.addEventListener('mousemove', moveDraw)
  document.addEventListener('mouseup', endDraw)
}

function detachMouse() {
  document.removeEventListener('mousemove', moveDraw)
  document.removeEventListener('mouseup', endDraw)
}

function clear() {
  const canvas = canvasRef.value
  const c = ctx()
  if (!canvas || !c) return
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.restore()
}

function drawImage(dataUrl: string) {
  const img = new Image()
  img.onload = () => {
    initCanvas()
    const canvas = canvasRef.value
    const c = ctx()
    if (!canvas || !c) return
    const width = canvas.offsetWidth
    const height = canvas.offsetHeight
    const scale = Math.min(width / img.width, height / img.height)
    const drawWidth = img.width * scale
    const drawHeight = img.height * scale
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, width, height)
    c.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
  }
  img.src = dataUrl
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement | null
  const file = input?.files?.[0]
  if (input) input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    ElMessage.error('请选择图片文件')
    return
  }
  if (file.size > 3 * 1024 * 1024) {
    ElMessage.error('签名图片不能超过 3MB')
    return
  }
  const reader = new FileReader()
  reader.onload = () => drawImage(String(reader.result))
  reader.readAsDataURL(file)
}

function isBlank(): boolean {
  const canvas = canvasRef.value
  const c = ctx()
  if (!canvas || !c) return true
  const { data } = c.getImageData(0, 0, canvas.width, canvas.height)
  // 用首个像素作为白色基准，逐像素采样，避免漏掉细笔画
  for (let i = 0; i < data.length; i += 16) {
    if (
      Math.abs(data[i] - 255) > 12 ||
      Math.abs(data[i + 1] - 255) > 12 ||
      Math.abs(data[i + 2] - 255) > 12
    ) {
      return false
    }
  }
  return true
}

function confirm() {
  const canvas = canvasRef.value
  if (!canvas) return
  if (isBlank()) {
    ElMessage.warning('请先手写签名或上传签名图片')
    return
  }
  emit('confirm', canvas.toDataURL('image/png'))
}
</script>

<template>
  <div class="signature-pad">
    <canvas
      ref="canvasRef"
      class="signature-canvas"
      @touchstart.prevent="startDraw"
      @touchmove.prevent="moveDraw"
      @touchend.prevent="endDraw"
      @touchcancel.prevent="endDraw"
      @mousedown="startDraw"
    />
    <div class="signature-tools">
      <el-button size="small" @click="clear">清除重签</el-button>
      <el-button size="small" @click="fileInputRef?.click()">上传签名图片</el-button>
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        class="hidden-file"
        @change="onFileChange"
      />
    </div>
    <div class="signature-hint">按住鼠标或手指在此处书写签名；PC 端也可上传已写好的签名图片。</div>
    <div class="signature-pad-footer">
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="primary" @click="confirm">确定</el-button>
    </div>
  </div>
</template>
