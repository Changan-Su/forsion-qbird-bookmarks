// One model per plugin instance. All mounted views use the same host revision.
export function createLibrary(ctx) {
  const limit = 1024 * 1024
  const fits = value => new TextEncoder().encode(JSON.stringify(JSON.stringify(value))).length <= limit
  const unique = items => new Set(items.map(item => item.id)).size === items.length
  function link(raw) {
    if (typeof raw !== 'string' || !/^https?:\/\//i.test(raw.trim())) throw Error('invalidLink')
    let url
    try { url = new URL(raw) } catch { throw Error('invalidLink') }
    if (url.username || url.password) throw Error('invalidLink')
    return url.href
  }
  function snapshot(value) {
    if (value === null) return { schema: 1, items: [] }
    if (value?.schema !== 1 || !Array.isArray(value.items) || !value.items.every(item =>
      typeof item?.id === 'string' && item.id && typeof item.title === 'string' && item.title.trim() &&
      typeof item.text === 'string' && typeof item.savedAt === 'string' && Number.isFinite(Date.parse(item.savedAt)) &&
      link(item.url) === item.url) || !unique(value.items)) throw Error('unreadable')
    return value
  }
  // A selected desktop .bluebird/<id>.json file is a preview, never an instruction to open another file.
  function preview(record) {
    if (!record || typeof record.id !== 'string' || !record.id || typeof record.summaryMarkdown !== 'string' ||
      typeof record.notePath !== 'string' || !record.notePath) throw Error('invalidRecord')
    const url = link(record.sourceUrl || record.meta?.videoUrl)
    const title = typeof record.meta?.title === 'string' ? record.meta.title.trim() : ''
    return { url, title: title || new URL(url).hostname, text: record.summaryMarkdown }
  }
  let data, busy = false, failed = false
  const listeners = new Set()
  function notify() { for (const listener of listeners) listener() }
  async function reload() {
    if (busy) return
    busy = true
    notify()
    try {
      data = snapshot(await ctx.loadData())
      failed = false
    } catch {
      failed = true
    } finally {
      busy = false
      notify()
    }
  }
  async function add(draft) {
    if (busy || failed || !data) throw Error('reload')
    const url = link(draft.url)
    const item = { id: crypto.randomUUID(), url, title: draft.title.trim() || new URL(url).hostname,
      text: draft.text, savedAt: new Date().toISOString() }
    const next = snapshot({ ...data, items: [item, ...data.items] })
    if (!fits(next)) throw Error('tooLarge')
    busy = true
    notify()
    try {
      await ctx.saveData(next)
      // A host without a writable plugin bridge can return without saving anything.
      const saved = snapshot(await ctx.loadData())
      if (!saved.items.some(row => row.id === item.id)) throw Error('unconfirmed')
      data = saved
      return item.id
    } catch {
      failed = true
      throw Error('saveFailed')
    } finally {
      busy = false
      notify()
    }
  }
  return {
    get items() { return data?.items ?? [] },
    get busy() { return busy },
    get failed() { return failed },
    get writable() { return !!data && !busy && !failed },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    reload, add, preview,
  }
}
