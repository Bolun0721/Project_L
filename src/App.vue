<script setup>
// 组件按需引入，但语言包要显式给（分页、日期选择、确认框的中文文案）
import zhCn from 'element-plus/es/locale/lang/zh-cn'
</script>

<template>
  <el-config-provider :locale="zhCn">
    <RouterView />
  </el-config-provider>
</template>
