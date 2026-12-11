/**
 * 青鸟收藏夹插件自检:宿主同款 new Function('ctx', src) 求值 main.js,断言贡献点齐全(2 视图/2 命令/2 设置 + saveFolder→workFolder 迁移),
 * 并用极简 DOM 垫片验证 Markdown 渲染器**天然防 XSS**;再测一批纯函数(平台识别/链接抽取/产出解析/导出)。
 * 纯函数经 main.js 文末 __BLUEBIRD_TEST__ 钩子暴露。跑法:node check.mjs
 */
import { readFileSync } from 'node:fs'
import { strict as A } from 'node:assert'

const src = readFileSync(new URL('./main.js', import.meta.url), 'utf8')

// ── 极简 DOM 垫片 ──
function mkText(t) {
  const n = { tag: '#text', children: [], attrs: {}, appendChild() {}, setAttribute() {}, addEventListener() {} }
  let v = String(t); Object.defineProperty(n, 'textContent', { get: () => v, set: (x) => { v = String(x) } }); return n
}
function mkEl(tag) {
  const n = { tag, children: [], attrs: {}, addEventListener() {} }
  let own = ''
  n.appendChild = (c) => { if (c && c.tag === '#frag') for (const k of c.children) n.children.push(k); else n.children.push(c); return c }
  n.setAttribute = (k, val) => { n.attrs[k] = val }
  Object.defineProperty(n, 'textContent', { get: () => own + n.children.map((c) => c.textContent || '').join(''), set: (x) => { n.children.length = 0; own = String(x) } })
  return n
}
globalThis.document = { createElement: mkEl, createTextNode: mkText, createDocumentFragment: () => mkEl('#frag'), addEventListener() {} }
// Map 垫片 + 预置 1.2.x 自定义 saveFolder:求值时应被迁移成 workFolder
const _ls = new Map([['plugin.bluebird.saveFolder', 'myvids']])
globalThis.localStorage = { getItem: (k) => (_ls.has(k) ? _ls.get(k) : null), setItem: (k, v) => _ls.set(k, String(v)), removeItem: (k) => _ls.delete(k) }
const findAll = (node, tag) => { const out = []; const walk = (n) => { for (const c of (n.children || [])) { if (c.tag === tag) out.push(c); walk(c) } }; walk(node); return out }
const anyAttr = (node, key) => { let hit = false; const walk = (n) => { if (n.attrs && key in n.attrs) hit = true; for (const c of (n.children || [])) walk(c) }; walk(node); return hit }

// ── 求值 main.js ──
globalThis.__BLUEBIRD_TEST__ = {}
const reg = { views: [], commands: [], settings: [], status: [], listSources: [] }
// 语言广播垫片 = 宿主 pluginStore.subscribeLocale 的形状(返回退订函数);emitLocale() 手动播一次。
const localeSubs = new Set()
const emitLocale = () => { for (const f of Array.from(localeSubs)) f() }
const OPENED = { openFile: [], loadPage: [], openNote: [] } // 打开笔记走了哪条路,由下面的断言钉方向
const VAULT = { root: '/Users/x/My Vault' }  // 带空格:存档目录拼出来必须原样带着
const readiness = [] // ctx.registerReadiness 的注册(宿主 2026-09-21+;旧宿主没有,main.js 必须可选链)
const ctx = {
  registerView: (v) => reg.views.push(v), registerCommand: (c) => reg.commands.push(c),
  registerListSource: (x) => reg.listSources.push(x), // 统一左栏数据源(宿主 2026-08-25+)
  registerReadiness: (r) => { readiness.splice(0, readiness.length, ...readiness.filter((o) => o.id !== r.id), r) }, // 宿主同款:同 id 覆盖
  // 宿主同款:设置**同 key 覆盖**(pluginStore.registerSetting 先按 pluginId+key filter 再 append)
  registerSetting: (s) => { reg.settings = reg.settings.filter((o) => o.key !== s.key); reg.settings.push(s) },
  // 宿主同款:状态栏返回 update/dispose 句柄,update 原位改
  registerStatusItem: (s) => { const item = { ...s }; reg.status.push(item); return { update: (p) => Object.assign(item, p), dispose: () => { item.disposed = true } } },
  subscribeLocale: (cb) => { localeSubs.add(cb); return () => localeSubs.delete(cb) },
  notify() {}, activity: { log() {} }, openView() {},
  app: { notify() {}, writeFile: async () => {}, openFile(p) { OPENED.openFile.push(p) }, loadPage(p) { OPENED.loadPage.push(p) }, readFile: async () => null,
    vaultRoot: () => VAULT.root },
}
const dispose = new Function('ctx', src)(ctx)
// 上面 ctx.app 的读写走内存 vault:队列/建夹断言要看落盘轨迹
const V = new Map(); const writes = []
ctx.app.readFile = async (p) => (V.has(p) ? V.get(p) : null)
ctx.app.writeFile = async (p, t) => { V.set(p, t); writes.push(p) }
ctx.app.writeFileScoped = async (p,t,root,{create=false}={}) => {
  if(root!==VAULT.root)throw Error('vault changed')
  if(create && V.has(p))return false
  await ctx.app.writeFile(p,t);return true
}

// ── 贡献点契约 ──
A.equal(typeof dispose, 'function', 'setup 应返回 disposer')
A.ok(reg.views.find((v) => v.id === 'folder' && typeof v.mount === 'function'), '应注册 folder 视图')
// 2.0.0:自绘 library 视图已移除 —— 收藏夹左栏改由宿主统一工作区视图渲染本插件的列表源,
// 只此一套 UI(两套并存会让用户在旧布局里看到旧面)。这里反过来断言它**不再注册**。
A.ok(!reg.views.find((v) => v.id === 'library'), '不应再注册自绘 library 视图(左栏已统一)')
A.ok(reg.listSources && reg.listSources.find((x) => x.id === 'library-list'), '应注册 library-list 列表源(统一左栏数据源)')
A.ok(reg.commands.find((c) => c.id === 'bluebird-open'), '应注册 bluebird-open 命令')
A.ok(reg.commands.find((c) => c.id === 'bluebird-library'), '应注册 bluebird-library 命令')
A.deepEqual(reg.settings.map((s) => s.key).sort(), ['autoSave', 'defaultTemplate', 'detail'], '应声明三个设置(存储夹已改用宿主标准 workFolder,媒体项在自带面板)')
A.equal(localeSubs.size, 1, '顶层应订一次宿主语言广播(状态栏 + 设置项就地换语言)')

// ── 工作文件夹约定(1.3.0):默认走宿主 workFolder;老宿主退回 videos;saveFolder 一次性迁移 ──
A.equal(_ls.get('plugin.bluebird.workFolder'), 'myvids', '1.2.x 自定义 saveFolder 应迁移为 workFolder')
A.ok(!_ls.has('plugin.bluebird.saveFolder'), '迁移后旧 saveFolder 键应删除')

// ── 纯函数 ──
const T = globalThis.__BLUEBIRD_TEST__
for (const k of ['inline', 'renderMarkdown', 'linkifyTimestamps', 'safeHref', 'deriveTitle', 'sanitizeFileName', 'today', 'parsePlatform', 'extractUrl', 'isSupported', 'parseAgentOutput', 'fmtTime', 'toSRT', 'toTXT', 'toObsidian', 'onColorOf', 'readableOn', 'contrast']) {
  A.equal(typeof T[k], 'function', `钩子应暴露 ${k}`)
}

// ── 深浅色可读性(2026-07-25 回归:cream 暗色 --accent 是纸白 #f8f7f6,按钮写死白字 → 对比 1.02:1 全瞎) ──
A.ok(!/color:\s*#fff/i.test(src), 'CSS 里不许再出现写死的白字(强调色填充上的字一律 var(--bb-on-fill))')
// ASI 陷阱:无分号风格下,以 ( 或 [ 开头的行会粘到上一句尾部当调用/下标(菜单曾因此整体不弹)
const lines = src.split('\n')
const asi = [...lines.keys()].filter((i) => {
  if (!/^\s*[([]/.test(lines[i])) return false
  let p = i - 1; while (p >= 0 && !lines[p].trim()) p--
  return p >= 0 && /[)\]'"`\w]\s*$/.test(lines[p])
}).map((i) => i + 1)
A.equal(asi.length, 0, `以 ( [ 开头的行会被 ASI 粘到上一句:第 ${asi.join(',')} 行`)
A.ok(!src.includes('::-webkit-scrollbar'), '插件不得覆盖宿主原生滚动条样式')
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
// 真 LCL 配色(skins.css / tangu.css):强调色 × 兜底字色,对比度必须够读
for (const [name, ac] of [['cream-dark', '#f8f7f6'], ['cream-light', '#1c1c1c'], ['lovable-dark', '#ece7dd'],
  ['echo-dark', '#ff9a7d'], ['echo-light', '#ff8a6b'], ['qbird-dark', '#5fa3b2'], ['zhi', '#1e96eb']]) {
  const on = T.onColorOf(hex(ac))
  A.ok(T.contrast(hex(ac), hex(on)) >= 4.5, `${name} 强调色上的兜底字色对比度不足(${on})`)
}
A.equal(T.onColorOf(hex('#f8f7f6')), '#16161a', '纸白强调色上必须给深字')
A.equal(T.onColorOf(hex('#1c1c1c')), '#ffffff', '炭黑强调色上必须给白字')
// 强调色当前景用(链接/时间戳/选中态):与底色贴太近时要朝文字色掺开
const rgbOf = (s) => s.match(/\d+/g).map(Number)
const blended = rgbOf(T.readableOn(hex('#2a292b'), hex('#2a292b'), hex('#f2efe8'))) // 强调色 == 底色的极端情形
A.ok(T.contrast(blended, hex('#2a292b')) >= 3, '与底色同色的强调色应被掺开到 3:1')

// safeHref / deriveTitle / sanitizeFileName
A.equal(T.safeHref('javascript:alert(1)'), '', 'javascript: 应被拒')
A.equal(T.safeHref('https://x.com'), 'https://x.com', 'https 放行')
A.equal(T.deriveTitle('# 视频标题\n正文'), '视频标题')
A.equal(T.sanitizeFileName('a/b:c?d'), 'a_b_c_d')

// ⚠️ XSS:注入的 HTML 必须变字面文字
const box = mkEl('div')
T.renderMarkdown(box, '**hi** <img src=x onerror=alert(1)> `code`')
A.ok(box.textContent.includes('hi') && box.textContent.includes('<img') && box.textContent.includes('onerror'), '<img onerror> 应作为字面文字保留')
A.equal(findAll(box, 'img').length, 0, '绝不能创建 img 元素')
A.equal(anyAttr(box, 'onerror'), false, '绝不能设 onerror 属性')

// 结构 + 危险链接
const box2 = mkEl('div')
T.renderMarkdown(box2, '# H\n\n- a\n- b\n\n[good](https://x.com) [bad](javascript:evil)')
A.equal(findAll(box2, 'h1').length, 1)
A.equal(findAll(findAll(box2, 'ul')[0], 'li').length, 2)
const as = findAll(box2, 'a')
A.equal(as[0].attrs.href, 'https://x.com', '安全链接设 href')
A.equal(as[1].attrs.href, undefined, '危险协议不设 href')

// 图文剪藏:独占一行的 ![](https://…) 渲染成 <img>;非 https 一律不渲染(宿主 CSP img-src 也是这一档)
const box3 = mkEl('div')
T.renderMarkdown(box3, '# 标题\n\n![图一](https://cdn.x/a.jpg?w=1)\n\n正文\n\n![坏](javascript:alert(1))\n\n![也坏](http://cdn.x/b.jpg)')
const imgs = findAll(box3, 'img')
A.equal(imgs.length, 1, '只应渲染那一张 https 图')
A.equal(imgs[0].attrs.src, 'https://cdn.x/a.jpg?w=1', '图片 src 原样(查询串不能丢,小红书 CDN 靠它取图)')
A.equal(imgs[0].attrs.alt, '图一')
A.equal(findAll(box3, 'h1').length, 1, '图片行不该吃掉标题')

// 铺垫句:标题前那句「我先按技能…」要掐掉(2026-08-22 实跑里模型真写了,会原样存进笔记)
A.equal(T.stripPreamble('我先按技能抓取内容。\n\n# 标题\n\n正文'), '# 标题\n\n正文', '首标题前的铺垫应掐掉')
A.equal(T.stripPreamble('# 标题\n\n正文'), '# 标题\n\n正文', '本来就以标题开头的不动')
A.equal(T.stripPreamble('没有标题的一段话'), '没有标题的一段话', '整篇无标题时不许裁(会吃掉正文)')
A.equal(T.stripPreamble('- 要点一\n- 要点二\n\n## 小节'), '- 要点一\n- 要点二\n\n## 小节', '标题前是列表=正文,不是铺垫')
A.equal(T.stripPreamble('![[cover.jpg]]\n\n# 标题'), '![[cover.jpg]]\n\n# 标题', '标题前是图=正文,不是铺垫')
A.equal(T.stripPreamble(''), '')

// 存档件 ![[名]]:图 → img、音频 → audio(带 controls)、认不出的后缀 → 不造元素
const box4 = mkEl('div')
T.renderMarkdown(box4, '![[bluebird-a-01.jpg]]\n\n![[bluebird-a.m4a]]\n\n![[bluebird-a.mp4]]\n\n![[x.exe]]')
const wlImg = findAll(box4, 'img'), wlAud = findAll(box4, 'audio'), wlVid = findAll(box4, 'video')
A.equal(wlImg.length, 1); A.equal(wlAud.length, 1); A.equal(wlVid.length, 1)
A.equal(wlImg[0].attrs.src, `amadeus-asset://v/${encodeURIComponent(T.assetVaultRel('bluebird-a-01.jpg'))}`,
  '存档件应经 amadeus-asset:// 直出,整条 vault 相对路径 encodeURIComponent(照 toAssetUrl)')
A.equal(wlAud[0].attrs.controls, 'controls', '音频要给播放控件')
A.ok(!findAll(box4, 'embed').length && box4.textContent.includes('x.exe'), '认不出的后缀原样落成文字,不自造文件卡')

// 存档目录:默认开(宿主在「值=默认」时删键 → 判据必须是 !== 'false')
A.equal(T.mediaSaveDir(), `/Users/x/My Vault/${T.folderRoot()}/assets`, '默认应开启存档,且路径里的空格原样保留')
// 老用户关过开关 = 不保存;没动过 = 音频;新设的档位优先,且不回写旧键。
A.equal(T.mediaLevel(), 'audio')
localStorage.setItem('plugin.bluebird.saveMedia', 'false')
A.equal(T.mediaLevel(), 'none', '关过开关的老用户升级后仍是不保存')
A.equal(T.mediaSaveDir(), `/Users/x/My Vault/${T.folderRoot()}/assets`, '不保存档也要目录:封面不计入档位')
localStorage.setItem('plugin.bluebird.mediaLevel', 'video')
A.equal(T.mediaLevel(), 'video')
localStorage.setItem('plugin.bluebird.mediaLevel', 'nonsense')
A.equal(T.mediaLevel(), 'none', '认不出的值退回旧开关,不按缺省覆盖用户的选择')
localStorage.removeItem('plugin.bluebird.mediaLevel')
localStorage.setItem('plugin.bluebird.saveMedia', 'true')
A.equal(T.maxFileMb(), 500)
A.equal(T.fmtBytes(5983005), '5.7 MB')
A.equal(T.fmtBytes(1610612736), '1.5 GB')
A.equal(T.fmtBytes(0), '0 KB')
A.equal(T.assetKind('a.m4a'), 'audio'); A.equal(T.assetKind('a.mp4'), 'video'); A.equal(T.assetKind('a-01.jpg'), 'image')
A.deepEqual(T.embeddedAssets('![[Plugins/bluebird/assets/a.mp4]]\n![[b-01.jpg]] [[not.md]]'), ['a.mp4', 'b-01.jpg'])
VAULT.root = null
A.equal(T.mediaSaveDir(), null, '云端库/未开库没有本机路径,不能存档')
VAULT.root = '/Users/x/My Vault'

// 平台识别 + 内嵌地址
const yt = T.parsePlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
A.equal(yt.platform, 'youtube'); A.equal(yt.videoId, 'dQw4w9WgXcQ')
A.ok(/youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(yt.embed(0)), 'YouTube 应给 nocookie 内嵌地址')
A.ok(/start=90&autoplay=1/.test(yt.embed(90)), 'seek 应带 start 跳转并即播')
A.ok(!/autoplay/.test(yt.embed(0)), '首载不自动播放')
const bili = T.parsePlatform('https://www.bilibili.com/video/BV1xx411c7mD')
{ // 「要登录」只认 B 站:脚本的 blocked 优先,模型没转述时按报错原文认
  const b = { plat: { platform: 'bilibili' } }, y = { plat: { platform: 'youtube' } }
  A.ok(T.isLoginWall(b, { blocked: true, message: 'x' }), 'blocked flag means login wall')
  A.ok(T.isLoginWall(b, { message: 'Bilibili full media is unavailable (login, preview or restricted content)' }), 'script login text means login wall')
  A.ok(T.isLoginWall(b, { message: 'HTTP Error 412: Precondition Failed' }), '412 means login wall')
  A.ok(T.isLoginWall(b, { message: 'Bilibili metadata denied: -352 风控校验失败' }), '-352 means login wall')
  A.ok(!T.isLoginWall(b, { message: 'Unsupported Bilibili video URL' }), 'bad URL is not a login wall')
  A.ok(!T.isLoginWall(y, { blocked: true, message: 'Sign in to confirm your age' }), 'only Bilibili offers the connect card')
  A.ok(!T.isLoginWall(b, null), 'no error is not a login wall')
  A.ok(T.isBiliHost('https://www.bilibili.com/video/BV1xx411c7mD') && T.isBiliHost('https://b23.tv/abc'), 'real Bilibili hosts')
  A.ok(!T.isBiliHost('https://attacker.example/bilibili.com/video/BV1xx411c7mD') && !T.isBiliHost('https://bilibili.com.evil.test/video/BV1'), 'a lookalike URL never gets the sign-in')
  A.ok(T.isLocalEngine('http://127.0.0.1:3001') && T.isLocalEngine('http://localhost:5173/api') && !T.isLocalEngine('https://api.forsion.net') && !T.isLocalEngine(''), 'the sign-in only goes to a local engine')
}
A.equal(bili.platform, 'bilibili')
A.ok(/player\.bilibili\.com\/player\.html\?bvid=BV1xx411c7mD/.test(bili.embed(0)), 'Bilibili 应给 player.bilibili.com 内嵌地址(宿主 CSP 已放行)')
A.ok(/&t=90&autoplay=1/.test(bili.embed(90)), 'Bilibili seek 应带 &t= 并即播')
A.ok(/autoplay=0/.test(bili.embed(0)), 'Bilibili 首载不自动播放')
A.equal(T.isSupported('https://youtu.be/abc'), true)

// 分享页地址(写进笔记正文的时间戳链接用它;播放器地址只给我们自己端内的 iframe)
A.ok(/youtube\.com\/watch\?v=dQw4w9WgXcQ&t=90s/.test(yt.watch(90)), 'YouTube watch() 应给分享页 + t=90s')
A.ok(!/t=/.test(yt.watch(0)), 't=0 不必写进链接')
A.ok(/bilibili\.com\/video\/BV1xx411c7mD\?t=90/.test(bili.watch(90)), 'Bilibili watch() 应给分享页 + ?t=90')
A.ok(!/player\.bilibili/.test(bili.watch(90)), '⚠️ 播放器地址绝不能写进笔记(离开我们端内就是个裸播放器页)')

// ── [MM:SS] 升格成锚点(青鸟升级的核心:此前是纯文本,只在青鸟自绘视图里可点) ──
{
  const md = '# 标题\n\n[01:35] 讲到缓存\n\n[1:02:30] 收尾\n'
  const online = T.linkifyTimestamps(md, bili.watch, '')
  A.ok(/\[01:35\]\(https:\/\/www\.bilibili\.com\/video\/BV1xx411c7mD\?t=95\)/.test(online), '在线源应升格成标准 md 链接')
  A.ok(/\[1:02:30\]\(.*t=3750\)/.test(online), 'HH:MM:SS 也要认')

  const local = T.linkifyTimestamps(md, bili.watch, '存档.m4a')
  A.ok(/\[\[存档\.m4a#t=95\|01:35\]\]/.test(local), '已存档本地素材应走宿主 wiki 锚(可就地 seek)')
  A.ok(!/https:/.test(local), '有本地存档时不该再写外链')

  // 围栏内不许动:日志/数组下标里的 [00:12] 不是时间戳
  const fenced = T.linkifyTimestamps('```\n[00:12] log line\n```\n\n[00:12] 正文\n', bili.watch, '')
  A.ok(/```\n\[00:12\] log line\n```/.test(fenced), '⚠️ 代码围栏内的 [MM:SS] 必须原样保留')
  A.ok(/\[00:12\]\(https:/.test(fenced), '围栏外的仍要升格')

  // 已经是链接的不许二次包装(会把语法拧坏)
  const already = T.linkifyTimestamps('[01:35](https://x.com/a) 尾巴\n', bili.watch, '')
  A.equal(already.trim(), '[01:35](https://x.com/a) 尾巴', '已是链接的时间戳应原样不动')

  // 无 watch()(抖音/小红书/音乐三家)→ 原样保留,绝不造死链接
  A.equal(T.linkifyTimestamps('[01:35] x\n', null, '').trim(), '[01:35] x', '没有分享页地址时原样保留')
}

// 原生跨 View 时间引用:显式条目绑定、严格解析、旧格式不改盘。
{
  A.deepEqual(T.parseTimeReference('#bluebird=entry-1&t=83'), { entryId: 'entry-1', at: 83 })
  A.deepEqual(T.parseTimeReference('#bluebird=entry-1&t=1:02:30'), { entryId: 'entry-1', at: 3750 })
  for (const href of ['#bluebird=../other&t=1', '#bluebird=x&t=', '#bluebird=x&t=-1', '#bluebird=x&t=Infinity', '#bluebird=x&t=1&t=2', '#bluebird=x&t=01:99', 'javascript:alert(1)', 'https://example.com/#bluebird=x&t=2']) A.equal(T.parseTimeReference(href), null, href)
  A.equal(T.linkifyTimestamps('[01:23]', null, '', 'entry-1'), '[01:23](#bluebird=entry-1&t=83)')
  const untouched = '`[01:23]`\n[[01:23]]\n[01:23](https://example.com)\n[01:23]: /url\n\\[01:23]\n[01:99]\n```js\n[01:23]\n```'
  A.equal(T.linkifyTimestamps(untouched, null, '', 'entry-1'), untouched, '代码、wiki、已有链接、引用定义、转义和非法时间不改写')
  A.equal(T.archivedMediaName('![[原片.mp4]]'), '原片.mp4')
  A.equal(T.archivedMediaName('![[../原片.mp4]]'), null)
  const entry = { id: 'entry-1', sourceUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }
  A.deepEqual(T.legacyTimeReference('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90s', entry), { entryId: 'entry-1', at: 90 })
  A.equal(T.legacyTimeReference('https://www.youtube.com/watch?v=another&t=90s', entry), null)
  A.equal(T.legacyTimeReference('https://evil.example/watch?v=dQw4w9WgXcQ&t=90s', entry), null)
  V.set('videos/.bluebird/time-a.json', JSON.stringify({ id: 'time-a', notePath: 'a.md' }))
  V.set('videos/.bluebird/time-b.json', JSON.stringify({ id: 'time-b', notePath: 'b.md' }))
  V.set('a.md', '---\nbluebird_id: time-a\n---\n[00:14]')
  V.set('b.md', '---\nbluebird_id: time-b\n---\n[00:32]')
  const beforeWrites = writes.length
  A.equal((await T.entryForNote('a.md')).id, 'time-a')
  A.equal((await T.entryForNote('b.md')).id, 'time-b')
  A.equal(await T.entryForNote('unrelated.md'), null)
  A.equal(writes.length, beforeWrites, '旧笔记兼容只读,不重写正文')
  const calls = []
  const scope = T.playbackScope()
  const a = { scope, native: true, visible: () => true, entryId: () => 'time-a', open: ref => calls.push(['a', ref.at]) }
  const b = { scope, native: true, visible: () => true, entryId: () => 'time-b', open: ref => calls.push(['b', ref.at]) }
  T.playbackTargets.add(a); T.playbackTargets.add(b)
  T.requestTimestamp({ entryId: 'time-b', at: 32 })
  T.requestTimestamp({ entryId: '../escape', at: 0 })
  A.deepEqual(calls, [['b', 32]], '多播放器只定位引用对应的条目')
  T.playbackTargets.delete(a); T.playbackTargets.delete(b)
  V.delete('videos/.bluebird/time-a.json'); V.delete('videos/.bluebird/time-b.json'); V.delete('a.md'); V.delete('b.md')
}
A.equal(T.isSupported('https://example.com/x'), false)

// 音乐三家:识别得出、都不内嵌(宿主 CSP frame-src 没放行音乐播放器)、进得了输入框
const wy = T.parsePlatform('https://music.163.com/#/song?id=1330348068')
A.equal(wy.platform, 'netease'); A.equal(wy.videoId, '1330348068')
A.equal(T.parsePlatform('https://music.163.com/song?id=186016').videoId, '186016')
const qq = T.parsePlatform('https://y.qq.com/n/ryqq/songDetail/004Z8Ihr0JIu5s')
A.equal(qq.platform, 'qqmusic'); A.equal(qq.videoId, '004Z8Ihr0JIu5s')
A.equal(T.parsePlatform('https://y.qq.com/n/yqq/song/004Z8Ihr0JIu5s.html').videoId, '004Z8Ihr0JIu5s')
const am = T.parsePlatform('https://music.apple.com/cn/album/x/1444818058?i=1444818070')
A.equal(am.platform, 'applemusic'); A.equal(am.videoId, '1444818070')
A.equal(T.parsePlatform('https://music.apple.com/us/song/hey-jude/1441133101').videoId, '1441133101')
for (const u of ['https://music.163.com/#/song?id=1', 'https://163cn.tv/abc', 'https://y.qq.com/n/ryqq/songDetail/x', 'https://music.apple.com/us/song/x/1']) {
  A.equal(T.isSupported(u), true, `音乐链接应进得了输入框:${u}`)
  A.equal(T.isMusic(T.parsePlatform(u).platform), true, `应判定为音乐平台:${u}`)
  A.equal(T.parsePlatform(u).embed, null, `音乐平台不给内嵌播放器:${u}`)
}
A.equal(T.isMusic('bilibili'), false, '视频平台不许走音乐支线')

// 打开笔记:裸 .md 必须走 loadPage(在 Amadeus 里开)。宿主的 openFile 对没有插件文件类型认领的
// 裸 .md 会回落 openVaultFile = 系统默认程序(TextEdit)。⚠️这条断言的方向就是 bug 本身,别写反。
OPENED.openFile.length = 0; OPENED.loadPage.length = 0
T.openNotePath('青鸟收藏夹/2026-08-21-起风了.md')
A.deepEqual(OPENED.loadPage, ['青鸟收藏夹/2026-08-21-起风了.md'], '裸 .md 应走 loadPage 在 Amadeus 里打开')
A.deepEqual(OPENED.openFile, [], '裸 .md 绝不许走 openFile(会甩给系统默认程序,笔记在 TextEdit 里开)')
T.openNotePath('')
A.deepEqual(OPENED.loadPage.length, 1, '空路径不该触发打开')
ctx.app.openNote = (p, options) => OPENED.openNote.push({ p, options })
T.openNotePath('青鸟收藏夹/2026-09-19-原生分栏.md', false)
A.deepEqual(OPENED.openNote, [{ p: '青鸟收藏夹/2026-09-19-原生分栏.md', options: { reuseKey: 'bluebird-document', activate: false } }],
  '新宿主应把笔记后台同步进 Bluebird 的 Amadeus 伴随栏')
A.equal(OPENED.loadPage.length, 1, '有 openNote 时不应再绕回活动页 loadPage')
delete ctx.app.openNote
A.equal(T.isMusic(''), false)
// 平台名三语键都在(en 侧无中文由下面的词表对齐循环兜)
for (const p of ['netease', 'qqmusic', 'applemusic']) A.ok(T.platLabel(p) && T.platLabel(p) !== T.platLabel('zzz'), `${p} 应有平台显示名`)

// 分享文案抽链接
A.equal(T.extractUrl('看看这个 https://youtu.be/dQw4w9WgXcQ 很不错').includes('youtu.be/dQw4w9WgXcQ'), true)
// 小红书的真实分享文案:短链域名有 .cn,链接后面紧贴中文标点;Markdown 粘贴会转义 &
A.equal(T.extractUrl('标题... https://xhslink.cn/o/2Ez33pZrosk 存下口令,跳转【小红书】阅读~'), 'https://xhslink.cn/o/2Ez33pZrosk')
A.equal(T.extractUrl('标题 http://xhslink.com/a/abc,复制本条信息,打开【小红书】App查看'), 'http://xhslink.com/a/abc')
A.equal(T.extractUrl('https://www.xiaohongshu.com/explore/6ad8?xsec_token=a=\\&xsec_source=app_share'), 'https://www.xiaohongshu.com/explore/6ad8?xsec_token=a=&xsec_source=app_share')
A.equal(T.extractUrl('[链接](https://www.xiaohongshu.com/explore/6ad8?xsec_token=a=)'), 'https://www.xiaohongshu.com/explore/6ad8?xsec_token=a=')
A.equal(T.isSupported('https://xhslink.cn/o/2Ez33pZrosk'), true)
// 链接路径里的中文和成对括号要留着,否则丢歌曲 id
A.equal(T.extractUrl('听这首 https://music.apple.com/cn/song/晴天/123456789 不错'), 'https://music.apple.com/cn/song/晴天/123456789')
A.equal(T.extractUrl('https://github.com/a/b/blob/main/note(1).md'), 'https://github.com/a/b/blob/main/note(1).md')
A.equal(T.parsePlatform('https://xhslink.cn/o/2Ez33pZrosk').platform, 'xiaohongshu')

// 拆 Agent 产出:剥掉 bluebird 数据块
const parsed = T.parseAgentOutput('# 总结\n正文内容\n\n```json bluebird\n{"meta":{"title":"T"},"segments":[{"start":1,"end":2,"text":"hi"}],"tags":["a"]}\n```')
A.ok(!parsed.summary.includes('bluebird') && parsed.summary.includes('正文内容'), '数据块应从总结里剥掉')
A.equal(parsed.data.meta.title, 'T'); A.equal(parsed.data.segments[0].text, 'hi')

// 导出 + 时间
A.equal(T.fmtTime(65), '1:05'); A.equal(T.fmtTime(3665), '1:01:05')
A.ok(T.toSRT([{ start: 0, end: 1.5, text: 'hi' }]).startsWith('1\n00:00:00,000 --> 00:00:01,500\nhi'), 'SRT 格式')
A.equal(T.toTXT([{ start: 65, end: 66, text: 'x' }], true), '[1:05] x')

// ── 运行队列(1.4.0,照原版五态):node 无引擎 → 一路走到 error,验证泵/取消/清除的状态迁移 ──
const q1 = T.qAdd('https://youtu.be/dQw4w9WgXcQ', '通用', 'standard')
A.equal(q1.status, 'pending'); A.equal(q1.progressKey, 'stQueued'); A.equal(T.qStageText(q1), '排队中')
const q2 = T.qAdd('https://youtu.be/abc12345678', '通用', 'brief')
T.qCancel(q2.id) // pending 时取消 → 直接标错,不会被泵拾起
await new Promise((r) => setTimeout(r, 40))
A.equal(q1.status, 'error', '无引擎环境应落 error'); A.equal(q1.errKey, 'errNoEngine'); A.ok(T.qErrText(q1).includes('引擎'), T.qErrText(q1))
A.equal(q2.status, 'error'); A.equal(q2.errKey, 'canceled'); A.equal(T.qErrText(q2), '已取消')
// 队列项存的必须是**键**不是渲染好的串(否则入队那一刻的语言会被永久冻住,见 1.5.1)
A.equal(q1.error, '', '有词表键时不许再往 error 里塞成品串')
A.equal(T.qErrText({ errKey: '', error: 'boom from engine' }), 'boom from engine', '引擎回的原始错误没有键 → 裸串照出')
T.queue.items.push({ id: 'done1', status: 'completed' })
T.qClearDone()
A.ok(T.queue.items.find((i) => i.id === 'done1').hidden, '清除已完成只收起任务，保留日志')
A.ok(T.queue.items.find((i) => i.id === q1.id), '清除已完成不动 error 项')
T.qRemove(q1.id); T.qRemove(q2.id)
A.equal(T.queue.items.filter(i=>!i.hidden).length, 0, '移除后可见队列应清空，日志仍可查询')

// 阶段映射:pct 单调有据 + 五态过程枚举(parsing/transcribing);**返回键不返回串**(1.5.1)
A.deepEqual(T.stageOf({ type: 'status', payload: { state: 'queued' } }, ''), { pct: 10, key: 'stQueued', st: 'parsing' })
A.equal(T.stageText('stQueued'), '排队中', 'stageOf 的键渲染时才落地成当前语言')
A.equal(T.stageOf({ type: 'tool_call', payload: { name: 'run_bash' } }, '').st, 'transcribing')
A.equal(T.stageText('stgTool', { name: '' }), '调用 工具', '工具名缺失时的兜底词也得跟着语言走,不许在采集时冻住')
A.equal(T.stageOf({ type: 'token', payload: {} }, 'x'.repeat(60000)).pct, 92, 'token 阶段封顶 92')
A.equal(T.STEPS.length, 5, '步骤路标五段')

// 字数档位(照原版目标区间)
A.equal(T.wordState(500, 'brief'), '字数达标')
A.equal(T.wordState(100, 'brief'), '字数偏少')
A.equal(T.wordState(9999, 'detailed'), '字数偏多')
A.equal(T.wordState(500, ''), null, '无档位不评判')
A.equal(T.countWords('# 标题\n\n**加粗**正文 [1:23](x)'), 10, 'countWords 剥 Markdown 符号计字符')

// ── 首开即建工作文件夹(修「运行后看不到工作区」):索引缺失就写空索引,幂等 ──
await T.ensureWorkFolder()
A.ok(V.has('videos/.bluebird-index.json'), '老宿主(无 workFolder)在 videos/ 建索引')
ctx.app.workFolder = () => '青鸟收藏夹'
await T.ensureWorkFolder()
A.ok(V.has('青鸟收藏夹/.bluebird-index.json'), '新宿主按工作文件夹建索引')
const wN = writes.length
await T.ensureWorkFolder()
A.equal(writes.length, wN, '已有索引不重复写(幂等)')
{
  const root = VAULT.root, read = ctx.app.readFile
  VAULT.root = null
  let reads = 0
  ctx.app.readFile = async () => { reads++; VAULT.root = root; return null }
  await T.ensureWorkFolder()
  A.equal(reads, 0, '库未就绪时不得把静默 null 当成索引缺失')
  A.equal(writes.length, wN, '冷启期间不能写空索引覆盖收藏')
  VAULT.root = root
  // 模拟读索引期间切库
  ctx.app.readFile = async () => { VAULT.root = '/another-vault'; return null }
  await T.ensureWorkFolder()
  A.equal(writes.length, wN, '索引读取期间换库不能向新库写空索引')
  VAULT.root = root
  ctx.app.readFile = read
  V.set('青鸟收藏夹/.bluebird-index.json', '{broken index')
  await T.ensureWorkFolder()
  A.equal(V.get('青鸟收藏夹/.bluebird-index.json'), '{broken index', '损坏索引也应保留,不能初始化覆盖')
}

// ── 2.0.3 回归闸:订阅时必须重读索引(「明明有记录列表却是空」的根因) ──
// 插件是在宿主**启动期**被激活的,那一刻 vault 根还没恢复(宿主的 vault 引导是懒的),
// 顶层那次 listReload 拿到的是 readFile 的**静默 null**(不抛),lidx 就此定格为空,
// 此后只有 'saved' 才救得回来 —— 冷启进青鸟 Space 谁也不存东西,于是列表恒空。
// 宿主挂载列表面/切库都会重订阅,所以 subscribe() 是重读的正确门。
{
  const LS = reg.listSources.find((x) => x.id === 'library-list')
  V.set(`${T.folderRoot()}/.bluebird-index.json`, JSON.stringify({ folders: [], items: [
    { id: 'boot1', title: '库落地之后才读得到', platform: 'bilibili', date: '2026-08-28' },
  ] }))
  A.ok(!LS.items({}).some((r) => r.key === 'boot1'), '前提:此刻列表源还没读过这份新索引')
  const off = LS.subscribe(() => {})
  await new Promise((r) => setTimeout(r, 10))
  A.ok(LS.items({}).some((r) => r.key === 'boot1'), 'subscribe() 必须触发一次 listReload,否则启动期读空的列表永远回不来')
  A.equal(typeof off, 'function', 'subscribe() 仍须返回退订函数')
  off()
}

// Intelligent cards: stale vault reads must not repopulate a different active vault.
{
  const LS = reg.listSources.find((x) => x.id === 'library-list')
  const originalRead = ctx.app.readFile, originalRoot = VAULT.root
  const pending = []
  ctx.app.readFile = () => new Promise(resolve => pending.push(resolve))
  VAULT.root = '/vault-a'
  const offA = LS.subscribe(() => {})
  A.equal(LS.items({}).length, 0, 'old cache hidden immediately on scope change')
  VAULT.root = '/vault-b'
  const offB = LS.subscribe(() => {})
  pending[1](JSON.stringify({ folders: [], items: [{ id: 'b', title: 'B' }] }))
  await new Promise(r => setTimeout(r, 0))
  A.equal(LS.items({})[0].key, 'b')
  pending[0](JSON.stringify({ folders: [], items: [{ id: 'a', title: 'A' }] }))
  await new Promise(r => setTimeout(r, 0))
  A.equal(LS.items({})[0].key, 'b', 'late A must not replace current B')
  VAULT.root = '/vault-c'
  A.equal(LS.items({}).length, 0, 'changed scope cannot show old rows before resubscribe')
  offA(); offB(); ctx.app.readFile = originalRead; VAULT.root = originalRoot
}

// ── 2.0.2 列表源行首图标:平台官方 favicon(iconUrl),取不到才退词表键 ──
// lidx 是列表源的闭包私有态,订阅时必重读一次,借它把索引灌进去。
{
  const LS = reg.listSources.find((x) => x.id === 'library-list')
  V.set(`${T.folderRoot()}/.bluebird-index.json`, JSON.stringify({ folders: [], items: [
    { id: 'i1', title: 'B 站视频', platform: 'bilibili', date: '2026-08-28' },
    { id: 'i2', title: '网易云单曲', platform: 'netease', date: '2026-08-28' },
    { id: 'i3', title: '不认识的来源', platform: '', date: '2026-08-28' },
  ] }))
  const offRows = LS.subscribe(() => {})
  await new Promise((r) => setTimeout(r, 10))
  offRows()
  const rows = LS.items({})
  const by = (k) => rows.find((r) => r.key === k)
  A.equal(rows.length, 3, '列表源应投出三条(索引已灌进去)')
  A.equal(by('i1').iconUrl, 'https://www.bilibili.com/favicon.ico', 'bilibili 条目应带平台官方 favicon')
  A.equal(by('i2').iconUrl, 'https://s1.music.126.net/style/favicon.ico', '音乐平台同样走 favicon,不是只有视频站')
  A.equal(by('i3').iconUrl, undefined, '无平台的条目不给 iconUrl —— 留空才会退到词表图标')
  A.equal(by('i1').icon, 'link', '词表键必须仍在:老宿主不认 iconUrl,靠它兜底')
  A.equal(by('i2').icon, 'bookmark', '音乐的词表兜底仍是书签')
}

// ── 2.4 列表动作:都在写队列里重读索引;读不到不写;移出只动索引且可撤销 ──
{
  const LS = reg.listSources.find((x) => x.id === 'library-list')
  const path = `${T.folderRoot()}/.bluebird-index.json`, side = `${T.folderRoot()}/.bluebird/e2.json`
  const notes = [], read = () => JSON.parse(V.get(path)), settle = () => new Promise((r) => setTimeout(r, 10))
  const seed = { folders: [{ id: 'f1', name: 'Learning' }], items: [{ id: 'e1', title: 'One', folderId: 'f1', notePath: 'n1.md' }, { id: 'e2', title: 'Two', folderId: null, notePath: 'n2.md' }, { id: 'e3', title: 'Three', folderId: null, notePath: 'n3.md' }] }
  V.set(path, JSON.stringify(seed)); V.set('n2.md', 'keep me'); V.set(side, JSON.stringify({ id: 'e2', meta: { title: 'Two' }, summaryMarkdown: '# Two' }))
  const notifyBefore = ctx.notify; ctx.notify = (m, o) => notes.push({ m, o })
  const off = LS.subscribe(() => {}); await settle()
  A.equal(LS.itemMenu({ key: 'e2' }).find((a) => a.id === 'delete').danger, true, 'remove is a danger action, so the host keeps rename above it')
  LS.itemMenu({ key: 'e2' }).find((a) => a.id === 'delete').run(); await settle()
  A.deepEqual(read().items.map((x) => x.id), ['e1', 'e3'])
  A.equal(V.get('n2.md'), 'keep me', 'removing from the library keeps the note')
  A.ok(V.has(side), 'removing from the library keeps the sidecar')
  const undo = notes.at(-1).o.action; A.equal(undo.label, T.t('undo'))
  undo.run(); await settle()
  A.deepEqual(read().items.map((x) => x.id), ['e1', 'e2', 'e3'], 'undo restores the original position')
  undo.run(); await settle()
  A.equal(read().items.length, 3, 'a second undo does not duplicate the row')
  await LS.rename({ key: 'e2' }, '  Better\nname '); await settle()
  A.equal(read().items[1].title, 'Better name'); A.equal(read().items[1].titleEdited, true)
  A.equal(JSON.parse(V.get(side)).meta.title, 'Better name', 'the sidecar title follows, so the detail header agrees')
  for (const bad of ['{not json', JSON.stringify({ items: 'nope' })]) {
    V.set(path, bad); const before = writes.length, errors = notes.length
    LS.itemMenu({ key: 'e1' }).find((a) => a.id === 'delete').run(); await settle()
    A.equal(V.get(path), bad, 'an unreadable index is never rewritten')
    A.equal(writes.length, before); A.equal(notes.length, errors + 1); A.equal(notes.at(-1).o.level, 'error')
  }
  V.delete(path); const before = writes.length
  await A.rejects(T.mutateIndex(() => {}), /索引|index/i, 'a missing index is unknown, not empty')
  A.equal(writes.length, before); A.ok(!V.has(path))
  await T.mutateIndex((idx) => { idx.folders.push({ id: 'first', name: 'First' }) }, { allowMissing: true })
  A.equal(read().folders[0].id, 'first', 'the very first folder may create the index')
  await T.mutateIndex((idx) => { idx.folders.push({ id: 'second', name: 'Second' }) }, { allowMissing: true })
  A.equal(read().folders.length, 2, 'a later folder updates the existing index')
  V.set(path, JSON.stringify(seed)); V.set(side, JSON.stringify({ id: 'e2', meta: { title: 'Two' } }))
  const offScope = LS.subscribe(() => {}); await settle()
  const rootBefore = VAULT.root, source = JSON.stringify(seed)
  LS.itemMenu({ key: 'e2' }).find((a) => a.id === 'delete').run(); await settle()
  const undoLater = notes.at(-1).o.action, afterRemove = V.get(path)
  VAULT.root = '/another-library'; undoLater.run(); await settle()
  A.equal(V.get(path), afterRemove, 'undo never writes into a library the user switched to')
  A.equal(notes.at(-1).o.level, 'error'); VAULT.root = rootBefore
  V.set(path, source); const sideBefore = V.get(side), readBefore = ctx.app.readFile
  ctx.app.readFile = async (p) => { const value = await readBefore(p); if (p === side) VAULT.root = '/another-library'; return value }
  await LS.rename({ key: 'e2' }, 'Late name'); await settle()
  ctx.app.readFile = readBefore; VAULT.root = rootBefore
  A.equal(V.get(side), sideBefore, 'rename does not write a sidecar after the library changed'); A.equal(V.get(path), source)
  offScope()
  off(); ctx.notify = notifyBefore; V.delete(path); V.delete(side); V.delete('n2.md')
}

// ── 2.5 左栏文件夹树:文件夹在上,运行中只从 queue 合成,拖动落盘可撤销,读失败不当空 ──
{
  const now = new Date(2026, 9, 31)
  A.deepEqual(['2026-10-31', '2026-10-30', '2026-10-25', '2026-10-24', '2026-10-23', '2025-12-30', '2026-11-02', ''].map((d) => T.relDate(d, now)),
    ['今天', '昨天', '6 天前', '7 天前', '10-23', '2025-12-30', '11-02', ''], 'today, yesterday, N days, then month-day; the year only when it differs')
  A.equal(T.bareUrl('https://example.com/a/'), 'example.com/a')
  const before = { ...T }, notes = []; let LS = null
  const off2 = new Function('ctx', src)({ ...ctx, listCapabilities: ['tree', 'items', 'rename', 'group'], registerListSource: (x) => { LS = x }, registerView() {}, registerCommand() {}, registerSetting() {}, registerReadiness() {},
    registerStatusItem: () => ({ update() {}, dispose() {} }), subscribeLocale: () => () => {}, notify: (m, o) => notes.push({ m, o }) })
  const T2 = { ...T }; Object.assign(T, before)
  const path = `${T.folderRoot()}/.bluebird-index.json`, read = () => JSON.parse(V.get(path)), settle = () => new Promise((r) => setTimeout(r, 10))
  V.set(path, JSON.stringify({ folders: [{ id: 'f1', name: 'Learning' }, { id: 'f2', name: 'Design' }], items: [
    { id: 'a', title: 'https://example.com/raw', date: '2026-10-30', videoUrl: 'https://example.com/raw' }, { id: 'b', title: 'Beta', folderId: 'f1' }, { id: 'c', title: 'Gamma', folderId: 'gone' }, { id: 'd', title: 'Delta', folderId: 'f2' }] }))
  const off = LS.subscribe(() => {}); await settle()
  A.equal(LS.groups, undefined, 'a tree host gets no filter menu')
  A.deepEqual(LS.actions.map((x) => [x.primary, x.icon]), [[true, 'plus'], [undefined, 'hard-drive']])
  A.deepEqual(LS.groupActions.map((x) => x.label), [T.t('newFolder')], 'the overflow names an action, not an input prompt')
  A.deepEqual(LS.items({}).map((r) => r.key), ['folder:f1', 'folder:f2', 'a', 'b', 'c', 'd'], 'folders first; a dangling folder id is unfiled')
  A.equal(LS.items({}).find((r) => r.key === 'b').parent, 'folder:f1')
  A.equal(LS.items({}).find((r) => r.key === 'c').parent, undefined)
  A.equal(LS.items({}).find((r) => r.key === 'a').title, 'example.com/raw')
  A.equal(LS.items({})[0].hint, '1')
  A.ok(LS.items({ query: 'be', group: undefined }).every((r) => r.kind !== 'folder' && !r.parent))
  A.equal(LS.items({ query: 'be', group: undefined })[0].subtitle, 'Learning', 'search names the folder')
  A.deepEqual(LS.items({ query: '' }).map((r) => r.key), ['a', 'b', 'c', 'd'], 'the Intelligent UI card draws flat rows, so it gets no folders')
  // 运行中:进列表、不进索引;完成前是合成行,绑定已有条目时写在原行第二行
  T2.queue.items.push({ id: 't1', status: 'parsing', url: 'https://example.com/run', vault: T.taskScope?.() ?? '', progressKey: 'stQueued', plat: {} }, { id: 't2', status: 'parsing', url: 'https://example.com/b', replaceEntry: 'b', progressKey: 'stQueued', plat: {} })
  const live = LS.items({})
  A.ok(live.some((r) => r.key === 'run:t1' && r.subtitle && !r.draggable), 'a running task is a row with a second line and cannot be dragged')
  A.ok(!read().items.some((x) => x.id === 't1'), 'a running task is never written to the index')
  A.ok(live.find((r) => r.key === 'b').subtitle, 'a task on an existing entry marks that row')
  A.equal(live.filter((r) => r.key === 'run:t2').length, 0, 'and does not add a second row')
  A.deepEqual(LS.items({ query: '' }).map((r) => r.key), ['a', 'b', 'c', 'd'], 'the card never lists tasks')
  T2.queue.items.splice(0)
  // 拖动
  const folderRow = (id) => ({ key: 'folder:' + id, kind: 'folder' }), can = (keys, target) => LS.drop.canDrop({ items: keys }, target)
  A.equal(can(['a'], { item: folderRow('f1'), position: 'into' }), true)
  A.equal(can(['b'], { item: folderRow('f1'), position: 'into' }), false, 'already there')
  A.equal(can(['a'], { item: folderRow('f1'), position: 'before' }), false, 'a bookmark cannot sit between folders')
  A.equal(can(['a'], { item: { key: 'c' }, position: 'after' }), false, 'unfiled to unfiled changes nothing: order is by time')
  A.equal(can(['b'], { item: { key: 'a' }, position: 'after' }), true, 'between unfiled rows = out of the folder')
  A.equal(can(['folder:f2'], { item: folderRow('f1'), position: 'into' }), false, 'folders do not nest')
  A.equal(can(['run:t1'], { item: folderRow('f1'), position: 'into' }), false, 'tasks stay out of folders')
  await LS.drop.onDrop({ items: ['a'] }, { item: folderRow('f2'), position: 'into' }); await settle()
  A.equal(read().items.find((x) => x.id === 'a').folderId, 'f2', 'a drop lands on disk')
  notes.at(-1).o.action.run(); await settle()
  A.equal(read().items.find((x) => x.id === 'a').folderId ?? null, null, 'undo puts it back')
  await LS.drop.onDrop({ items: ['b'] }, { item: { key: 'd', parent: 'folder:f2' }, position: 'before' }); await settle()
  A.equal(read().items.find((x) => x.id === 'b').folderId, 'f2', 'between the rows of a folder = into that folder')
  await LS.drop.onDrop({ items: ['b'] }, { item: { key: 'a' }, position: 'after' }); await settle()
  A.equal(read().items.find((x) => x.id === 'b').folderId, null, 'and back out')
  await LS.drop.onDrop({ items: ['folder:f2'] }, { item: folderRow('f1'), position: 'before' }); await settle()
  A.deepEqual(read().folders.map((f) => f.id), ['f2', 'f1'], 'folder order is the array order')
  await LS.rename({ key: 'folder:f1', kind: 'folder' }, ' Study\n'); await settle()
  A.equal(read().folders.find((f) => f.id === 'f1').name, 'Study')
  // 读失败:留着上一份,不当空,也不往回写
  const rowsBefore = LS.items({}).length, broken = '{bad'
  V.set(path, broken); T2.bus.emit({ type: 'saved' }); await settle()
  A.equal(LS.items({})[0].key, 'index-error', 'a failed read says so')
  A.equal(LS.items({}).length, rowsBefore + 1, 'and keeps the rows it knew')
  A.equal(V.get(path), broken, 'and writes nothing back')
  off(); off2(); V.delete(path)
}

// ── 2.4 笔记标题只出现一次:文件名是标题,日期进属性,正文不重复同一句 H1 ──
{
  A.equal(T.dropRepeatedTitle('# Title\n\nBody', 'Title'), 'Body')
  A.equal(T.dropRepeatedTitle('## Title\n\nBody', 'Title'), '## Title\n\nBody', 'only a top H1 repeats the file name')
  A.equal(T.dropRepeatedTitle('Intro\n\n# Title', 'Title'), 'Intro\n\n# Title')
  const long = 'x'.repeat(80), md = `# ${long}\n\nBody`
  A.equal(T.dropRepeatedTitle(md, T.deriveTitle(md)), md, 'a truncated file name keeps the full heading')
  A.equal(T.sanitizeFileName('...hidden'), 'hidden', 'a title cannot become a hidden file')
  const saved = await T.saveEntry({ kind: 'video', summaryMarkdown: '# 标题一次\n\n正文', sourceUrl: 'https://example.com/a', meta: {}, segments: [], chapters: [], tags: [] })
  A.equal(saved.notePath, `${T.folderRoot()}/标题一次.md`, 'new notes are named by title, without a date prefix')
  const text = V.get(saved.notePath)
  A.ok(new RegExp(`^---[\\s\\S]*\\ndate: ${T.today()}\\n---`).test(text), 'the date moves into the note properties')
  A.ok(!text.includes('# 标题一次'), 'the body does not repeat the title')
  A.ok(text.includes('正文'))
  const idx = JSON.parse(V.get(`${T.folderRoot()}/.bluebird-index.json`)); idx.items[0].folderId = 'kept'; idx.items[0].title = 'My name'; idx.items[0].titleEdited = true
  V.set(`${T.folderRoot()}/.bluebird-index.json`, JSON.stringify(idx))
  const again = await T.saveEntry({ id: saved.id, kind: 'video', folderId: null, summaryMarkdown: '# 标题一次\n\n第二版', sourceUrl: 'https://example.com/a', meta: {}, segments: [], chapters: [], tags: [] })
  const row = JSON.parse(V.get(`${T.folderRoot()}/.bluebird-index.json`)).items.find((x) => x.id === saved.id)
  A.equal(again.notePath, `${T.folderRoot()}/标题一次-v2.md`, 'organizing again keeps the old note')
  A.equal(row.folderId, 'kept', 'organizing again keeps the folder'); A.equal(row.title, 'My name', 'organizing again keeps a renamed title')
  A.equal(JSON.parse(V.get(`${T.folderRoot()}/.bluebird/${saved.id}.json`)).meta.title, 'My name')
  const plat = (url) => T.parsePlatform(url)
  A.equal(T.isPageTask({ url: 'https://example.com/a', plat: plat('https://example.com/a') }), true, 'organizing a web page again stays on the page path')
  A.equal(T.isPageTask({ url: 'https://www.bilibili.com/video/BV1G4Jy6wEok', plat: plat('https://www.bilibili.com/video/BV1G4Jy6wEok') }), false)
  A.equal(T.isPageTask({ url: 'https://music.163.com/song?id=1', plat: plat('https://music.163.com/song?id=1') }), false)
  A.equal(T.isPageTask({ url: 'https://example.com/a', importText: 'x', plat: plat('https://example.com/a') }), false)
  A.match(T.pageTask('https://example.com/x'), /web_fetch: https:\/\/example\.com\/x/)
  A.ok(!/run_bash,? and|Use the bundled/.test(T.pageTask('https://example.com/x')), 'a web page must not go through the video scripts')
}

// ── 双语(1.5.0)①词表:两侧键集合必须完全相等;en 侧不许留中文;占位符两侧对齐 ──
const zhKeys = Object.keys(T.MSG.zh).sort(), enKeys = Object.keys(T.MSG.en).sort()
A.deepEqual(enKeys, zhKeys, 'MSG.zh 与 MSG.en 的键集合必须完全相等(漏翻一条就红)')
const CJK_RE = /[一-鿿]/
const phOf = (s) => (String(s).match(/\{[a-zA-Z]+\}/g) || []).sort().join(',')
for (const k of zhKeys) {
  A.ok(String(T.MSG.zh[k]).length > 0 && String(T.MSG.en[k]).length > 0, `MSG.${k} 两侧都不许是空串`)
  A.ok(!CJK_RE.test(String(T.MSG.en[k])), `MSG.en.${k} 里还有中文:${T.MSG.en[k]}`)
  A.equal(phOf(T.MSG.en[k]), phOf(T.MSG.zh[k]), `MSG.${k} 两侧的 {占位符} 不一致`)
}

// ── 双语 ②切 en:渲染层真的吐英文(mock ctx 的 getLocale 就是宿主那个接缝) ──
// 先在中文界面下灌一条**已存在**的失败队列项:切语言后它必须跟着换语言(1.5.1 回归闸;
// 此前 error/progressLabel 存的是入库那一刻渲染好的串 → 英文界面里永久残留「请先登录 Forsion」)
const stale = T.qAdd('https://youtu.be/dQw4w9WgXcQ', '通用', 'standard')
await new Promise((r) => setTimeout(r, 40))
A.equal(T.qErrText(stale), '未连接到 Tangu 引擎', '入队时应是中文')
ctx.getLocale = () => 'en'
A.equal(T.qErrText(stale), 'Not connected to the Tangu engine', '**已在队列里**的旧错误项必须跟着切语言')
A.equal(T.qStageText(stale), 'Queued', '**已在队列里**的旧阶段文案必须跟着切语言')
T.qRemove(stale.id)
A.equal(T.L(), 'en', 'L() 应现读 ctx.getLocale,不缓存')
// 语言广播:状态栏就地更新;设置项同 key 重注册(宿主是覆盖不是 append,所以不许长出重复行)
emitLocale()
A.equal(reg.status[0].text, '🐦 Bluebird', '状态栏项应经 update() 就地换成英文')
A.equal(reg.status[0].title, 'Open Bluebird')
A.deepEqual(reg.settings.map((s) => s.key), ['defaultTemplate', 'detail', 'autoSave'], '切语言重注册设置不许长出重复行,顺序也不许变')
A.equal(reg.settings[0].label, 'Default template', '设置项标签应跟着切语言(宿主 registerSetting 同 key 覆盖)')
A.equal(reg.settings[1].label, 'Default detail level (brief/standard/detailed)')
A.equal(reg.settings[2].label, 'Enhanced auto mode')

// ── 增强自动模式:开关必须落进 vault 镜像文件 ───────────────────────────────
// 引擎进程里的「青鸟链接收藏」技能读不到渲染进程的 localStorage,只能读这个文件。
{
  const before = writes.length
  A.equal(await T.mirrorLinkMode(), false, '值没变不该重复落盘(30s 轮询不许每跳都写)')
  _ls.set('plugin.bluebird.autoSave', 'true')
  A.equal(await T.mirrorLinkMode(), true, '开关翻开必须写镜像文件')
  A.deepEqual(JSON.parse(V.get(T.MODE_FILE)), { autoSave: true }, '镜像内容 = {autoSave:true}')
  _ls.set('plugin.bluebird.autoSave', 'false')
  await T.mirrorLinkMode()
  A.deepEqual(JSON.parse(V.get(T.MODE_FILE)), { autoSave: false }, '关掉必须回写 false —— 留着 true 会让技能一直自动存')
  A.equal(writes.length, before + 2, '两次真变更 = 两次落盘')
  // 关着 + 库里没有这个文件(例:切到一个没用过本功能的库)→ 不许凭空造
  _ls.set('plugin.bluebird.autoSave', 'true'); await T.mirrorLinkMode()
  V.delete(T.MODE_FILE)
  _ls.set('plugin.bluebird.autoSave', 'false')
  A.equal(await T.mirrorLinkMode(), false, '关着且库里没有该文件 → 不许凭空造(没用过本功能的库应保持干净)')
  A.equal(V.has(T.MODE_FILE), false, '上一条不许顺手写出文件')
}
A.equal(T.t('queueTitle'), 'Organizing queue', 'en 下 t() 应给英文串')
A.equal(T.badge('xiaohongshu').textContent, 'Xiaohongshu', 'en 下平台徽标(真 DOM 节点)应渲染英文')
A.equal(T.wordState(100, 'brief'), 'Too short', 'en 下字数横幅应是英文')
A.equal(T.stageText(T.stageOf({ type: 'status', payload: { state: 'queued' } }, '').key), 'Queued', 'en 下进度阶段文案应是英文')
A.equal(T.stageText('stgTool', { name: '' }), 'Running tool', 'en 下工具名兜底也应是英文')
A.equal(T.tplLabel('学术'), 'Academic', 'en 下模板显示名是英文,而值仍是中文 canonical')
A.equal(T.detailLabel('detailed'), 'Detailed', 'en 下详细度显示名应是英文')
A.equal(T.deriveTitle(''), 'Video note', 'en 下产出标题兜底应是英文')
A.equal(T.t('hintCountOne', { n: 1 }), ' · 1 segment', 'en 下 1 条字幕要用单数(不许硬拼 "1 segments")')
A.ok(!/[＋]/.test(T.MSG.en.libNew + T.MSG.en.libAddFolder), 'en 侧不许用全角＋(在拉丁文本里撑一格)')
const enQ = T.qAdd('https://youtu.be/dQw4w9WgXcQ', '通用', 'brief')
A.equal(T.qStageText(enQ), 'Queued', 'en 下新入队项的阶段文案应是英文')
await new Promise((r) => setTimeout(r, 40))
A.equal(T.qErrText(enQ), 'Not connected to the Tangu engine', 'en 下队列错误文案应是英文')
T.qRemove(enQ.id)
A.equal(T.queue.items.filter(i=>!i.hidden).length, 0)

// ── 双语 ②′ 切语言重画不许吞掉用户正在编辑的现场(1.5.1 回归闸:repaint 整树重建前后搬运) ──
// QA 记录只活在 DOM 里(没有 state 备份),抹了就是真丢 —— 所以这里断言的是节点**同一性**。
const snapHome = T.snapshotStage({ querySelector: (s) => ({
  '[data-url]': { value: 'https://www.bilibili.com/video/BV1xx411c7mD' },
  '[data-tpl]': { value: '学术' }, '[data-detail]': { value: 'detailed' },
}[s] || null) }, 'home')
const freshHome = { '[data-url]': { value: '' }, '[data-tpl]': { value: '通用' }, '[data-detail]': { value: 'standard' } }
T.restoreStage({ querySelector: (s) => freshHome[s] || null }, snapHome)
A.equal(freshHome['[data-url]'].value, 'https://www.bilibili.com/video/BV1xx411c7mD', '切语言不许吞掉刚粘的链接')
A.equal(freshHome['[data-tpl]'].value, '学术', '切语言不许把模板打回默认')
A.equal(freshHome['[data-detail]'].value, 'detailed', '切语言不许把详细度打回默认')
const qaAsk = { m: 'q1' }, qaAns = { m: 'a1' }
const snapDetail = T.snapshotStage({ querySelector: (s) => ({
  '[data-qalog]': { children: [qaAsk, qaAns] }, '[data-qin]': { value: '正在打字的下一个问题' },
}[s] || null) }, 'detail')
const freshLog = { children: [], appendChild(n) { this.children.push(n) } }
const freshQin = { value: '' }
T.restoreStage({ querySelector: (s) => (s === '[data-qalog]' ? freshLog : s === '[data-qin]' ? freshQin : null) }, snapDetail)
A.equal(freshLog.children.length, 2, '切语言必须把整段 QA 记录搬过去')
A.equal(freshLog.children[0], qaAsk, '搬的应是原节点本身(不是复制,时间戳 handler 才还能用)')
A.equal(freshLog.children[1], qaAns)
A.equal(freshQin.value, '正在打字的下一个问题', '切语言不许吞掉还没发出去的那句提问')
// 纯函数绿了但调用点被删掉,用户照样丢内容 → 连调用点一起钉住(node 里挂不起真视图,只能盯源码)
const repaintSrc = /function repaint\(\) \{[\s\S]*?\n  \}/.exec(src)
A.ok(repaintSrc, '应能定位到 repaint()')
A.ok(/snapshotStage\(/.test(repaintSrc[0]) && /restoreStage\(/.test(repaintSrc[0]), 'repaint() 必须先快照现场再回填,不许整树重建了事')
A.ok(!/progressLabel/.test(src), '队列项不许再存渲染好的阶段串(progressLabel):存 progressKey,渲染时才 t()')

// ── 双语 ③切回中文:中文界面必须原样还在(不许为了过门禁把中文串删掉了事) ──
ctx.getLocale = () => 'zh'
A.equal(T.badge('xiaohongshu').textContent, '小红书', '切回 zh 后中文界面必须原样还在')
A.equal(T.wordState(100, 'brief'), '字数偏少')
A.equal(T.tplLabel('学术'), '学术')
delete ctx.getLocale
A.equal(T.L(), 'zh', '旧宿主(无 getLocale)必须回退中文 canonical')
A.equal(T.t('queueTitle'), '整理队列')

// ── Unit / Web: local collection is independent of Server, engine and account ──
{
  const originalFetch = globalThis.fetch
  let requests = 0
  globalThis.fetch = async () => { requests++; throw new Error('Network must not be used for a plain bookmark') }
  globalThis.window = { tangu: { unitPage: true, executionCapabilities: { host: false }, getConfig: async () => ({}) } }
  _ls.set('forsion_token', 'unrelated-old-account-token')
  try {
    A.equal((await T.getCfg()).backendUrl, '', 'an unavailable Unit engine must not silently fall back to /api')
    A.equal((await T.getCfg()).token, '', 'Unit must never borrow the legacy global account token')
    const a = await T.saveLink('https://example.test/offline?one=1')
    const b = await T.saveLink('https://example.test/offline?two=2')
    A.notEqual(a.notePath, b.notePath, 'bookmarks with the same title must not overwrite each other')
    A.ok(V.get(a.notePath).includes('https://example.test/offline?one=1'))
    A.ok(V.get(b.notePath).includes('https://example.test/offline?two=2'))
    const bookmark = await T.loadEntry(a.id)
    A.equal(bookmark.kind, 'link', 'bookmark sidecar must survive a fresh read')
    A.ok(bookmark.savedAt, 'bookmark stores its actual save time')
    A.equal(bookmark.generatedAt, undefined, 'a plain link was saved, not generated by AI')
    A.ok(/^---[\s\S]*\nsource: https:\/\/example\.test\/offline\?one=1\n[\s\S]*---/.test(V.get(a.notePath)) && !/生成|Generated/.test(V.get(a.notePath)), 'a plain bookmark keeps its source in the properties and never claims AI generated it')
    A.ok((await T.readIndex()).items.some((item) => item.id === b.id && item.kind === 'link'), 'bookmark kind is retained in the normal index')
    A.equal(T.httpLink('Read this https://example.test/offline?one=1 later').href, 'https://example.test/offline?one=1', 'generic links also support share text')
    await A.rejects(T.saveLink('javascript:alert(1)'), /HTTP/)
    A.equal(requests, 0, 'saving, reading and invalid link rejection must make zero network requests')
    for (const locale of ['zh', 'en']) {
      ctx.getLocale = () => locale
      const markup = T.bookmarkDetailMarkup()
      A.ok(markup.includes(T.t('linkContentHint')), 'bookmark states that page content was not fetched')
      A.ok(markup.includes('data-summary') && markup.includes('data-gen'), 'bookmark retains content and saved-time surfaces')
      for (const selector of ['data-media', 'data-qin', 'data-ask', 'data-transcript', 'data-tab', 'data-hint', 'data-restart']) {
        A.ok(!markup.includes(selector), 'bookmark must not show video/AI controls: ' + selector)
      }
      A.ok(!markup.includes(T.t('hintSummary')))
      A.ok(!markup.includes(T.t('qaPlaceholder')))
      A.equal(T.t('linkLabel'), locale === 'en' ? 'Link' : '链接')
      A.equal(T.t('savedAt', { time: 'fixture' }), locale === 'en' ? 'Saved fixture' : '保存于 fixture')
    }
    delete ctx.getLocale

    VAULT.root = 'cloud://tenant-vault'
    A.equal(T.mediaSaveDir(), null, 'cloud root is not a writable host path')
    VAULT.root = '/vault'
    A.equal(T.mediaSaveDir(), null, 'Unit virtual/remote roots need an explicit same-host path mapping')
    ctx.app.hostPath = () => null
    A.equal(T.mediaSaveDir(), null, 'explicit unavailable host mapping must not trigger desktop fallback')
    ctx.app.hostPath = (p) => '/unit/local-vault/' + p
    A.equal(T.mediaSaveDir(), '/unit/local-vault/' + T.folderRoot() + '/assets')
    delete ctx.app.hostPath

    A.equal(T.archivedAssetUrl('cover.jpg'), '', 'browser without an asset bridge must not emit Electron-only URLs')
    ctx.app.assetUrl = (p) => '/web/vault/asset?path=' + encodeURIComponent(p) + '&token=asset-scope'
    const box = mkEl('div')
    T.renderMarkdown(box, '![[cover.jpg]]\n\n![[audio.m4a]]')
    A.equal(findAll(box, 'img')[0].attrs.src, '/web/vault/asset?path=' + encodeURIComponent(T.assetVaultRel('cover.jpg')) + '&token=asset-scope')
    A.equal(findAll(box, 'audio')[0].attrs.controls, 'controls')
    for (const p of ['../cover.jpg', '..\\cover.jpg', '/cover.jpg']) A.equal(T.archivedAssetUrl(p), '', 'archive names may not escape their folder')
    delete ctx.app.assetUrl

    window.tangu.getConfig = async () => ({ backendUrl: '/web/engine/', token: 'unit-owner-session', modelId: 'fixture' })
    let cfg = await T.getCfg()
    A.equal(T.engineError(cfg), 'errNoHostExecution')
    await A.rejects(T.runAgent(cfg, 'session', 'Analyze', null), /本机执行/)
    A.equal(requests, 0, 'unsupported execution must fail before submitting a task')
    window.tangu.executionCapabilities.host = true
    cfg = await T.getCfg()
    const calls = []
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options })
      if (calls.length === 1) return new Response(JSON.stringify({ runId: 'local-run' }), { status: 200 })
      return new Response('data: {"seq":1,"type":"done","payload":{"content":"# Local engine result"}}\n\n', { status: 200 })
    }
    A.equal(await T.runAgent(cfg, 'session', 'Analyze', null), '# Local engine result')
    A.equal(calls[0].url, '/web/engine/agent/runs')
    A.equal(calls[0].options.headers.Authorization, 'Bearer unit-owner-session')
    A.equal(JSON.parse(calls[0].options.body).agent_config.agentSlug, 'bluebird')
    A.equal(JSON.parse(calls[0].options.body).agent_config.execMode, 'host')
    A.equal(calls[1].url, '/web/engine/agent/runs/local-run/events?fromSeq=0')
    await A.rejects(T.asrTranscribeFile('/unit/audio.wav'), /未提供音频文件转写/)
    window.tangu.transcribeAudioFile = async (p, options) => {
      A.equal(p, '/unit/audio.wav'); A.equal(options.timestamps, true)
      return { text: 'Caption', segments: [{ start: 0, end: 2, text: 'Caption' }] }
    }
    A.deepEqual(await T.asrTranscribeFile('/unit/audio.wav'), { text: 'Caption', segments: [{ start: 0, end: 2, text: 'Caption' }] })

    // ── 插件脚本入口:没有 shell 的多账号引擎(executionCapabilities.pluginScripts)──
    delete window.tangu.transcribeAudioFile
    window.tangu.executionCapabilities = { host: false, pluginScripts: true }
    window.tangu.getConfig = async () => ({ backendUrl: '/web/engine', token: 'tunnel', modelId: 'fixture' })
    cfg = await T.getCfg()
    A.equal(T.engineError(cfg), '', 'plugin scripts are enough to run the fetch on a page whose identity comes from the page')
    A.equal(T.scriptMode(cfg), true)
    A.deepEqual(T.engineHeaders(cfg), {}, 'the device-page placeholder token is never sent as a bearer token')
    A.deepEqual(T.engineHeaders(cfg, true), { 'Content-Type': 'application/json' })
    calls.length = 0
    A.equal(await T.runAgent(cfg, 'session', 'Analyze', null), '# Local engine result')
    A.equal(calls[0].options.headers.Authorization, undefined, 'starting a run must not carry the placeholder')
    A.equal(calls[1].options.headers.Authorization, undefined, 'subscribing must not carry the placeholder')
    window.tangu.getConfig = async () => ({ backendUrl: '/web/engine', token: '', modelId: 'fixture' })
    A.equal(T.engineError(await T.getCfg()), '', 'an empty token on a Unit page is not a missing sign-in')
    window.tangu.executionCapabilities = { host: false }
    A.equal(T.engineError(await T.getCfg()), 'errNoHostExecution', 'neither shell nor plugin scripts: still only save and read')
    window.tangu.executionCapabilities = { host: true, pluginScripts: true }
    A.equal(T.scriptMode(await T.getCfg()), false, 'a host with a shell keeps the run_bash path')
    const task = { url: 'https://b23.tv/AbCd12', tpl: '通用', detail: 'standard', requirements: '', plat: { platform: 'bilibili', videoId: '' } }
    const msg = T.scriptTask(task, '<spec>')
    A.ok(msg.includes('run_plugin_script') && msg.includes('skill "bluebird-video"') && msg.includes('args ["https://b23.tv/AbCd12"]'), msg)
    A.ok(!msg.includes('run_bash') && !msg.includes('--save-to') && !msg.includes('The host handles speech recognition'), 'no shell, no archive, no host speech hand-off')
    A.ok(/transcribe_audio[\s\S]*same turn/.test(msg), 'speech recognition happens in the same turn')
    const music = T.scriptTask({ ...task, url: 'https://music.163.com/song?id=1', plat: { platform: 'netease', videoId: '' } }, '<spec>')
    A.ok(music.includes('scripts/music_meta.py') && !music.includes('transcribe.py'), music)
    A.equal(T.stageOf({ type: 'tool_call', payload: { name: 'run_plugin_script' } }, '').key, 'stgFetching')
    A.equal(T.stageOf({ type: 'tool_call', payload: { name: 'transcribe_audio' } }, '').key, 'stgAsr')
  } finally {
    globalThis.fetch = originalFetch
    delete globalThis.window
    _ls.delete('forsion_token')
    VAULT.root = '/Users/x/My Vault'
    delete ctx.app.hostPath; delete ctx.app.assetUrl
    delete ctx.getLocale
  }
  // Desktop without a token still needs sign-in; the placeholder is not a token there either.
  globalThis.window = { tangu: { getConfig: async () => ({ backendUrl: 'http://127.0.0.1:1', token: '' }) } }
  A.equal(T.engineError(await T.getCfg()), 'errNeedLogin')
  window.tangu.getConfig = async () => ({ backendUrl: 'http://127.0.0.1:1', token: 'tunnel' })
  A.equal(T.engineError(await T.getCfg()), 'errNeedLogin')
  delete globalThis.window
  // Legacy desktop fallback remains available, while a cloud URI is never treated as a path.
  VAULT.root = 'cloud://vault-id'
  A.equal(T.mediaSaveDir(), null)
  VAULT.root = 'relative-vault'
  A.equal(T.mediaSaveDir(), null)
  VAULT.root = 'C:\\Users\\A\\Vault'
  A.equal(T.mediaSaveDir(), 'C:\\Users\\A\\Vault/' + T.folderRoot() + '/assets')
  VAULT.root = '/Users/x/My Vault'
}

// ── 就绪检查 host:manifest onboarding.requires 的闸。只读 window.tangu,拿不准一律 unknown(宿主不拿 unknown 催用户) ──
{
  const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url), 'utf8'))
  const ob = manifest.onboarding
  const checkIds = (ob.requires || []).filter((r) => r.kind === 'check').map((r) => r.id)
  A.deepEqual(checkIds, ['host'], 'manifest 应声明 onboarding.requires:[{kind:"check",id:"host"}]')
  for (const id of checkIds) A.ok(readiness.some((r) => r.id === id), `requires 里的 check "${id}" 必须在 setup 里 registerReadiness,否则宿主那一行恒 unknown`)
  // 宿主 sanitizeOnboarding 把 intro / 步骤描述截到 500 字:超了静默截断半句
  for (const s of [ob.intro, ob.en.intro, ...ob.steps.map((x) => x.description), ...ob.en.steps.map((x) => x.description)]) {
    A.ok(String(s).length <= 500, `onboarding 文案超过宿主 500 字上限会被截断:${String(s).slice(0, 40)}…`)
  }
  A.ok(/增强自动模式/.test(ob.intro) && /Enhanced auto mode/.test(ob.en.intro), 'intro 中英都要讲到增强自动模式')
  const r = readiness.find((x) => x.id === 'host')
  A.equal(typeof r.label, 'function', 'label 传函数,切语言即时跟上')
  const originalFetch = globalThis.fetch
  let requests = 0
  globalThis.fetch = async () => { requests++; throw new Error('readiness must not hit the network') }
  const unmetDetail = (v) => (v && typeof v === 'object' && v.state === 'unmet' ? v.detail : null)
  try {
    for (const locale of ['zh', 'en']) {
      ctx.getLocale = () => locale
      A.equal(r.label(), locale === 'en' ? 'Host execution (video fetching and transcription)' : '本机执行能力(视频抓取与转录)')
      delete globalThis.window
      A.equal(await r.check(), 'unknown', '没有 window.tangu → unknown')
      globalThis.window = { tangu: { executionCapabilities: { host: true } } }
      A.equal(await r.check(), 'ok')
      window.tangu.executionCapabilities.host = false
      A.equal(unmetDetail(await r.check()), T.t('readyHostUnmet'), '明确 host:false → unmet + 当前语言的 detail')
      A.ok(locale === 'en' ? !/[一-鿿]/.test(T.t('readyHostUnmet')) : /本机执行/.test(T.t('readyHostUnmet')))
      window.tangu.executionCapabilities = {}
      A.equal(await r.check(), 'unknown', 'executionCapabilities 里没有布尔 host → unknown')
      // ⚠ 设备页 / 云端 Web / 手机:本机执行在这些形态下本来就不存在,用户也修不了 —— 必须 unknown。
      //   回 unmet 会挂一个永远清不掉的「待引导」徽标(宿主 pluginOnboardingStore 文件头点名的就是这种情形)。
      window.tangu = { unitPage: true }
      A.equal(await r.check(), 'unknown', '设备页:本端没有这项能力 → unknown,不是 unmet')
      window.tangu = { cloudWeb: true }
      A.equal(await r.check(), 'unknown', '云端 Web / 手机:同上')
      // ⚠ 真实 shim 是**两者都给**的:unitPage/cloudWeb + executionCapabilities:{host:false}。
      //   只测不带 capabilities 的那半 → 形态判断挪到能力判断之后也照样绿(2026-09-21 Codex 评审实证)。
      window.tangu = { unitPage: true, executionCapabilities: { host: false } }
      A.equal(await r.check(), 'unknown', '设备页 + 明确 host:false:仍是「本端没有」,不许催')
      window.tangu = { cloudWeb: true, executionCapabilities: { host: false } }
      A.equal(await r.check(), 'unknown', '云端 Web / 手机 + 明确 host:false:同上')
      // 桌面宿主(Electron 不注 executionCapabilities):托管引擎 = 本机;external / 读不到配置 = 拿不准
      window.tangu = { getConfig: async () => ({ mode: 'managed', backendUrl: 'http://127.0.0.1:1' }) }
      A.equal(await r.check(), 'ok')
      window.tangu = { getConfig: async () => ({ mode: 'external', backendUrl: 'https://remote.example' }) }
      A.equal(await r.check(), 'unknown', 'external 引擎可能在别的机器上,不许判 ok 也不许催')
      window.tangu = { getConfig: async () => { throw new Error('ipc down') } }
      A.equal(await r.check(), 'unknown')
      window.tangu = {}
      A.equal(await r.check(), 'unknown')
    }
    A.equal(requests, 0, '就绪检查只读宿主能力,不发网络请求')
  } finally {
    globalThis.fetch = originalFetch
    delete globalThis.window
    delete ctx.getLocale
  }
}

// Upgrade: requirements survive bookmarks; reorganization cannot overwrite a same-title note.
{
  const saved=await T.saveLink('https://example.com/study','Make Chinese-English study cards')
  A.equal((await T.loadEntry(saved.id)).requirements,'Make Chinese-English study cards')
  const one=await T.saveEntry({summaryMarkdown:'# Same title\n\nFirst',sourceUrl:'https://example.com/one',meta:{}})
  V.set(one.notePath,'User edited note')
  const two=await T.saveEntry({summaryMarkdown:'# Same title\n\nSecond',sourceUrl:'https://example.com/two',meta:{}})
  A.notEqual(one.notePath,two.notePath)
  A.equal(V.get(one.notePath),'User edited note')
  // 11-08 阅读页起:播放器在青鸟阅读页里,新笔记正文不再叠一个;媒体文件写进属性 media,来源链接只在属性里。
  const parts=(p)=>{const text=V.get(p),fm=(/^---\n[\s\S]*?\n---\n/.exec(text)||[''])[0];return {fm,body:text.slice(fm.length)}}
  const count=(text,name)=>text.split(`${name}]]`).length-1
  const silent=await T.saveEntry({summaryMarkdown:'# Silent clip\n\n![[bluebird-x.mp4]]\n\n## 正文\n\nPost',sourceUrl:'https://example.com/silent',meta:{}})
  A.equal(count(parts(silent.notePath).body,'bluebird-x.mp4'),1,'the summary keeps its own embed, nothing is added on top')
  A.match(parts(silent.notePath).fm,/\nmedia: "\[\[[^\]]*\/assets\/bluebird-x\.mp4\]\]"\n/)
  const voiced=await T.saveEntry({summaryMarkdown:'# Voiced clip\n\n## 要点\n\nText\n\n## 原始音频\n\n![[bluebird-y.m4a]]',sourceUrl:'https://example.com/voiced',meta:{}})
  A.equal(count(parts(voiced.notePath).body,'bluebird-y.m4a'),1,'no player line above the note body')
  A.ok(!parts(voiced.notePath).body.includes('https://example.com/voiced'),'the source link lives in the properties, not as a line in the body')
}
// 纯 BGM 视频:SenseVoice 回一个句号,不算有语音,改按帖子正文整理且不带转写。
A.equal(T.hasSpeech({text:'.'}),false)
A.equal(T.hasSpeech({text:' 。 '}),false)
A.equal(T.hasSpeech({text:'你好'}),true)
A.match(T.transcriptPrompt({text:'.',segments:[]},'Post body'),/No speech was recognized[\s\S]*Post body/)
A.doesNotMatch(T.transcriptPrompt({text:'.',segments:[]},'Post body'),/Organize this speech transcription/)
A.match(T.transcriptPrompt({text:'hello',segments:[]},'Post body'),/Organize this speech transcription[\s\S]*hello[\s\S]*Post body/)
// A vault change during the index read must reject before writing any note or index.
{
 const read=ctx.app.readFile,rootBefore=VAULT.root,before=writes.length
 ctx.app.readFile=async path=>{const value=await read(path);if(path.endsWith('/.bluebird-index.json'))VAULT.root='/different-vault';return value}
 try{await A.rejects(T.saveEntry({summaryMarkdown:'# Scope change',meta:{},sourceUrl:'https://example.com'}),/智库|vault/i);A.equal(writes.length,before)}finally{ctx.app.readFile=read;VAULT.root=rootBefore}
}

// Upgrade: real event replay, duplicate event ids, safe export and durable tool details.
{
  const fetchBefore=globalThis.fetch,windowBefore=globalThis.window
  const cfg={backendUrl:'http://fixture',token:'credential',modelId:'fixture',hostExecution:true}
  const task={id:'log-fixture',url:'https://example.com/video',requirements:'Bilingual study material',runs:[],logs:[]}
  const events=[{seq:1,type:'tool_call',payload:{name:'run_bash',arguments:{authorization:'SECRET'}}},{seq:2,type:'tool_result',payload:{content:'HTTP 567: retrieval failed'}},{seq:3,type:'token',payload:{delta:'# Result'}},{seq:4,type:'done',payload:{content:'# Result'}}]
  globalThis.fetch=async(url)=>url.endsWith('/agent/runs')?{ok:true,json:async()=>({runId:'run-fixture'})}:{ok:true,body:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(events.map(e=>'data: '+JSON.stringify(e)+'\r\n').join('')));c.close()}})}
  try{
    A.equal(await T.runAgent(cfg,'session-fixture','Organize',null,null,null,task),'# Result')
    A.equal(task.runs[0].id,'run-fixture')
    A.ok(T.logText(task,true).includes('HTTP 567'))
    A.ok(!T.logText(task,true).includes('SECRET'))
    const before=task.logs.length
    await T.streamRun(cfg,'run-fixture',null,null,null,task)
    A.equal(task.logs.length,before,'replay must not duplicate saved engine events')
    A.ok(!T.logExport(task,false).events.some(e=>e.type==='tool_call'))
    A.ok(T.logExport(task,true).events.some(e=>e.type==='tool_result'))
    let snapshot
    ctx.saveData=async data=>{snapshot=structuredClone(data)}
    T.queue.items.push(task);await T.persistRuntime(true)
    A.ok(snapshot.tasks.find(it=>it.id===task.id).logs.length)
    A.ok(!JSON.stringify(snapshot).includes('credential'))
    T.qClearDone();A.ok(T.logText(task,true).includes('HTTP 567'),'queue cleanup keeps logs')
    delete ctx.saveData
  }finally{globalThis.fetch=fetchBefore;globalThis.window=windowBefore}
}

// 2.5.1: saved state stays small — stream deltas merge, replays skip, only stage / status changes save, legacy logs shrink, bytes stay under budget.
{
  const itemsBefore=T.queue.items.splice(0),saveBefore=ctx.saveData,budgetBefore=T.getSaveBudget(),fetchBefore=globalThis.fetch,windowBefore=globalThis.window
  const saves=[];ctx.saveData=async data=>{saves.push({at:Date.now(),data:structuredClone(data)})}
  const sleep=ms=>new Promise(r=>setTimeout(r,ms))
  try{
    // Merge: 1000 reasoning deltas become one entry capped at LOG_STREAM_KEEP; the rest is only counted.
    const task={id:'00000000-0000-4000-8000-0000000000a1',url:'https://example.com/a',status:'transcribing',logs:[],runs:[]}
    T.queue.items.push(task)
    for(let seq=1;seq<=1000;seq++)T.logEvent(task,'reasoning',{delta:'abcdefghij'},'run-a',seq)
    A.equal(task.logs.length,1)
    A.equal(task.logs[0].payload.delta.length,T.LOG_STREAM_KEEP)
    A.equal(task.logs[0].payload.omittedChars,10000-T.LOG_STREAM_KEEP)
    A.equal(task.logs[0].n,1000);A.equal(task.logs[0].seqTo,1000)
    // Replay from 0 of an uncapped stream leaves the entry exactly as it was.
    for(let seq=1001;seq<=1010;seq++)T.logEvent(task,'token',{delta:'t'+seq},'run-a',seq)
    const tokenEntry=JSON.stringify(task.logs.at(-1))
    for(let seq=1;seq<=1010;seq++)T.logEvent(task,'token',{delta:'zz'},'run-a',seq)
    A.equal(JSON.stringify(task.logs.at(-1)),tokenEntry,'replayed events must not be appended again')
    // Tool argument streams of different calls stay apart.
    T.logEvent(task,'tool_stream',{id:'c1',name:'run_plugin_script',delta:'{"a":'},'run-a',1011)
    T.logEvent(task,'tool_stream',{id:'c1',name:'run_plugin_script',delta:'1}'},'run-a',1012)
    T.logEvent(task,'tool_stream',{id:'c2',name:'run_plugin_script',delta:'{}'},'run-a',1013)
    A.deepEqual(task.logs.slice(-2).map(e=>[e.payload.id,e.payload.delta]),[['c1','{"a":1}'],['c2','{}']])
    // Secrets split across deltas: neither part survives, in plain text or in quoted tool arguments.
    T.logEvent(task,'token',{delta:'Authorization: Bearer q7Zk'},'run-b',1)
    T.logEvent(task,'token',{delta:'Xw93pp'},'run-b',2)
    T.logEvent(task,'reasoning',{delta:'use Bearer m4Rt'},'run-b',3)
    T.logEvent(task,'reasoning',{delta:'Vy81qq now'},'run-b',4)
    T.logEvent(task,'tool_stream',{id:'c3',name:'fetch',delta:'{"api_key":"sk-Hd'},'run-b',5)
    T.logEvent(task,'tool_stream',{id:'c3',name:'fetch',delta:'Lq20zz","url":"https://x"}'},'run-b',6)
    const logged=JSON.stringify(task.logs)
    for(const part of ['q7Zk','Xw93pp','m4Rt','Vy81qq','sk-Hd','Lq20zz'])A.ok(!logged.includes(part),'secret fragment kept: '+part)
    A.ok(logged.includes('https://x'),'the rest of the arguments stays')
    // Long fields keep head and tail.
    T.logEvent(task,'tool_result',{content:'x'.repeat(20000)+'END'},'run-a',1014)
    const clipped=task.logs.at(-1).payload.content
    A.ok(clipped.length<=4000&&clipped.endsWith('END')&&clipped.includes('chars omitted'))
    A.ok(T.logExport(task,true).completeness.truncated)
    // A merged entry at the cap survives a save / load round trip unchanged.
    const atCap=T.compactTaskLogs(JSON.parse(JSON.stringify(task)))
    A.equal(atCap.logs[0].payload.delta.length,T.LOG_STREAM_KEEP)
    A.equal(JSON.stringify(atCap.logs),JSON.stringify(task.logs))

    // Legacy logs (one entry per delta, as 2.5.0 stored them) shrink when read back; replays stay deduplicated.
    const legacy={id:'00000000-0000-4000-8000-0000000000a2',url:'https://example.com/b',status:'completed',endedAt:1,runs:[{id:'run-b'}],
      logs:[...Array.from({length:5000},(_,i)=>({receivedAt:'2026-12-07T16:44:24.422Z',type:'reasoning',payload:{delta:'思考'.repeat(5)},runId:'run-b',seq:i+1})),
        {receivedAt:'2026-12-07T16:45:00.000Z',type:'tool_result',payload:{content:'字'.repeat(30000)},runId:'run-b',seq:5001}]}
    const before=JSON.stringify(legacy.logs).length,shrunk=T.compactTaskLogs(legacy)
    A.ok(shrunk.logs.length===2&&JSON.stringify(shrunk.logs).length<before/20,'legacy logs compacted')
    A.equal(shrunk.logSeq['run-b'],5001)
    T.logEvent(shrunk,'reasoning',{delta:'again'},'run-b',10);A.equal(shrunk.logs.length,2,'old seq still skipped after compaction')

    // Byte budget: logs of finished tasks go first (removed ones, then oldest), a running task's last; metadata stays; CJK counts as 3 bytes.
    T.queue.items.splice(0)
    const big=(i,status,endedAt,hidden=false,extra={})=>({id:'00000000-0000-4000-8000-00000000b0'+String(i).padStart(2,'0'),url:'https://example.com/'+i,status,endedAt,hidden,title:'任务'+i,
      logs:Array.from({length:30},(_,k)=>({type:'status',payload:{text:'日'.repeat(3000)},runId:'r'+i,seq:k+1})),logSeq:{['r'+i]:30},runs:[],...extra})
    for(let i=0;i<8;i++)T.queue.items.push(big(i,i===7?'transcribing':'completed',1000+i,i===2))
    const state=T.savedState()
    A.ok(T.savedBytes(state)<=T.SAVE_BUDGET,'saved state fits the budget in bytes')
    A.equal(state.tasks.length,8,'metadata of every task kept')
    A.ok(state.tasks.find(t=>t.status==='transcribing').logs.length,'running task keeps its logs')
    const removed=state.tasks.find(t=>t.hidden)
    A.ok(removed.logsDropped&&!removed.logSeq,'removed task loses logs first, and its replay cursor with them')
    A.ok(state.tasks.find(t=>t.endedAt===1000).logsDropped,'oldest finished task loses logs')
    A.ok(T.queue.items.every(t=>t.logs.length===30),'in-memory logs untouched')
    // Without logs still too big: removed tasks whose note is saved go before the running task's log; a task without a saved note never goes.
    T.queue.items.splice(0)
    // (2.5.2: a saved note's summary is no longer saved with the task at all, so the bulk here is a field that always stays.)
    T.queue.items.push({...big(0,'completed',2000,true,{notePath:'Plugins/bluebird/a.md'}),logs:[],summary:'摘'.repeat(90000),requirements:'要'.repeat(90000)})
    T.queue.items.push({...big(1,'completed',1999,true,{notePath:null,saveError:'write failed'}),logs:[],summary:'摘'.repeat(90000)}) // older: picked first if eligibility were ignored
    T.queue.items.push({...big(2,'completed',2002,false),logs:[],summary:'摘'.repeat(30000)})
    T.queue.items.push(big(3,'transcribing',0,false))
    const lean=T.savedState()
    A.ok(T.savedBytes(lean)<=T.SAVE_BUDGET)
    A.deepEqual(lean.tasks.map(t=>t.title),['任务1','任务2','任务3'],'only the removed task with a saved note is left out')
    A.ok(lean.tasks.find(t=>t.title==='任务3').logs.length,'the running task keeps its log while something else can go')
    A.equal(lean.tasks.find(t=>t.title==='任务1').summary,'摘'.repeat(90000),'a removed task without a saved note keeps its summary')

    // Refusals: the old page's bare 413 and the newer coded error both halve the budget once and retry smaller.
    A.equal(T.sizeRefusal(new Error('Plugin data HTTP 413')),Math.floor(T.SAVE_BUDGET/2))
    A.equal(T.sizeRefusal(Object.assign(new Error('Plugin data is 1.2 MB, over the 1 MB limit'),{code:'plugin-data-too-large',limitBytes:400*1024})),Math.floor(400*1024*0.8))
    A.equal(T.sizeRefusal(new Error('Plugin data HTTP 503')),0)
    T.queue.items.splice(0);for(let i=0;i<8;i++)T.queue.items.push(big(i,'completed',3000+i))
    const sizes=[];ctx.saveData=async data=>{const n=T.savedBytes(data);sizes.push(n);if(n>300*1024)throw new Error('Plugin data HTTP 413')}
    await T.persistRuntime(true)
    A.equal(sizes.length,2);A.ok(sizes[1]<=T.SAVE_BUDGET/2&&sizes[1]<sizes[0]);A.equal(T.getSaveBudget(),T.SAVE_BUDGET/2)
    A.ok(T.queue.items.every(t=>!t.logSaveError),'a retried save that fits reports no error')
    // A task too large by itself (a 1.2 MB import) where there is nowhere to store it apart (no vault on the task): refused once, then the same size is never sent again.
    T.setSaveBudget(T.SAVE_BUDGET);sizes.length=0
    T.queue.items.splice(0,T.queue.items.length,{id:'00000000-0000-4000-8000-0000000000c1',url:'https://example.com/i',status:'pending',importText:'字'.repeat(400000),logs:[],runs:[]})
    ctx.saveData=async data=>{sizes.push(T.savedBytes(data));throw new Error('Plugin data HTTP 413')}
    await T.persistRuntime(true);await T.persistRuntime(true)
    A.equal(sizes.length,1,'an equally large copy is not uploaded again');A.ok(T.queue.items[0].logSaveError)
    T.setSaveBudget(T.SAVE_BUDGET)

    // Through a real run: streamed tokens with a pause between them save nothing during the pause.
    T.queue.items.splice(0);saves.length=0;ctx.saveData=async data=>{saves.push({at:Date.now()})}
    const marks={}
    globalThis.window={tangu:{getConfig:async()=>({backendUrl:'http://fixture',token:'fixture',modelId:'fixture'})}}
    globalThis.fetch=async(url)=>{
      if(String(url).endsWith('/agent/runs'))return new Response(JSON.stringify({runId:'run-pause'}))
      const enc=new TextEncoder()
      return new Response(new ReadableStream({async start(c){
        const send=e=>c.enqueue(enc.encode('data: '+JSON.stringify(e)+'\n\n'))
        send({seq:1,type:'token',payload:{delta:'x'}});await sleep(1500)
        for(let s=2;s<=40;s++)send({seq:s,type:'token',payload:{delta:'y'}})
        marks.from=Date.now();await sleep(1500);marks.to=Date.now()
        send({seq:41,type:'done',payload:{content:'# Result'}});c.close()
      }}))
    }
    const run={id:'00000000-0000-4000-8000-0000000000d1',status:'pending',sessionId:'pause-session',runs:[],logs:[],url:'https://example.com/pause',plat:T.parsePlatform('https://example.com/pause'),vault:VAULT.root,workFolder:T.folderRoot(),progress:0,importText:'Some imported text'}
    T.queue.items.push(run);await T.qRun(run);await sleep(1100)
    A.ok(marks.from&&marks.to,'the stream ran')
    A.equal(saves.filter(s=>s.at>marks.from+50&&s.at<marks.to).length,0,'no save while only tokens arrive')
    A.ok(saves.length>0,'the run still saved on stage changes')
  }finally{T.queue.items.splice(0,T.queue.items.length,...itemsBefore);ctx.saveData=saveBefore;T.setSaveBudget(budgetBefore);globalThis.fetch=fetchBefore;globalThis.window=windowBefore}
}

// 2.5.2: a task's own body (a >1 MB imported subtitle, an unsaved result) is stored apart; the plugin data keeps a pointer.
// Hosts with ctx.storage put it there; others (the web page) put it in the task's vault under <work folder>/.bluebird/tasks/.
{
  const itemsBefore=T.queue.items.splice(0),saveBefore=ctx.saveData,budgetBefore=T.getSaveBudget(),scopedBefore=ctx.app.writeFileScoped
  const LIMIT=1024*1024,sizes=[];let saved=null
  const tooLarge=(n)=>Object.assign(new Error('Plugin data is too large'),{code:'plugin-data-too-large',limitBytes:LIMIT,bytes:n})
  const save1=async data=>{const n=T.savedBytes(data);sizes.push(n);if(n>LIMIT)throw tooLarge(n);saved=structuredClone(data)}
  ctx.saveData=save1
  // A second plugin instance on the same vault, as after a page reload: loadData returns what the first one saved.
  const boots=[],trashPaths=(st)=>(st?.bodyTrash||[]).flatMap(e=>e.parts.map(i=>e.stem+'.'+i+'.part'))
  const boot=(data,extra={})=>{
    const before=globalThis.__BLUEBIRD_TEST__;globalThis.__BLUEBIRD_TEST__={}
    const c={registerView(){},registerCommand(){},registerListSource(){},registerReadiness(){},registerSetting(){},registerStatusItem:()=>({update(){},dispose(){}}),
      subscribeLocale:()=>()=>{},notify(){},activity:{log(){}},openView(){},loadData:async()=>structuredClone(data),saveData:async()=>{},
      app:{notify(){},openFile(){},loadPage(){},vaultRoot:()=>VAULT.root,readFile:(p)=>ctx.app.readFile(p),writeFile:(p,t)=>ctx.app.writeFile(p,t),writeFileScoped:(...a)=>ctx.app.writeFileScoped(...a)},...extra}
    boots.push(new Function('ctx',src)(c))
    const T2=globalThis.__BLUEBIRD_TEST__;globalThis.__BLUEBIRD_TEST__=before
    return {T2,c}
  }
  try{
    const ID='00000000-0000-4000-8000-0000000000e1'
    const big='1\n00:00:01,000 --> 00:00:02,000\n很长的字幕 subtitle line\n\n'.repeat(40000) // ~2.2M chars, ~3 MB as UTF-8
    const task={id:ID,url:'local://import',tpl:'summary',detail:'standard',status:'error',errKey:'errAnalyze',vault:VAULT.root,workFolder:T.folderRoot(),
      importText:big,importTitle:'long.srt',plat:T.parsePlatform('local://import'),logs:[],runs:[],endedAt:1,summary:'',data:null}
    T.queue.items.push(task)
    await T.persistRuntime(true)
    A.ok(saved&&sizes.every(n=>n<=T.SAVE_BUDGET),'a task with a >1 MB source saves within the budget: '+sizes.join(','))
    const st=saved.tasks.find(t=>t.id===ID),ref=st.spill.source
    A.equal(st.importText,undefined,'the source is not in the plugin data');A.equal(ref.store,'vault');A.equal(ref.vault,VAULT.root)
    A.equal(ref.chars,JSON.stringify({importText:big}).length);A.ok(ref.paths.length>=7,'split into parts: '+ref.paths.length)
    for(const p of ref.paths){A.ok(p.startsWith(T.folderRoot()+'/.bluebird/tasks/'+ID+'-source-'),p);A.ok(V.get(p).length<=T.PART_CHARS)}
    A.equal(ref.paths.map(p=>V.get(p)).join(''),JSON.stringify({importText:big}))
    const writesOnce=writes.length;await T.persistRuntime(true)
    A.equal(writes.length,writesOnce,'an unchanged source is not written again');A.ok(saved.tasks.find(t=>t.id===ID).spill.source)
    A.equal(T.queue.items[0].importText,big,'in memory the task keeps its source')

    // After a reload the pointer is restored; the source is read back only when needed.
    const {T2}=boot(saved);await T2.runtimeReady
    const back=T2.queue.items.find(t=>t.id===ID)
    A.equal(back.importText,undefined);A.ok(T2.bodyPending.get(back).has('source'));A.ok(T2.hasImportText(back),'still known as an import')
    A.ok(await T2.ensureBody(back));A.equal(back.importText,big,'read back exactly');A.ok(!T2.bodyPending.get(back).size)

    // An unreadable part: the pointer stays, the task says why, nothing is treated as empty, nothing is cleaned up.
    const keep=V.get(ref.paths[3]);V.delete(ref.paths[3])
    const {T2:T3,c:c3}=boot(saved);await T3.runtimeReady
    let saved3=null;c3.saveData=async data=>{saved3=structuredClone(data)}
    const lost=T3.queue.items.find(t=>t.id===ID)
    A.equal(await T3.ensureBody(lost),false);A.match(String(T3.bodyError(lost).message),/file is missing|文件不在了/)
    await T3.persistRuntime(true)
    A.deepEqual(saved3.tasks.find(t=>t.id===ID).spill.source,ref,'an unreadable pointer is saved again unchanged')
    A.ok(ref.paths.filter((_,i)=>i!==3).every(p=>V.get(p)),'its other parts are not cleaned up')
    // A new run cannot start without its source: the task fails with a reason, before anything is sent.
    const fetchBefore=globalThis.fetch;let fetched=0;globalThis.fetch=async()=>{fetched++;throw new Error('no network in this check')}
    const again=T3.retryTask(lost)
    A.ok(lost.bodyMovedTo===again.id&&again.spill.source===lost.spill.source&&T3.bodyPending.get(again).has('source'),'retry hands the pointer to the new task')
    while(again.status==='pending'||again.status==='parsing')await new Promise(r=>setTimeout(r,5))
    A.equal(again.status,'error');A.equal(again.errKey,'bodyUnreadable');A.equal(fetched,0);globalThis.fetch=fetchBefore
    await T3.persistRuntime(true)
    const s3=saved3.tasks.find(t=>t.id===ID),n3=saved3.tasks.find(t=>t.id===again.id)
    A.ok(!s3.spill?.source&&s3.importText===undefined,'the retried task no longer carries the source');A.deepEqual(n3.spill.source,ref,'the new task does')
    // A retry hands over only the source: the old task's own result stays.
    const keepResult={id:'00000000-0000-4000-8000-0000000000e6',url:'local://import',status:'error',vault:VAULT.root,workFolder:T.folderRoot(),importText:'源'.repeat(10),summary:'可用的结果',logs:[],runs:[]}
    T3.queue.items.push(keepResult);T3.retryTask(keepResult);T3.queue.items.at(-1).status='error';await T3.persistRuntime(true)
    A.equal(saved3.tasks.find(t=>t.id===keepResult.id).summary,'可用的结果')
    // Cancelled while its source is being read: nothing is sent to the engine.
    let release,reading=false;const slow=new Promise(r=>{release=r});const readBefore=ctx.app.readFile
    ctx.app.readFile=async p=>{if(p.endsWith('.part')){reading=true;await slow}return readBefore(p)}
    globalThis.fetch=async()=>{fetched++;throw new Error('no network in this check')}
    const fresh=T3.retryTask(again)
    while(!reading)await new Promise(r=>setTimeout(r,5))
    A.equal(fresh.status,'pending');await T3.qCancel(fresh.id);release();await new Promise(r=>setTimeout(r,50))
    A.equal(fresh.errKey,'canceled');A.equal(fetched,0,'a task cancelled while reading its source is not sent')
    ctx.app.readFile=readBefore;globalThis.fetch=fetchBefore
    // Once the part is back, the same pointer reads fine.
    V.set(ref.paths[3],keep);A.ok(await T3.ensureBody(again));A.equal(again.importText,big)

    // Old format (2.5.1 kept a big import inline): loads as before and is moved out on the next save.
    const old=structuredClone(saved);const ot=old.tasks.find(t=>t.id===ID);delete ot.spill;ot.importText='旧'.repeat(200000)
    const {T2:T4,c:c4}=boot(old);await T4.runtimeReady
    let saved4=null;c4.saveData=async data=>{saved4=structuredClone(data)}
    A.equal(T4.queue.items.find(t=>t.id===ID).importText,'旧'.repeat(200000),'an inline import loads as before')
    await T4.persistRuntime(true);A.ok(saved4.tasks.find(t=>t.id===ID).spill.source&&T4.savedBytes(saved4)<T4.SPILL_MIN*2)

    // Saved as a note: the body leaves the plugin data, and its parts are emptied once that copy has been saved.
    Object.assign(task,{status:'completed',notePath:T.folderRoot()+'/long.md',entryId:'e-long',saveError:''})
    await T.persistRuntime(true)
    const done=saved.tasks.find(t=>t.id===ID)
    A.ok(!done.spill&&done.importText===undefined,'a task saved as a note keeps no body');A.ok(T.bodyLean(task,'source')&&T.bodyLean(task,'result')&&!T.getBodyKnown().size)
    A.deepEqual(trashPaths(saved).sort(),[...ref.paths].sort(),'its parts are recorded for cleanup in the same save that drops the pointer')
    A.equal(saved.bodyTrash.length,1,'one entry per body');A.equal(saved.bodyTrash[0].at,null,'its clock starts once that save has landed')
    A.ok(ref.paths.every(p=>V.get(p)&&V.get(p).length),'and kept through the grace period (another open page may still hold the pointer)')
    const realNow=Date.now
    try{
      Date.now=()=>realNow()+T.BODY_GRACE_MS+1000;await T.persistRuntime(true)
      A.ok(ref.paths.every(p=>V.get(p)===''),'emptied once the grace period has passed');await T.persistRuntime(true);A.deepEqual(saved.bodyTrash,[],'and taken off the list')
    }finally{Date.now=realNow}

    // A running task's streamed summary is clipped in the saved copy, never stored apart.
    T.queue.items.splice(0)
    const live={id:'00000000-0000-4000-8000-0000000000e2',url:'https://example.com/v',status:'transcribing',vault:VAULT.root,workFolder:T.folderRoot(),summary:'长'.repeat(50000),logs:[],runs:[]}
    T.queue.items.push(live);await T.persistRuntime(true)
    A.equal(saved.tasks[0].summary.length,50000,'a running task\'s text is saved as it is, as in 2.5.1');A.ok(!saved.tasks[0].spill)
    // When it stops without a saved note, the result is stored apart once.
    Object.assign(live,{status:'completed',saveError:'write failed',data:{meta:{title:'v'},segments:Array.from({length:3000},(_,i)=>({start:i,end:i+1,text:'句子'+i}))}})
    await T.persistRuntime(true)
    A.ok(saved.tasks[0].spill.result&&saved.tasks[0].summary===undefined&&saved.tasks[0].data===undefined,'an unsaved result is stored apart')
    // Many medium results (each under SPILL_MIN) plus a long running summary: the largest are stored apart until the whole fits.
    T.queue.items.splice(0);sizes.length=0
    for(let i=0;i<15;i++)T.queue.items.push({id:'00000000-0000-4000-8000-0000000001'+String(i).padStart(2,'0'),url:'https://example.com/m'+i,status:'completed',saveError:'write failed',vault:VAULT.root,workFolder:T.folderRoot(),summary:'中'.repeat(20000+i*10),logs:[],runs:[]})
    T.queue.items.push({id:'00000000-0000-4000-8000-000000000199',url:'https://example.com/run',status:'transcribing',vault:VAULT.root,workFolder:T.folderRoot(),summary:'长'.repeat(40000),logs:[],runs:[]})
    await T.persistRuntime(true)
    A.ok(sizes.length&&sizes.every(n=>n<=T.SAVE_BUDGET),'fits: '+sizes.join(','));A.equal(saved.tasks.length,16,'every task kept')
    const apart=saved.tasks.filter(t=>t.spill?.result)
    A.ok(apart.length>0&&apart.length<15,'only as many as needed: '+apart.length);A.equal(saved.tasks.at(-1).summary.length,40000,'the running summary stays whole')
    A.ok(apart.every(t=>Number(t.id.slice(-2))>=15-apart.length),'largest first')

    // Nowhere to put it (writes fail): the body stays in the data, the same body is not tried again, and the 2.5.1 refusal still applies.
    T.queue.items.splice(0);sizes.length=0;let tries=0
    ctx.app.writeFileScoped=async(p,...a)=>{if(p.endsWith('.part')){tries++;throw new Error('HTTP 507')}return scopedBefore(p,...a)}
    const stuck={id:'00000000-0000-4000-8000-0000000000e3',url:'local://import',status:'error',vault:VAULT.root,workFolder:T.folderRoot(),importText:'卡'.repeat(400000),logs:[],runs:[]}
    T.queue.items.push(stuck);await T.persistRuntime(true);await T.persistRuntime(true)
    A.equal(tries,1,'a failed body write is not repeated at once for the same body');A.equal(sizes.length,1,'the oversized copy is sent once');A.ok(stuck.logSaveError)
    const nowB=Date.now
    try{Date.now=()=>nowB()+61_000;await T.persistRuntime(true);A.equal(tries,2,'tried again after a minute')
      await T.persistRuntime(true);A.equal(tries,2);Date.now=()=>nowB()+61_000+121_000;await T.persistRuntime(true);A.equal(tries,3,'then after two more')}finally{Date.now=nowB}
    ctx.app.writeFileScoped=scopedBefore;T.setSaveBudget(T.SAVE_BUDGET)

    // A tampered pointer reaches nothing outside .bluebird/tasks/.
    V.set('Notes/keep.md','mine')
    const bad=structuredClone(saved);bad.tasks=[{id:'00000000-0000-4000-8000-0000000000e4',url:'local://import',status:'error',vault:VAULT.root,
      spill:{source:{store:'vault',vault:VAULT.root,paths:['Notes/keep.md'],chars:4,hash:'0000000000000000'}},logs:[],runs:[]}]
    const {T2:T5,c:c5}=boot(bad);await T5.runtimeReady;c5.saveData=async()=>{}
    const evil=T5.queue.items.find(t=>t.id==='00000000-0000-4000-8000-0000000000e4')
    A.equal(await T5.ensureBody(evil),false);A.match(String(T5.bodyError(evil).message),/match|对不上/)
    Object.assign(evil,{status:'completed',notePath:'x.md',entryId:'x'});await T5.persistRuntime(true)
    A.equal(V.get('Notes/keep.md'),'mine','a path that is not ours is never emptied')
    A.ok(!T.bodyPathOk({store:'vault'},'Plugins/bluebird/.bluebird/tasks/../../x-source-0000000000000000.0.part'))
    A.ok(T.bodyPathOk({store:'vault'},'Notes/.archive/.bluebird/tasks/x-source-0000000000000000.0.part'),'a work folder inside a dot folder is fine')

    // Hosts with ctx.storage: one file per body in the plugin data folder, removed for real.
    const store=new Map(),removed=[]
    const storage={write:async(p,d)=>{store.set(p,String(d))},readText:async(p)=>store.has(p)?store.get(p):null,remove:async(p)=>{removed.push(p);store.delete(p)}}
    const {T2:T6,c:c6}=boot({version:1,tasks:[],drafts:{},presets:[]},{storage});await T6.runtimeReady
    let saved6=null;c6.saveData=async data=>{saved6=structuredClone(data)}
    const s6={id:'00000000-0000-4000-8000-0000000000e5',url:'local://import',status:'error',vault:VAULT.root,workFolder:'Plugins/bluebird',importText:big,logs:[],runs:[]}
    T6.queue.items.push(s6);await T6.persistRuntime(true)
    const r6=saved6.tasks[0].spill.source
    A.equal(r6.store,'storage');A.equal(r6.paths.length,1);A.ok(r6.paths[0].startsWith('tasks/'+s6.id+'-source-'));A.equal(r6.vault,undefined)
    A.equal(store.get(r6.paths[0]),JSON.stringify({importText:big}))
    s6.hidden=true;T6.retryTask(s6);const moved=T6.queue.items.at(-1);moved.status='error'
    await T6.persistRuntime(true);A.deepEqual(trashPaths(saved6),[],'a body still pointed at by the retry is not up for cleanup')
    moved.status='completed';moved.notePath='Plugins/bluebird/a.md';await T6.persistRuntime(true)
    A.deepEqual(removed,[]);A.deepEqual(trashPaths(saved6),[r6.paths[0]])
    const now6=Date.now
    try{Date.now=()=>now6()+T6.BODY_GRACE_MS+1000;await T6.persistRuntime(true)}finally{Date.now=now6}
    A.deepEqual(removed,[r6.paths[0]],'removed once nothing points at it and the grace period has passed');A.equal(store.size,0)
    // A part written just before a crash (never pointed at) is picked up on the next start and cleaned up the same way.
    store.set('tasks/00000000-0000-4000-8000-0000000000e7-source-0123456789abcdef.0.part','orphan');store.set('tasks/notes.txt','not ours')
    const oldTime=Date.now()-3*3600_000
    storage.list=async()=>[...store.keys()].map(p=>({name:p.split('/').pop(),path:p,kind:'file',size:1,mtime:oldTime}))
    const {T2:T7,c:c7}=boot(saved6,{storage});await T7.runtimeReady;let saved7=null;c7.saveData=async data=>{saved7=structuredClone(data)}
    await new Promise(r=>setTimeout(r,20));await T7.persistRuntime(true)
    const t7=trashPaths(saved7)
    A.ok(t7.includes('tasks/00000000-0000-4000-8000-0000000000e7-source-0123456789abcdef.0.part')&&!t7.includes('tasks/notes.txt'),'our own stray part is adopted, nothing else: '+t7)
    A.equal(saved7.bodyTrash.find(e=>e.stem.includes('0000000000e7')).at,oldTime,'its clock is the file time, so restarting does not reset it')

    // A malformed pointer is reported as unreadable and never stops the other tasks from being saved.
    const odd=structuredClone(saved6);odd.tasks=[{id:'00000000-0000-4000-8000-0000000000e8',url:'local://import',status:'error',spill:{source:{store:'vault',vault:VAULT.root,paths:{},chars:1,hash:'x'}},logs:[],runs:[]},
      {id:'00000000-0000-4000-8000-0000000000e9',url:'https://example.com/ok',status:'error',summary:'别的任务',logs:[],runs:[]}]
    const {T2:T8,c:c8}=boot(odd);await T8.runtimeReady;let saved8=null;c8.saveData=async data=>{saved8=structuredClone(data)}
    A.equal(await T8.ensureBody(T8.queue.items[0]),false);T8.queue.items[1].summary='改过';await T8.persistRuntime(true)
    A.equal(saved8?.tasks.find(t=>t.id.endsWith('e9')).summary,'改过','the other task is still saved')

    // Parts never split a surrogate pair.
    const emoji='😀'.repeat(10);A.equal(T.splitParts(emoji,5).join(''),emoji);A.ok(T.splitParts(emoji,5).every(p=>!/[\ud800-\udbff]$/.test(p)))
  }finally{
    for(const d of boots)d()
    T.queue.items.splice(0,T.queue.items.length,...itemsBefore);ctx.saveData=saveBefore;T.setSaveBudget(budgetBefore);ctx.app.writeFileScoped=scopedBefore
  }
}

// Legacy diagnostics distinguish unreadable indexes from an empty folder.
{
 const p='青鸟收藏夹/.bluebird-index.json',before=V.get(p)
 V.set(p,'{broken')
 A.ok((await T.legacyData()).some(item=>item.folder==='青鸟收藏夹'&&item.error))
 if(before===undefined)V.delete(p);else V.set(p,before)
}

// Protect unreadable indexes and refuse unsafe saves on an older host.
{
  const path=T.folderRoot()+'/.bluebird-index.json',previous=V.get(path),count=writes.length
  V.set(path,'{broken')
  try{await A.rejects(T.saveEntry({summaryMarkdown:'# Keep data',meta:{}}),/索引|index/i);A.equal(writes.length,count)}finally{V.set(path,previous)}
  const scoped=ctx.app.writeFileScoped;delete ctx.app.writeFileScoped
  try{await A.rejects(T.saveLink('https://example.com/older-host'),/升级|Update/);A.equal(writes.length,count)}finally{ctx.app.writeFileScoped=scoped}
}

// Late cancellation responses cannot invalidate a completed result. A pending summary
// start is cancelled by its own id, never by the previous transcript run's id.
{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window
  const cfg={backendUrl:'http://fixture',token:'fixture',modelId:'fixture',hostExecution:true}
  globalThis.window={tangu:{getConfig:async()=>cfg}}
  const task={id:'late-cancel',status:'parsing',runs:[{id:'old-transcript',backendUrl:cfg.backendUrl}],logs:[]}
  T.queue.items.push(task)
  let rejectAbort
  globalThis.fetch=async()=>new Promise((_,reject)=>{rejectAbort=reject})
  const cancellation=T.qCancel(task.id)
  while(!rejectAbort)await new Promise(r=>setTimeout(r,0))
  task.status='completed';rejectAbort(Error('late network failure'));await cancellation
  A.equal(task.status,'completed')
  const pending={id:'pending-summary',status:'transcribing',phase:'summary',runs:[{id:'transcript',backendUrl:cfg.backendUrl}],logs:[]}
  T.queue.items.push(pending)
  let resolveStart;const aborts=[]
  globalThis.fetch=async(url)=>{
    if(url.endsWith('/agent/runs'))return new Promise(resolve=>{resolveStart=resolve})
    if(url.endsWith('/abort')){aborts.push(url);return new Response(JSON.stringify({settled:true,status:'aborted'}))}
    throw Error('Cancelled task must never subscribe or save')
  }
  try{
    const result=T.runAgent(cfg,'session','Summarize',null,null,null,pending)
    while(!resolveStart)await new Promise(r=>setTimeout(r,0))
    await T.qCancel(pending.id);A.equal(aborts.length,0)
    resolveStart(new Response(JSON.stringify({runId:'summary'})))
    await A.rejects(result,/取消|cancel/i)
    A.equal(aborts.length,1);A.ok(aborts[0].includes('/summary/abort'))
  }finally{globalThis.fetch=oldFetch;globalThis.window=oldWindow}
}

// Reconcile a lost second-phase start response and replay its original run. A second
// reconnect must not generate another run or overwrite a user's edited note.
{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window
  const cfg={backendUrl:'http://fixture',token:'fixture',modelId:'fixture',hostExecution:true}
  globalThis.window={tangu:{getConfig:async()=>cfg}}
  const task={id:'recover-summary',status:'interrupted',startPending:true,phase:'summary',backendUrl:cfg.backendUrl,sessionId:'recover-session',runs:[{id:'transcript',backendUrl:cfg.backendUrl}],logs:[],url:'https://example.com/recovery',plat:T.parsePlatform('https://example.com/recovery'),vault:VAULT.root,workFolder:T.folderRoot(),progress:0}
  T.queue.items.push(task);let posts=0
  const body='# Recovered result\n\nSource material.\n\n```json bluebird\n'+JSON.stringify({meta:{title:'Recovered result'},segments:[]})+'\n```'
  globalThis.fetch=async(url,options)=>{
    if(options?.method==='POST'){posts++;throw Error('Must not resubmit')}
    if(url.includes('?session_id='))return new Response(JSON.stringify({runs:[{id:'transcript'},{id:'summary'}]}))
    A.ok(url.includes('/summary/events'))
    return new Response('data: '+JSON.stringify({seq:1,type:'done',payload:{content:body}})+'\n\n')
  }
  try{
    await T.qReconnect(task.id);A.equal(task.status,'completed');A.equal(task.runs.at(-1).id,'summary');A.equal(posts,0)
    A.ok(task.notePath);V.set(task.notePath,'User edited recovered result');const before=writes.length
    await T.qReconnect(task.id);A.equal(V.get(task.notePath),'User edited recovered result');A.equal(writes.length,before)
  }finally{globalThis.fetch=oldFetch;globalThis.window=oldWindow}
}

// Schema migration plans use the host transaction and preserve manual folders.
{
 const oldRoot=VAULT.root,oldFolder=ctx.app.workFolder,oldMigration=ctx.app.migrateWorkFolder,oldCustom=_ls.get('plugin.bluebird.workFolder')
 VAULT.root='/migration-fixture';_ls.delete('plugin.bluebird.workFolder');ctx.app.workFolder=()=> 'Plugins/bluebird'
 V.set('青鸟收藏夹/.bluebird-index.json',JSON.stringify({folders:[],items:[{id:'legacy-entry',notePath:'青鸟收藏夹/note.md'}]}))
 V.set('青鸟收藏夹/.bluebird/legacy-entry.json',JSON.stringify({id:'legacy-entry',notePath:'青鸟收藏夹/note.md',summaryMarkdown:'# Original\n![[clip.m4a]]'}));V.set('青鸟收藏夹/note.md','# User edits\n![[clip.m4a]]')
 let plan,done=false,calls=0,predecessorStatus='complete'
 ctx.app.migrateWorkFolder=async request=>{
  calls++
  if(request.id==='legacy-root-v1')return {status:predecessorStatus}
  if(!request.plan)return {status:done?'complete':'needed'}
  plan=request;for(const edit of request.plan.edits)V.set(request.target+'/'+edit.path,edit.after)
  V.set(request.target+'/note.md',V.get(request.source+'/note.md'));done=true;return {status:'complete'}
 }
 try{
  await T.upgradeStorage();A.equal(plan.source,'青鸟收藏夹');A.equal(plan.plan.index.before,null)
  A.equal(JSON.parse(V.get('Plugins/bluebird/.bluebird/legacy-entry.json')).notePath,'Plugins/bluebird/note.md')
  A.equal(V.get('青鸟收藏夹/note.md'),'# User edits\n![[clip.m4a]]');A.ok(!plan.plan.edits.some(e=>e.path==='note.md'),'the host resolves bare media before copying, without assuming assets/');A.equal(_ls.get('plugin.bluebird.workFolder'),undefined)
  V.delete('Plugins/bluebird/.bluebird/legacy-entry.json');V.set('videos/.bluebird/legacy-entry.json',JSON.stringify({id:'legacy-entry',notePath:'videos/deleted.md'}));A.equal(await T.loadEntry('legacy-entry'),null)
  const n=calls;await T.upgradeStorage();A.equal(calls,n);A.deepEqual(await T.legacyData(),[])
  VAULT.root='cloud://cloud-fixture';await T.upgradeStorage();A.equal(calls,n)
  VAULT.root='/nested-migration-fixture';done=false
  V.delete('Plugins/bluebird/.bluebird-index.json');V.delete('青鸟收藏夹/.bluebird-index.json');V.delete('videos/.bluebird-index.json')
  V.set('Plugins/青鸟收藏夹/.bluebird-index.json',JSON.stringify({folders:[],items:[{id:'nested-entry',notePath:'Plugins/青鸟收藏夹/note.md'}]}))
  V.set('Plugins/青鸟收藏夹/.bluebird/nested-entry.json',JSON.stringify({id:'nested-entry',notePath:'Plugins/青鸟收藏夹/note.md',summaryMarkdown:'# Original\n![[clip.m4a]]'}));V.set('Plugins/青鸟收藏夹/note.md','# User edits\n![[clip.m4a]]')
  await T.upgradeStorage();A.equal(plan.source,'Plugins/青鸟收藏夹');A.equal(JSON.parse(V.get('Plugins/bluebird/.bluebird/nested-entry.json')).notePath,'Plugins/bluebird/note.md')
  V.set('青鸟收藏夹/.bluebird-index.json',JSON.stringify({folders:[],items:[{id:'other'}]}));VAULT.root='/multiple-source-fixture';V.delete('Plugins/bluebird/.bluebird-index.json');done=false
  await A.rejects(T.upgradeStorage());A.equal(plan.source,'Plugins/青鸟收藏夹')
  V.set('.forsion/plugin-migrations/bluebird-legacy-root-v1.json',JSON.stringify({version:1,complete:true,target:'Plugins/青鸟收藏夹',source:'青鸟收藏夹'}))
  VAULT.root='/prior-complete-fixture';done=false;await T.upgradeStorage();A.equal(plan.source,'Plugins/青鸟收藏夹')
  VAULT.root='/prior-interrupted-after-index';done=false;V.delete('Plugins/bluebird/.bluebird-index.json');V.set('.forsion/plugin-migrations/bluebird-legacy-root-v1.json',JSON.stringify({version:1,complete:false,target:'Plugins/青鸟收藏夹',source:'青鸟收藏夹'}));await T.upgradeStorage();A.equal(plan.source,'Plugins/青鸟收藏夹')
  VAULT.root='/prior-interrupted-before-index';done=false;predecessorStatus='needed';V.delete('Plugins/bluebird/.bluebird-index.json');V.set('青鸟收藏夹/.bluebird-index.json',JSON.stringify({folders:[],items:[{id:'legacy-entry',notePath:'青鸟收藏夹/note.md'}]}));await T.upgradeStorage();A.equal(plan.source,'青鸟收藏夹')
  V.set('.forsion/plugin-migrations/bluebird-legacy-root-v1.json',JSON.stringify({version:1,complete:true,target:'Plugins/青鸟收藏夹',source:'青鸟收藏夹'}))
  VAULT.root='/prior-deleted-fixture';done=false;V.delete('Plugins/bluebird/.bluebird-index.json');V.set('Plugins/青鸟收藏夹/.bluebird-index.json',JSON.stringify({folders:[],items:[]}))
  await T.upgradeStorage();A.equal(plan.source,'Plugins/青鸟收藏夹');A.deepEqual(JSON.parse(plan.plan.index.after).items,[])
  VAULT.root='/invalid-prior-marker';done=false;V.delete('Plugins/bluebird/.bluebird-index.json');V.set('.forsion/plugin-migrations/bluebird-legacy-root-v1.json','{}');await A.rejects(T.upgradeStorage());
  VAULT.root='/old-api-fixture';ctx.app.workFolder=()=> 'Plugins/青鸟收藏夹';const beforeOld=calls;await T.upgradeStorage();A.equal(calls,beforeOld);ctx.app.workFolder=()=> 'Plugins/bluebird'


  VAULT.root='/retry-fixture';let retryCalls=0;ctx.app.migrateWorkFolder=async()=>{if(++retryCalls===1)throw Error('temporary copy failure');return {status:'complete'}};await A.rejects(T.upgradeStorage(),/temporary/);await T.upgradeStorage();A.equal(retryCalls,2)
  VAULT.root='/custom-folder-fixture';_ls.set('plugin.bluebird.workFolder','My bookmarks');const beforeCustom=calls;await T.upgradeStorage();A.equal(calls,beforeCustom)
 }finally{VAULT.root=oldRoot;ctx.app.workFolder=oldFolder;ctx.app.migrateWorkFolder=oldMigration;if(oldCustom===undefined)_ls.delete('plugin.bluebird.workFolder');else _ls.set('plugin.bluebird.workFolder',oldCustom)}
}

// 2.5.3: the run log carries the manifest version; a run without a model asks the host, then the engine catalog,
// then the Tangu chat model, and never sends an empty model_id; engine refusals read as a sentence, not raw JSON.
{
  const manifest=JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url),'utf8'))
  A.equal(T.PLUGIN_VERSION,manifest.version,'PLUGIN_VERSION in main.js must match manifest.json')
  A.ok(!/pluginVersion:\s*'/.test(src),'run_started must not hard-code a version')
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window,oldLocale=ctx.getLocale,oldTangu=ctx.tangu,itemsBefore=T.queue.items.splice(0)
  ctx.getLocale=()=>'zh'
  const hostCfg={backendUrl:'http://fixture',token:'fixture'}
  globalThis.window={tangu:{getConfig:async()=>({...hostCfg}),executionCapabilities:{host:true}}}
  // catalog: { status, body } or 'hang'; start: { status, body }
  let catalog,start,calls
  globalThis.fetch=async(url,options={})=>{
    url=String(url);calls.push({url,options})
    if(url.includes('/agent/models')){
      if(catalog==='hang')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason)))
      if(catalog==='throw')throw Error('network down')
      return new Response(catalog.body,{status:catalog.status})
    }
    if(url.endsWith('/agent/runs'))return new Response(start.body,{status:start.status})
    const content='# Result\n\nBody.\n\n```json bluebird\n'+JSON.stringify({meta:{title:'Model fallback'},segments:[]})+'\n```'
    return new Response('data: '+JSON.stringify({seq:1,type:'done',payload:{content}})+'\n\n')
  }
  const posts=()=>calls.filter(c=>c.options.method==='POST'&&c.url.endsWith('/agent/runs'))
  const mk=id=>({id,status:'pending',sessionId:'model-session',runs:[],logs:[],url:'https://example.com/'+id,plat:T.parsePlatform('https://example.com/'+id),vault:VAULT.root,workFolder:T.folderRoot(),progress:0,importText:'Imported source text'})
  const runTask=async(id)=>{const task=mk(id);T.queue.items.push(task);await T.qRun(task);return task}
  try{
    // ① Empty config, the engine catalog has a default: that model is sent, recorded and logged with the real version.
    calls=[];catalog={status:200,body:JSON.stringify({defaultModelId:'catalog-default',models:[]})};start={status:200,body:JSON.stringify({runId:'run-catalog'})}
    let task=await runTask('00000000-0000-4000-8000-0000000000f1')
    A.equal(task.status,'completed',JSON.stringify(task.logs.slice(-3)))
    A.equal(JSON.parse(posts()[0].options.body).model_id,'catalog-default')
    const modelsCall=calls.find(c=>c.url.includes('/agent/models'))
    A.equal(modelsCall.url,'http://fixture/agent/models?app_id=tangu');A.equal(modelsCall.options.headers.Authorization,'Bearer fixture')
    A.equal(task.runs[0].modelId,'catalog-default')
    const started=task.logs.find(l=>l.type==='run_started')
    A.equal(started.payload.pluginVersion,manifest.version);A.equal(started.payload.modelId,'catalog-default')

    // ② The host has a model on a second read (page filled its default late): no catalog request.
    calls=[];let reads=0
    globalThis.window.tangu.getConfig=async()=>(++reads>1?{...hostCfg,modelId:'host-model'}:{...hostCfg})
    A.equal(await T.resolveModelId(await T.getCfg()),'host-model');A.equal(calls.length,0)
    globalThis.window.tangu.getConfig=async()=>({...hostCfg})
    // A configured model is used as is.
    A.equal(await T.resolveModelId({...hostCfg,modelId:'chosen'}),'chosen');A.equal(calls.length,0)
    // A host model for another account (switched between reads) is not borrowed: the catalog decides.
    globalThis.window.tangu.getConfig=async()=>({...hostCfg,token:'other-account',modelId:'other-model'});catalog={status:200,body:JSON.stringify({defaultModelId:'catalog-default'})}
    A.equal(await T.resolveModelId({...hostCfg}),'catalog-default')
    // A host read that never answers does not hold the run (or a cancel) forever.
    calls=[];globalThis.window.tangu.getConfig=()=>new Promise(()=>{})
    const slow=Date.now();A.equal(await T.resolveModelId({...hostCfg}),'catalog-default');A.ok(Date.now()-slow<7000)
    globalThis.window.tangu.getConfig=async()=>({...hostCfg})

    // ③ The catalog answers with no default (so the engine has none): zero POSTs, a retryable failure that says what to do, in both languages.
    calls=[];catalog={status:200,body:JSON.stringify({defaultModelId:'',models:[]})}
    task=await runTask('00000000-0000-4000-8000-0000000000f2')
    A.equal(posts().length,0,'no run is started when the engine has no model')
    A.equal(task.status,'error');A.equal(task.errKey,'errNoModel');A.ok(!task.startPending)
    A.equal(T.qErrText(task),T.t('errNoModel'));A.ok(task.logs.some(l=>l.type==='run_not_started'))
    ctx.getLocale=()=>'en';A.ok(/^No model is available/.test(T.qErrText(task)),T.qErrText(task));ctx.getLocale=()=>'zh'
    // The catalog can't be reached: the engine may still have its own default, so the run goes out without model_id.
    for(const [name,c] of [['http',{status:503,body:'<html>Bad gateway</html>'}],['network','throw']]){
      calls=[];catalog=c;start={status:200,body:JSON.stringify({runId:'run-'+name})}
      task=await runTask('00000000-0000-4000-8000-0000000000f'+(name==='http'?3:4))
      A.equal(posts().length,1,name);A.equal(JSON.parse(posts()[0].options.body).model_id,undefined,name);A.equal(task.status,'completed',name)
    }
    // A shell-less multi-account engine (public island visitors) has no default of its own: catalog unreachable → no request either.
    globalThis.window.tangu.executionCapabilities={host:false,pluginScripts:true}
    calls=[];catalog='throw'
    task=await runTask('00000000-0000-4000-8000-0000000000fa')
    A.equal(posts().length,0,'no empty request on a multi-account engine');A.equal(task.errKey,'errNoModel')
    globalThis.window.tangu.executionCapabilities={host:true}
    // …and if the engine has none either, its refusal reads as the same sentence.
    calls=[];catalog='throw';start={status:400,body:JSON.stringify({detail:'session_id and model_id are required'})}
    task=await runTask('00000000-0000-4000-8000-0000000000f9')
    A.equal(task.errKey,'errNoModel');A.equal(T.qErrText(task),T.t('errNoModel'))

    // ④ Catalog down but Tangu has a chat model: that one is used.
    calls=[];catalog='throw';ctx.tangu={activeModel:()=>({id:'chat-model',name:'Chat'})};start={status:200,body:JSON.stringify({runId:'run-chat'})}
    task=await runTask('00000000-0000-4000-8000-0000000000f5')
    A.equal(task.status,'completed');A.equal(JSON.parse(posts()[0].options.body).model_id,'chat-model')
    ctx.tangu=oldTangu

    // ⑤ Cancelling while the catalog is still loading stops there.
    calls=[];catalog='hang'
    const aborter=new AbortController(),pending=T.resolveModelId({...hostCfg},aborter.signal)
    while(!calls.some(c=>c.url.includes('/agent/models')))await new Promise(r=>setTimeout(r,0))
    aborter.abort();await A.rejects(pending,e=>e.aborted===true)

    // ⑥ Engine refusals: the sentence, not the JSON; the raw body stays in the log.
    catalog={status:200,body:JSON.stringify({defaultModelId:'catalog-default'})}
    calls=[];start={status:400,body:JSON.stringify({detail:'session_id and model_id are required'})}
    task=await runTask('00000000-0000-4000-8000-0000000000f6')
    A.equal(task.status,'error');A.ok(!T.qErrText(task).includes('{'),T.qErrText(task))
    A.equal(task.errKey,'errRunRejected','a model was sent, so the missing piece is the session: keep the engine words, not the model hint')
    A.equal(task.logs.find(l=>l.type==='run_rejected').payload.body,start.body)
    calls=[];start={status:409,body:JSON.stringify({detail:'This delegated task is still running. Continue after it finishes.'})}
    task=await runTask('00000000-0000-4000-8000-0000000000f7')
    A.equal(task.errKey,'errRunRejected');A.equal(T.qErrText(task),'引擎没有接下这次整理:This delegated task is still running. Continue after it finishes.')
    ctx.getLocale=()=>'en';A.ok(T.qErrText(task).startsWith('The engine didn’t accept this task: This delegated'),T.qErrText(task));ctx.getLocale=()=>'zh'
    A.equal(T.taskSnapshot(task).errVars.msg,'This delegated task is still running. Continue after it finishes.','the sentence survives a restart')
    calls=[];start={status:502,body:'<html><body>Bad gateway</body></html>'}
    task=await runTask('00000000-0000-4000-8000-0000000000f8')
    A.equal(task.errKey,'errRunStart');A.ok(T.qErrText(task).includes('502')&&!T.qErrText(task).includes('<html'),T.qErrText(task))

    // ⑦ Records saved by older versions with the raw JSON, and run error events, read as sentences too.
    A.equal(T.qErrText({errKey:'',error:'{"detail":"session_id and model_id are required"}'}),T.t('errNoModel'))
    A.equal(T.qErrText({errKey:'',error:'{"detail":"Session not found"}'}),'Session not found')
    A.equal(T.qErrText({errKey:'',error:'{"ok":false}'}),T.t('errAnalyze'))
    A.equal(T.qErrText({errKey:'',error:'plain words from the engine'}),'plain words from the engine')
    A.equal(T.qErrText({errKey:'',error:'Save failed: {"path":"note.md"}'}),'Save failed: {"path":"note.md"}','text that merely contains JSON stays as is')
    A.equal(T.engineDetail('HTTP 502 {"ok":false}'),'');A.equal(T.engineDetail({error:{message:'object payload'}}),'object payload')
    A.equal(T.engineDetail('400 {"error":{"message":"Quota exceeded","type":"insufficient_quota"}}'),'Quota exceeded')
    A.equal(T.engineDetail('{"error":"bad request"}'),'bad request')
    A.equal(T.engineDetail('HTTP 567: retrieval failed'),'HTTP 567: retrieval failed')
    const evTask={id:'stream-error',runs:[],logs:[]}
    globalThis.fetch=async()=>new Response('data: '+JSON.stringify({seq:1,type:'error',payload:{error:'{"detail":"upstream said no"}'}})+'\n\n')
    await A.rejects(T.streamRun({...hostCfg},'run-x',null,null,null,evTask),e=>e.message==='upstream said no'&&e.engineTerminal===true)
  }finally{T.queue.items.splice(0,T.queue.items.length,...itemsBefore);globalThis.fetch=oldFetch;globalThis.window=oldWindow;ctx.tangu=oldTangu;if(oldLocale)ctx.getLocale=oldLocale;else delete ctx.getLocale}
}

// Disabling during host ASR stops before a second model run can start.
{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window
  let resolveAsr,posts=0
  globalThis.window={tangu:{getConfig:async()=>({backendUrl:'http://fixture',token:'fixture',modelId:'fixture'}),transcribeAudioFile:()=>new Promise(resolve=>{resolveAsr=resolve})}}
  const task={id:'disable-asr',status:'parsing',sessionId:'asr-session',runs:[],logs:[],url:'https://example.com/asr',plat:T.parsePlatform('https://example.com/asr'),vault:VAULT.root,workFolder:T.folderRoot(),progress:0}
  T.queue.items.push(task)
  globalThis.fetch=async(url)=>{
    if(url.endsWith('/agent/runs')){posts++;return new Response(JSON.stringify({runId:'asr-input'}))}
    const content='```json bluebird\n'+JSON.stringify({needs_asr:true,audio_path:'/tmp/fixture.wav',meta:{}})+'\n```'
    return new Response('data: '+JSON.stringify({seq:1,type:'done',payload:{content}})+'\n\n')
  }
  const running=T.qRun(task)
  while(!resolveAsr)await new Promise(r=>setTimeout(r,0))
  A.equal(localeSubs.size,1)
  dispose()
  resolveAsr({text:'Transcribed source',segments:[]});await running
  A.equal(posts,1,'disabled plugin cannot start the summary run');A.equal(task.status,'interrupted')
  globalThis.fetch=oldFetch;globalThis.window=oldWindow
}

// ── 停用即收干净:顶层语言订阅 + 状态栏项(此前 mock 没有 subscribeLocale,那几行退订代码从没被执行过) ──
// dispose() was exercised while ASR was pending above.
A.equal(localeSubs.size, 0, 'dispose() 必须退掉顶层语言订阅(否则插件停用后还在改状态栏/设置)')
A.ok(reg.status[0].disposed, 'dispose() 必须收掉状态栏项')
console.log(`check ok — ${reg.views.length} views / ${reg.commands.length} cmds / ${reg.settings.length} settings;XSS+平台+导出+队列状态机+建夹+双语(${zhKeys.length} 键 ×2)+切语言保现场+Unit 离线收藏/资源/执行断言通过`)
