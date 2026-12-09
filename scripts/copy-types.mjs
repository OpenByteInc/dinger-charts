import { copyFile } from 'node:fs/promises'

for (const name of ['index', 'klinecharts']) {
  await copyFile(new URL(`../src/types/${name}.d.ts`, import.meta.url), new URL(`../dist/${name}.d.ts`, import.meta.url))
}
