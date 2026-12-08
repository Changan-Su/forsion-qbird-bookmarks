# 青鸟收藏夹 · Bluebird(Forsion 生态版)

把 [Bluebird Folder](../../apps/Bluebird-Folder) 视频分析应用做成 **Forsion Genesis 的原生插件** —— 调用 LCL 引擎(工作台视图)与 Tangu 生态(引擎 + 技能),而不是搬一个独立 Web 应用进来。

贴一条视频链接(Bilibili / YouTube / 抖音 / 小红书),在 Forsion 工作台里抓字幕、出结构化 Markdown 总结、追问、翻译,并存进 Amadeus 笔记库。任务由宿主 Tangu 执行;模型数据流取决于其供应商配置。仅收藏链接不需要 Tangu 或网络。

### Unit / Web 宿主契约(2026-09-09)

同一个 bundle 可由桌面或 Unit 的 Web 投射加载。纯收藏动作 `saveLink` 只调用 `ctx.app.readFile/writeFile`,不碰引擎、账号或 HTTP;笔记、sidecar 与索引沿用既有格式,链接条目的文件名包含唯一 id,避免同标题覆盖。

- `ctx.app.assetUrl(vaultRelativePath): string` 复用宿主的资源 URL 构造器,保留 Unit 临时资源令牌/云端资产处理。
- `ctx.app.hostPath(vaultRelativePath): string | null` 只返回与当前执行引擎同机的真实路径;null 表示素材不落本机,不能再拿 `vaultRoot()` 猜。
- `window.tangu.executionCapabilities.host` 是显式 Unit / Web 本机执行能力声明;`getConfig()` 返回 Unit 代理地址与当前会话令牌。没有配置时不回落 `/api`,也不读取旧全局 `forsion_token`。
- `window.tangu.executionCapabilities.pluginScripts === true`(2.5.0)= 引擎没有 shell,但能用 `run_plugin_script` 跑插件包里自带的脚本:青鸟改走这条,素材不落盘,无字幕的音频在同一轮里由引擎的 `transcribe_audio` 转写(脚本的临时目录这一轮结束就删)。`host` 为真时永远走 run_bash 老路。
- 设备页(`unitPage`)的引擎请求身份由页面带:令牌是空串或占位值 `tunnel` 时不发 `Authorization`(同宿主 `unitAuthHeader`),也不报「要登录」。
- 旧桌面无新契约时保留原有引擎接入,素材目录只接受真实绝对路径,不会把 `cloud://` 当本机目录。
- 不提供 `transcribeAudioFile` 的宿主会在无字幕分支显示真实能力缺口,不会把错误当作成功的总结。

**English:** A single bundle serves Desktop and Unit Web projection. `saveLink` uses only the host's normal vault file APIs. Asset URLs, same-engine host paths and host execution availability are explicit capabilities; unavailable Unit configuration never falls back to another account's token. Audio transcription is optional and reports its absence when needed.

## 架构(捆绑包 bundle:一个目录,四件内容)

> 修订 2026-07-24:随插件体系捆绑包机制上线,本仓从「三件套分装三处」改为 **bundle 单目录**——
> manifest 在根,Agent(含技能)与 Space 内嵌在约定子目录,宿主按标志文件识别。

```
你贴链接
  │  原生 Space:收藏侧栏 | 青鸟阅读页(main.js:左原内容 / 右笔记 + 问答)
  ▼
桌面插件 bluebird ──POST /agent/runs (execMode:host, agentSlug:bluebird)──▶ 本机 Tangu 引擎
                                                                              │
              「青鸟收藏夹」Agent(agents/bluebird/)──use_skill──▶「青鸟视频分析」技能(agents/bluebird/skills/)
                                                                              │  run_bash
                                                                              ▼
                                                          scripts/transcribe.py(yt-dlp 取字幕 / 无字幕交音频)
  ◀──SSE token/done(总结正文,AI 由 Tangu 直连 Forsion 完成)──────────────────┘
  │
  ▼  ctx.app.writeFile
Amadeus 笔记({工作文件夹}/{标题}.md,来源 / 日期 / 媒体在属性里) ──ctx.ui.mountMarkdownEditor──▶ 阅读页右列(写前重读,对不上不写)
```

| 件 | 包内位置 | 干什么 |
|---|---|---|
| 插件(manifest + main.js) | 根 | 收藏台 + 阅读页:左列按类型放原内容,右列挂宿主编辑器(笔记)和 Chat Box(问答,插件自己的按收藏会话);11-08 起不再用宿主 mainCompanions 分栏(收起的分栏会留成标签,整理中露出上一篇)。 |
| Tangu 文件夹 Agent `bluebird` | `agents/bluebird/` | 引擎侧智能体,视图靠 `agent_config.agentSlug` 选它;串起转录→总结→问答。`full-auto`(host run_bash 无人值守),run_bash 用途死限在「跑转录脚本 + 装 yt-dlp」。引擎启动/重扫时**播种一次**到 `tangu/agents/`(bundles.ts),已存在永不覆盖。 |
| 技能 + Python | `agents/bluebird/skills/bluebird-video/` | 转录工作流(host 模式 `run_bash` 跑 `scripts/transcribe.py`)+ 10 套总结模板 + 问答/翻译规则,agent 级随播种就位。 |
| 技能(链接收藏) | `skills/bluebird-link/` | **bundle 级作用域**:引擎 `bundleSkillRoots()` 原地读 `plugins/<id>/skills/`,不播种、所有 agent 都列得到(优先级 内置 < bundle < 用户)。所以「日常对话里丢个链接就入库」这件事必须放这儿——放 `agents/bluebird/skills/` 只有青鸟 agent 看得见。纯提示词,无脚本。 |
| Space | `spaces/bluebird/` | 原生 Dockview 配方:统一收藏侧栏 + 青鸟阅读页；desktop spaces:list 汇入,随插件启停显隐。 |

### 为什么转录用 run_bash 而不是 run_python
`run_python` 跑在 **Docker 沙箱**里:`--network none`(yt-dlp 下载不了)且看不到技能自带的脚本文件。视频抓取必须在 **host 模式**用 `run_bash` 跑本机 Python —— 所以插件驱动 run 时带 `execMode:'host'`。(依据见 Genesis `tangu-agent/src/services/agentLoop.ts`、`tools/builtin/sandboxPython.ts`。)

## 部署

一条命令(见 `install.sh`):

```bash
sh install.sh dev     # → ~/.forsion-dev  (开发中的桌面 npm run dev)
sh install.sh prod    # → ~/.forsion
```

它把**整个 bundle 拷到一处**:`<home>/plugins/bluebird/`(dev=`~/.forsion-dev`,prod=`~/.forsion`),并清掉旧版遗留的顶层 `spaces/bluebird`(否则以「用户 Space 优先」遮蔽内嵌版)。

之后各件自动就位:桌面读根 manifest(UI 插件)与 `spaces/`;引擎启动/重扫时从 `agents/` 播种 Agent(含 agent 级技能,该 agent 激活时技能自动可用)。已播种的 agent 活体(MEMORY/LOG/用户改过的 SOUL)不受重装影响。装完重开应用(dev 重启 desktop)。

## 依赖与配置

- **yt-dlp**:技能会用 `run_bash python3 -m pip install -U yt-dlp` 按需装/升级(平台改版失效先升级它)。
- **ffmpeg**:仅「无字幕 → ASR 兜底」路径需要;只分析有字幕的视频不需要。
- **语音识别**:无原生字幕时,脚本只交出 16k 单声道 WAV 的路径,转写由插件调 `window.tangu.transcribeAudioFile(path, {timestamps:true})` 走 Forsion 语音链路完成(设置 → 语音)。插件侧**没有** ASR key 这回事。B 站登录:插件用宿主 `ctx.app.platformAccounts`(没有就不显示入口),每次获取前现取 Cookie,放进 `POST /agent/runs` 的 `secret_env.BLUEBIRD_COOKIE`(只在内存、只给这次 run 的 run_bash,输出里打码);提示词只说变量已设好。失败时 `isLoginWall` 认 B 站「要登录」:优先脚本的 `error.blocked`,模型没转述时按报错原文。⚠️别把 Cookie 放进 task 字段、日志、提示词或智库。

## 验证(两层)

### Amadeus 时间引用（2.2.1）

- 使用公开的 `ctx.registerEditorExtension((pm, editor) => Plugin[], { priority: 'high' })`。Genesis 第二参数新增 `editor.pagePath()`，是**该编辑器实例**的库相对路径 getter，不读全局活动页；旧宿主第二参数缺席时仅显式锚点可用。
- `[01:23](#bluebird=<entry-id>&t=83)` 是本地 Markdown 锚点，宿主链接协议白名单不变。ID 与秒数严格校验，旧裸时间码以只读 frontmatter / sidecar 绑定来源，异步结果检查库、工作目录、文档与生命周期，不能污染另一个分屏。
- 已挂载播放器按条目 ID 寻址；跨条目只切媒体，不自动打开另一篇笔记、不初始化模型会话。存档媒体走 `ctx.app.assetUrl` + 原生媒体元素，在线源沿用平台嵌入接口。特殊锚点依赖青鸟插件；导出仍保留原始总结与来源。
- `cd ../../Forsion-Genesis/desktop && npm run check:bluebirdtimestamps`：隔离 Electron home/profile，真 Amadeus 点击 → 平台 URL 定位 / 本地 WAV 的 `currentTime`，验证重复点击、跨条目、文档与 Chat 保留、关闭后重开。默认使用 `localhost:5273` 的 dev renderer，可用 `BLUEBIRD_DEV_URL` 覆盖。
- `node check.mjs` 补充严格引用解析、错误目标隔离、只读旧笔记兼容、代码与已有链接不改写；宿主编辑器回归用 `HARNESS_URL=http://localhost:5273/harness.html npm run e2e:editor`。平台远端实际解码/登录不在离线台架覆盖范围内。

**契约层(自动,已绿):**

```bash
node verify.mjs      # 校验 skill/agent/plugin 契约 + 跑 plugin check.mjs(含 XSS 防护)+ transcribe.py 自检
```

`check.mjs` 还断言零网络收藏/重新读取、同标题不覆盖、云端/虚拟路径拒绝、资源 URL 桥、本机执行门控及 Unit 会话令牌原样传递。验证器允许 Space 使用宿主的 `workspace` 视图,并识别现有 `transcribe_audio` 工具;它们是宿主能力,不是本插件捏造的贡献点。完整 Unit 浏览器验收还需要使用 Genesis 的独立安装产物,本脚本的内存文件桥不等同于真实持久化验证。

**平台联网验收 / Live platform checks:** 使用配套桌面构建和隔离 home 验证真实网络取流；保存位置跟随工作文件夹，当前默认 `Plugins/bluebird`。`upgrade.py prod --dry-run` 只预览实际安装目标，不写入安装版。Platform fetching needs a real network run with the paired desktop build and an isolated home; default storage follows the host work folder.

### 插件数据体积(2.5.1 / 2.5.2)

运行状态(任务队列、草稿、预设)整份存在 `ctx.saveData` 那一份 JSON 里;网页 / 设备页(Unit)上整份不能过 1 MB,超了报 `plugin-data-too-large`。这个上限不提高,青鸟自己少传:

- 2.5.1:流式日志合并、字段掐头留尾、约 640 KB 字节预算(先丢旧任务日志、再丢已移除且已存成笔记的任务)、被拒减半重存一次、同样大小不再发。
- 2.5.2:一条任务自己的正文(`importText` / `importSegments` = source,`summary` / `data` / `assets` = result)超过 64 KB 就另存,插件数据只留 `spill.<slot> = { store, vault?, paths, chars, hash }`。有 `ctx.storage`(桌面、手机 App)写它的 `tasks/<任务id>-<slot>-<校验>.0.part`;没有(网页)写进任务所在智库的 `<工作文件夹>/.bluebird/tasks/`,每片不超过 30 万字(免费档单个文件 5 MB)。已存成笔记、或重试时交给新任务的不带正文。先写正文再存指针;不再被指着的正文记进插件数据的 `bodyTrash`(和丢掉指针的那份一起存),24 小时后才清(同一账号开着两个页面时另一个可能还拿着旧指针;智库里清 = 改写成空文件,插件删不了点开头的文件)。有 `ctx.storage` 的宿主启动后把 `tasks/` 里没人指着的片也记进去;智库那边列不出隐藏文件,写完片、还没存指针就崩掉留下的片清不掉(已知)。写片失败隔 1 分钟起翻倍重试,最多 30 分钟。重试只把原文交给新任务,旧任务的结果留着。读回在打开 / 重试 / 重连时,读不回来保留指针并显示原因;结果没读回来时不能手动存成笔记。
- 已知:Tangu 引擎拦大输入(桌面也一样):单条消息超过 40 万字直接拒(「消息过长」),估算超过模型上下文窗口的一半也拒(`input_too_large`,窗口封顶 27.2 万 token)。所以超过 1 MB 的导入能存下、能重试,但整理不了;要整理得改成把原文当文件交给 agent,另做。超过 1 MB 的整理结果(长视频逐句转写)照常存成笔记。
- 回归:`node check.mjs` 里「2.5.2」那一段(重开读回、缺片、篡改指针、重试交接、存成笔记后清掉、写失败退避后再试、`ctx.storage` 路径)。真页面:Forsion 主仓里的页面 e2e(`E2E_PAGE=1`,server 接一份内存假对象存储):导入 2.6 MB 字幕后原文另存、重开页面重试带全文;再让模型回一份约 1.24 MB 的整理结果(9000 段转写),存成笔记、旁挂 json 一段不少,任务随后不留正文。

## 边界(v1 刻意不做)

- 超长视频的 ASR 分片并发(Bluebird 原有 ffmpeg 切片)未做;原生字幕无此限制。
- 视图内 Markdown 预览不渲染表格(降级为文本);存进 Amadeus 的笔记表格正常。
- 依赖本机 Tangu 与 yt-dlp;小红书等随 yt-dlp 支持度变化。


## 2.3 regression checks / 升级回归

- `node verify.mjs` — plugin, bilingual, persistence, scoped-save and event replay contracts.
- `python3 -m unittest discover -s tests` — runtime headers, error stages, safe upgrades and duplicate installation ids.
- `BLUEBIRD_DESKTOP=/absolute/desktop node harness/upgrade.e2e.cjs` — compiled isolated Electron, real file IO, automatic one-time migration from legacy root or Chinese Plugins folders, frozen instructions, native note rendering, log download, engine cancellation, subtitle retry and restart. Run through the repository devlock. Engine responses are scripted; this does not prove model behavior or platform access.
- From the paired host's `tangu-agent`, run the root `harness-runs/archive.mjs run --label "Bluebird instructions" -- --only bluebird --plugin-src /absolute/bluebird --model codex/gpt-6-luna` for real bilingual and language-override checks. Uses supplied source text; platform fetching is a separate acceptance step.
- The analysis queue is stored via host `loadData/saveData`. Queue removal/cleanup hides tasks while retaining their logs. It stores run/session identities and engine URLs, never a bearer token. Log exports redact sensitive values and flag missing/truncated records.
- `transcribe.py --diagnose` reports the actual execution runtime; `--local-file /absolute/media` converts selected media for host ASR. Initial-state extraction failures are not image posts. HTTP 412/567 and login/region restrictions remain failures, with next actions.
- 截图和临时智库保存在忽略的 `outputs/` 及系统临时目录，不进入 bundle。个人资料不作为测试夹具。安装验证使用显式 `--target-home`，实际安装版只做 `--dry-run`。

- Older hosts without scoped writes refuse new bookmark saves instead of falling back to unscoped IPC. Unreadable indexes stop saves. The host ASR bridge cannot abort an in-flight request; cancellation waits for it to return before stopping further generation.
- The command palette also exposes Analysis log, including tasks hidden by queue cleanup.


Fresh network acceptance (no cached media): run Forsion's bundled Python with `harness/retrieval.live.py --out outputs/retrieval-live`. It fetches BV1G4Jy6wEok into a fresh temporary directory and checks source identity, audio duration, WAV rate/channels and archive bytes/hash. `node harness/upgrade.e2e.cjs` now covers automatic migration, native note opening, original backup and restart without duplicate imports.

To reproduce an interrupted predecessor after its index commit (with the original root backup retained), run under devlock:

```sh
PLUGIN_LEGACY_NESTED=1 PLUGIN_PRIOR_JOURNAL=interrupted BLUEBIRD_DESKTOP=/absolute/desktop node harness/upgrade.e2e.cjs
```

复验前序索引已提交但日志未完成的情况：同时设置上述两个环境变量；全程使用隔离智库。

## Real-window check

`BLUEBIRD_DESKTOP=<built desktop> node harness/essentials.e2e.cjs` drives a real Electron window with a stub engine and an isolated home, including real drags that are read back from the index on disk. `BLUEBIRD_LEGACY_HOST=1` hides `ctx.listCapabilities` to check the fallback filter list. `BLUEBIRD_PLUGIN=<old checkout>` is the negative control. Run it under `devlock` from the workspace root.
