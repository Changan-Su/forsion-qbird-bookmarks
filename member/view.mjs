export function mountBluebird(node, ctx, library, css) {
  const strings = {
    heading: ['青鸟收藏夹', 'Bluebird'],
    scope: ['仅自己可见 · 当前岛', 'Private to you on this island'],
    search: ['搜索标题、网址或正文', 'Search titles, URLs or text'],
    add: ['新收藏', 'New bookmark'], save: ['保存收藏', 'Save bookmark'],
    open: ['打开原文 ↗', 'Open original ↗'], url: ['链接', 'Link'],
    title: ['标题', 'Title'], auto: ['留空时使用网站域名', 'Leave blank to use the domain'],
    note: ['阅读摘录或笔记', 'Excerpt or notes'], input: ['粘贴想留在岛上阅读的内容', 'Paste text you want to read here'],
    load: ['预览旧版记录', 'Preview a desktop record'],
    hint: ['选择青鸟 .bluebird 目录下的单条 JSON。保存后，链接、标题和正文会写入你在当前岛的收藏。', 'Choose one JSON record from the desktop .bluebird folder. Saving adds its link, title and text to your collection on this island.'],
    preview: ['预览中，尚未保存', 'Preview only. Not saved yet.'],
    capabilities: ['此处支持收藏和阅读。视频提取、转写和 AI 整理暂不可用。', 'Save and read bookmarks here. Video downloads, transcription and AI summaries are unavailable.'],
    empty: ['还没有收藏', 'No bookmarks yet'], none: ['没有匹配的收藏', 'No matching bookmarks'],
    blank: ['这条收藏只保存了链接。', 'This bookmark contains only a link.'],
    reload: ['重新读取', 'Reload collection'], loading: ['正在读取收藏…', 'Loading bookmarks…'],
    failed: ['无法确认最新内容。请重新读取后再保存。', 'Could not verify the latest collection. Reload before saving.'],
    invalidLink: ['请填写不含账号密码的 HTTP 或 HTTPS 链接。', 'Enter an HTTP or HTTPS link without a username or password.'],
    tooLarge: ['超过单个插件的 1 MiB 限额。请缩短正文后再试。', 'The collection exceeds 1 MiB. Shorten the text and try again.'],
    invalidRecord: ['请选一条含来源链接和正文的青鸟 JSON 记录，文件不超过 4 MiB。', 'Choose a Bluebird JSON record with a source link and text, up to 4 MiB.'],
    draft: ['继续编辑', 'Resume draft'], saveFailed: ['保存结果未确认。草稿已保留，请先重读并核对收藏。', 'Save unconfirmed. Your draft is here. Reload and check the collection.'],
  }
  const t = key => strings[key][ctx.getLocale() === 'zh' ? 0 : 1]
  const el = (tag, parent, cls, text) => {
    const elem = document.createElement(tag)
    if (cls) elem.className = cls
    if (text !== undefined) elem.textContent = text
    parent.append(elem)
    return elem
  }
  const root = el('section', node, 'bb-member')
  el('style', root, '', css)
  const staticText = []
  const label = (tag, parent, key, cls) => {
    const elem = el(tag, parent, cls)
    staticText.push(() => { elem.textContent = t(key) })
    return elem
  }
  const side = el('section', root, 'bb-shelf')
  const heading = el('header', side)
  label('h2', heading, 'heading')
  const count = el('span', heading)
  label('p', side, 'scope')
  const add = el('button', side, 'bb-add')
  const search = el('input', side)
  search.type = 'search'
  const list = el('div', side, 'bb-list')
  const pane = el('section', root, 'bb-pane')
  const notices = el('div', pane, 'bb-notices')
  notices.setAttribute('role', 'status')
  const retry = label('button', pane, 'reload')
  const reader = el('article', pane)
  const form = el('form', pane)
  label('h2', form, 'add')
  function field(key, placeholder, multiline = false) {
    const box = el('label', form)
    label('span', box, key)
    const control = el(multiline ? 'textarea' : 'input', box)
    staticText.push(() => { control.placeholder = placeholder === 'url' ? 'https://' : t(placeholder) })
    return control
  }
  const url = field('url', 'url'), title = field('title', 'auto'), note = field('note', 'input', true)
  url.inputMode = 'url'
  const actions = el('div', form, 'bb-actions')
  const save = label('button', actions, 'save', 'bb-save')
  save.type = 'submit'
  const pick = label('button', actions, 'load')
  pick.type = 'button'
  const file = el('input', actions)
  file.type = 'file'
  file.hidden = true
  file.accept = '.json,application/json'
  label('p', form, 'hint')
  label('p', pane, 'capabilities', 'bb-foot')
  let selected, message, pending = false, disposed = false
  const dirty = () => !!(url.value || title.value || note.value)
  function render() {
    if (disposed) return
    const rows = library.items
    if (selected === undefined && rows.length && !dirty()) selected = rows[0].id
    const item = rows.find(row => row.id === selected)
    count.textContent = String(rows.length)
    form.hidden = !!item
    reader.hidden = !item
    reader.replaceChildren()
    if (item) {
      el('small', reader, '', new URL(item.url).hostname + ' · ' + item.savedAt.slice(0, 10))
      el('h1', reader, '', item.title)
      const open = labelLink(reader, item.url)
      open.textContent = t('open')
      el('div', reader, 'bb-text', item.text || t('blank'))
    }
    add.textContent = '+ ' + t(dirty() ? 'draft' : 'add')
    retry.hidden = !library.failed
    retry.disabled = library.busy
    notices.textContent = message ? t(message) : library.failed ? t('failed') : library.busy ? t('loading') : ''
    save.disabled = !library.writable || pending
    pick.disabled = pending || dirty()
    for (const control of [url, title, note]) control.readOnly = pending
    const term = search.value.trim().toLowerCase()
    list.replaceChildren()
    for (const row of rows) {
      if (term && ![row.title, row.url, row.text].some(value => value.toLowerCase().includes(term))) continue
      const button = el('button', list)
      button.setAttribute('aria-pressed', String(row === item))
      el('strong', button, '', row.title)
      el('small', button, '', new URL(row.url).hostname)
      button.onclick = () => { selected = row.id; render(); pane.scrollTop = 0 }
    }
    if (!list.childElementCount && !library.busy && !library.failed) el('p', list, '', t(rows.length ? 'none' : 'empty'))
  }
  function labelLink(parent, href) {
    const anchor = el('a', parent)
    anchor.href = href
    anchor.target = '_blank'
    anchor.rel = 'noopener noreferrer'
    return anchor
  }
  function localize() {
    for (const update of staticText) update()
    search.placeholder = t('search')
    search.setAttribute('aria-label', t('search'))
    render()
  }
  add.onclick = () => { selected = null; render(); pane.scrollTop = 0; url.focus() }
  search.oninput = render
  form.oninput = () => { pick.disabled = dirty() || pending; add.textContent = '+ ' + t(dirty() ? 'draft' : 'add') }
  retry.onclick = () => { message = ''; void library.reload() }
  pick.onclick = () => file.click()
  file.onchange = async () => {
    const source = file.files[0]
    file.value = ''
    if (!source || pending || dirty()) return
    pending = true
    render()
    try {
      if (source.size > 4 * 1024 * 1024) throw Error('tooLarge')
      const draft = library.preview(JSON.parse(await source.text()))
      url.value = draft.url
      title.value = draft.title
      note.value = draft.text
      message = 'preview'
    } catch { message = 'invalidRecord' }
    finally { pending = false; render() }
  }
  form.onsubmit = async event => {
    event.preventDefault()
    if (pending || !library.writable) return
    pending = true
    message = ''
    render()
    try {
      selected = await library.add({ url: url.value, title: title.value, text: note.value })
      url.value = title.value = note.value = search.value = ''
      pane.scrollTop = 0
    } catch (error) {
      message = ['invalidLink', 'tooLarge'].includes(error.message) ? error.message : 'saveFailed'
    } finally { pending = false; render() }
  }
  const off = library.subscribe(render)
  const localeOff = ctx.subscribeLocale(localize)
  localize()
  return () => { disposed = true; off(); localeOff(); root.remove() }
}
