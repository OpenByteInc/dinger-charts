import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: {
      entry: { 'dinger-charts': 'src/index.js', klinecharts: 'src/adapters/klinecharts.js' },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
      cssFileName: 'dinger-charts'
    },
    rollupOptions: { external: id => id === 'three' || id.startsWith('three/') },
    target: 'es2022',
    sourcemap: true
  }
})
