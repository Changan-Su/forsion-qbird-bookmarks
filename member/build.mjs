// Build an unsigned, UI-only companion. Signing and island approval are separate deployment steps.
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createLibrary } from './library.mjs'
import { mountBluebird } from './view.mjs'

export async function buildMember(out) {
  const id = 'member-bluebird'
  const manifest = { id, version: '1.0.0', apiVersion: 1, name: '青鸟收藏夹', nameEn: 'Bluebird', main: 'main.js' }
  const layout = { id, name: { zh: manifest.name, en: manifest.nameEn }, icon: 'bookmark',
    layout: { main: [{ type: 'plugin:member-bluebird:library' }] }, requires: { views: ['plugin:member-bluebird:library'] } }
  const css = await readFile(new URL('member.css', import.meta.url), 'utf8')
  const dir = join(out, 'unit')
  await mkdir(out)
  await mkdir(join(dir, 'spaces', id), { recursive: true })
  await writeFile(join(dir, 'manifest.json'), JSON.stringify(manifest))
  await writeFile(join(dir, 'spaces', id, 'space.json'), JSON.stringify(layout))
  await writeFile(join(dir, 'main.js'), 'throw Error("Bluebird requires a member workspace")\n')
  const source = `document.currentScript.registerMemberUi(${[id, manifest.version, manifest.name, manifest.nameEn, layout].map(x => JSON.stringify(x)).join(',')}, ctx => {
    const library = (${createLibrary})(ctx)
    const mount = ${mountBluebird}
    const css = ${JSON.stringify(css)}
    ctx.registerView({ id: 'library', title: () => ctx.getLocale() === 'zh' ? '青鸟收藏夹' : 'Bluebird',
      icon: 'bookmark', singleton: true, mount: node => mount(node, ctx, library, css) })
    void library.reload()
  })\n`
  await writeFile(join(out, 'member.js'), source)
  return { manifest, layout, source, dir }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('Usage: node member/build.mjs <new-output-directory>')
  await buildMember(resolve(process.argv[2]))
}
