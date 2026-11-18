import { onMounted, onUnmounted, ref } from 'vue'

/**
 * 响应式断点：窄屏时少排几列，比横向滚动更好用。
 * 用法：const narrow = useMediaQuery('(max-width: 720px)')
 */
export function useMediaQuery(query) {
  const matches = ref(false)
  let mql = null
  const update = () => {
    if (mql) matches.value = mql.matches
  }

  onMounted(() => {
    mql = window.matchMedia(query)
    update()
    mql.addEventListener('change', update)
  })

  onUnmounted(() => {
    mql?.removeEventListener('change', update)
  })

  return matches
}
