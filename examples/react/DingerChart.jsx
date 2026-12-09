import { useEffect, useRef } from 'react'
import { createDingerChart } from 'dinger-charts'
import 'dinger-charts/style.css'

export function DingerChart({ candles, theme = 'dark', primary = '#13c2c2' }) {
  const container = useRef(null)
  const chart = useRef(null)
  useEffect(() => {
    chart.current = createDingerChart(container.current)
    return () => { chart.current.destroy(); chart.current = null }
  }, [])
  useEffect(() => { chart.current.setData(candles) }, [candles])
  useEffect(() => { chart.current.setOptions({ theme: { mode: theme, primary } }) }, [theme, primary])
  return <div ref={container} style={{ height: 480, width: '100%' }} />
}
