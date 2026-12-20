import test from 'node:test'
import assert from 'node:assert/strict'
import { createLibrary } from './library.mjs'

const draft = { url: 'https://example.org/article', title: 'A', text: 'saved text' }
function host(value = null) {
  return {
    value, writes: 0,
    async loadData() { return structuredClone(this.value) },
    async saveData(next) { this.writes++; this.value = structuredClone(next) },
  }
}

test('members reload their own collection, concurrent clicks do not double-submit', async () => {
  const a = host(), b = host()
  const lib = createLibrary(a)
  await lib.reload()
  const save = lib.add(draft)
  await assert.rejects(lib.add(draft), /reload/)
  await save
  assert.equal(a.writes, 1)
  const reopened = createLibrary(a), other = createLibrary(b)
  await Promise.all([reopened.reload(), other.reload()])
  assert.equal(reopened.items[0].text, draft.text)
  assert.deepEqual(other.items, [])
})

test('failed reads, invalid data and future formats cannot be replaced with an empty library', async () => {
  const ctx = host()
  const lib = createLibrary(ctx)
  await lib.reload()
  await lib.add(draft)
  const original = ctx.value.items[0]
  for (const bad of [undefined, {}, { schema: 2, items: [] }, { schema: 1, items: [original, original] },
    { schema: 1, items: [{ ...original, url: 'file:///test' }] }]) {
    ctx.value = bad
    await lib.reload()
    await assert.rejects(lib.add(draft), /reload/)
    assert.deepEqual(lib.items, [original])
  }
  ctx.loadData = async () => { throw Error('offline') }
  await lib.reload()
  assert.equal(lib.writable, false)
  assert.equal(ctx.writes, 1)
})

test('conflicts and silent saves require a fresh read before another write', async () => {
  for (const saveData of [async () => { throw Error('conflict') }, async () => {}]) {
    let attempts = 0
    const lib = createLibrary({ ...host(), saveData: async value => { attempts++; await saveData(value) } })
    await lib.reload()
    await assert.rejects(lib.add(draft), /saveFailed/)
    assert.equal(lib.items.length, 0)
    assert.equal(attempts, 1)
    await assert.rejects(lib.add(draft), /reload/)
    await lib.reload()
    assert.equal(lib.writable, true)
  }
})

test('desktop preview keeps only a link, title and readable text, with no writes until saving', async () => {
  const ctx = host(), lib = createLibrary(ctx)
  await lib.reload()
  const legacy = { id: 'old', notePath: 'Plugins/bluebird/A.md', sourceUrl: draft.url,
    meta: { title: 'A', thumbnail: 'ignored' }, summaryMarkdown: draft.text, segments: ['ignored'] }
  assert.deepEqual(lib.preview(legacy), draft)
  assert.throws(() => lib.preview({ items: [] }), /invalidRecord/)
  for (const url of ['javascript:void(0)', 'file:///test', 'https://user:pass@example.org', 'bad']) {
    assert.throws(() => lib.preview({ ...legacy, sourceUrl: url }), /invalidLink/)
    await assert.rejects(lib.add({ ...draft, url }), /invalidLink/)
  }
  for (const text of [undefined, {}, false]) await assert.rejects(lib.add({ ...draft, text }), /unreadable/)
  await assert.rejects(lib.add({ ...draft, text: '鸟'.repeat(350000) }), /tooLarge/)
  assert.equal(ctx.writes, 0)
  await lib.add(lib.preview(legacy))
  assert.doesNotMatch(JSON.stringify(ctx.value), /ignored|notePath|segments/)
})
