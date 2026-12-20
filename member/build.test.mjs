import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import vm from 'node:vm'
import { buildMember } from './build.mjs'

test('a single member Space pairs with its UI, without desktop tasks or bundled agents', async () => {
  const root = await mkdtemp(join(tmpdir(), 'bluebird-'))
  try {
    const out = join(root, 'package')
    const { dir, manifest, layout, source } = await buildMember(out)
    assert.deepEqual((await readdir(dir)).sort(), ['main.js', 'manifest.json', 'spaces'])
    assert.equal(manifest.id, 'member-bluebird')
    assert.deepEqual(JSON.parse(await readFile(join(dir, 'spaces', manifest.id, 'space.json'), 'utf8')), layout)
    assert.equal((await readFile(join(out, 'member.js'), 'utf8')), source)
    let calls = 0
    vm.runInNewContext(source, { document: { currentScript: { registerMemberUi(id, version, zh, en, space, setup) {
      assert.deepEqual([id, version, zh, en], [manifest.id, manifest.version, manifest.name, manifest.nameEn])
      assert.equal(space.id, manifest.id)
      setup({
        registerView(view) {
          calls++
          assert.equal(space.layout.main[0].type, 'plugin:' + id + ':' + view.id)
          assert.equal(typeof view.mount, 'function')
        },
        loadData: async () => null,
      })
    } } } })
    assert.equal(calls, 1)
    await assert.rejects(buildMember(out), { code: 'EEXIST' })
  } finally { await rm(root, { recursive: true, force: true }) }
})
