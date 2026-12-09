<template><div ref="container" style="height:480px;width:100%" /></template>
<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { createDingerChart } from 'dinger-charts'
import 'dinger-charts/style.css'

const props = defineProps({ candles: { type: Array, required: true }, theme: { type: String, default: 'dark' }, primary: { type: String, default: '#13c2c2' } })
const container = ref(null)
let chart
onMounted(() => {
  chart = createDingerChart(container.value, { theme: { mode: props.theme, primary: props.primary } })
  chart.setData(props.candles)
})
watch(() => props.candles, value => chart?.setData(value))
watch(() => [props.theme, props.primary], ([mode, primary]) => chart?.setOptions({ theme: { mode, primary } }))
onBeforeUnmount(() => chart?.destroy())
</script>
