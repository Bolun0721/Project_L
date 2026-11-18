import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

/**
 * 外观设置：深浅主题 + 变体（强调色 / 纸色 / 切角 / 底纹 / 密度 / 动效）。
 * 只在这里改 <html> 上的属性，部件不各写各的颜色。
 */

const PRESETS = {
  standard: { accent: 'yellow', paper: 'neutral', cut: 'standard', ground: 'contours', density: 'standard', motion: 'full' },
  coldstore: { accent: 'ice', paper: 'cool', cut: 'tight', ground: 'grid', density: 'standard', motion: 'calm' },
  site: { accent: 'amber', paper: 'warm', cut: 'wide', ground: 'hatch', density: 'standard', motion: 'full' },
  nightshift: { accent: 'lime', paper: 'neutral', cut: 'standard', ground: 'plain', density: 'compact', motion: 'calm' }
}

export const PRESET_LABELS = {
  standard: '标准 · 黄',
  coldstore: '冷库 · 冰蓝',
  site: '工地 · 琥珀',
  nightshift: '夜班 · 荧绿'
}

export const useUiStore = defineStore(
  'ui',
  () => {
    const theme = ref('light') // 'light' | 'dark'
    const preset = ref('standard')
    const variant = ref({ ...PRESETS.standard })

    const isDark = computed(() => theme.value === 'dark')

    function apply() {
      const el = document.documentElement
      el.dataset.theme = theme.value
      el.classList.toggle('dark', theme.value === 'dark')
      el.dataset.efVariant = preset.value
      el.dataset.efAccent = variant.value.accent
      el.dataset.efPaper = variant.value.paper
      el.dataset.efCut = variant.value.cut
      el.dataset.efGround = variant.value.ground
      el.dataset.efDensity = variant.value.density
      el.dataset.efMotion = variant.value.motion
      try {
        localStorage.setItem('libris-theme', theme.value)
      } catch {
        /* 隐私模式下忽略 */
      }
    }

    function setTheme(next) {
      theme.value = next === 'dark' ? 'dark' : 'light'
      apply()
    }

    function toggleTheme() {
      setTheme(theme.value === 'dark' ? 'light' : 'dark')
    }

    function setPreset(name) {
      if (!PRESETS[name]) return
      preset.value = name
      variant.value = { ...PRESETS[name] }
      if (name === 'nightshift') theme.value = 'dark'
      apply()
    }

    return { theme, preset, variant, isDark, apply, setTheme, toggleTheme, setPreset }
  },
  { persist: true }
)
