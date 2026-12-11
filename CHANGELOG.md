## 2.5.3 — 2026-12-11

- When a task fails, the reason now reads as a sentence in your interface language instead of the engine's raw JSON. Known refusals get their own wording; for others Bluebird shows the engine's message. The raw response stays in the task log. Tasks that failed this way under older versions read the same way.
- If no model has been chosen and the host hasn't filled one in yet, Bluebird asks the host again, then the engine's model list for its default, then uses the model Tangu chat is on. When the engine's list says it has no default either, the task fails right away with a message saying to try again or choose a model in Settings, instead of sending a request the engine would turn down ("session_id and model_id are required"). When the list can't be reached on a desktop or your own device, the task goes out as before and the engine picks its own default; if it has none, you get the same message. On a shared web host's engine, which has no default of its own, nothing is sent.
- The run log records the plugin's real version (it said 2.3.0).
- 任务失败时，原因改成按界面语言显示的一句话，不再直接显示引擎回的 JSON 原文。已知的拒绝原因有专门的说法，其余显示引擎给的那句；原文留在任务日志里。旧版本里这样失败的任务也一样显示成人话。
- 没选过模型、宿主也还没补上缺省模型时，青鸟先再问一次宿主，再向引擎的模型目录要缺省，再用 Tangu 聊天当前的模型。引擎的模型目录说它也没有缺省时，任务直接失败，提示稍后重试或先在设置里选一个模型，不再发出会被引擎拒掉的请求（「session_id and model_id are required」）。在桌面或自己的设备上目录暂时取不到时照旧发出，由引擎用它自己的缺省；它也没有，就给同一句提示。公共网页宿主的引擎没有自己的缺省，这时什么也不发。
- 运行日志里的插件版本号改成真实版本（原来写死成 2.3.0）。

## 2.5.2 — 2026-12-08

- On the web page and other hosts with a 1 MB limit on plugin data, a task whose own text is larger than that (an imported subtitle file of up to 5 MB, a long result that was not saved as a note) is now kept. Bluebird stores such text apart and keeps only a pointer in its saved data: in the plugin data folder where the host has one (desktop, the phone app), otherwise in the task's vault under the work folder's hidden `.bluebird/tasks/` folder, in pieces under 1 MB.
- Tasks already saved as notes no longer keep a copy of their text in the saved data; the note and its record have it.
- Stored text is read back only when you open, retry or reconnect the task. If it can't be read (for example it hasn't synced yet), the task says so and keeps the pointer; retrying later reads it again. A result that hasn't been read back yet can't be saved as a note, so an empty note never replaces it.
- Stored text that no task needs any more is cleared a day later, so another open page that still points at it keeps working in the meantime.
- 网页和其他插件数据有 1 MB 上限的宿主上，单个任务自己的原文超过上限（导入的字幕最多 5 MB、没存成笔记的长结果）时也能存下了。青鸟把这类正文另存，插件数据里只留指针：宿主有插件数据文件夹（桌面、手机 App）就放那里，没有就放进任务所在智库、工作文件夹下隐藏的 `.bluebird/tasks/`，每片不到 1 MB。
- 已经存成笔记的任务，插件数据里不再另带一份正文；笔记和它的记录里都有。
- 另存的正文在打开、重试或重连这个任务时才读回来。读不回来（比如还没同步过来）时，任务会说明原因、保留指针，稍后重试会再读一次。结果还没读回来时不能存成笔记，不会拿一篇空笔记顶掉它。
- 不再有任务用到的另存正文，一天后才清掉；这期间另一个还开着、仍指着它的页面照常能用。

## 2.5.1 — 2026-12-08

- Run logs no longer swell the plugin's saved data. Streamed pieces of one run (answer text, reasoning, tool arguments) are kept as one entry, up to 6,000 characters each, and longer fields keep their start and end. A real task log went from 884,221 to 64,348 characters, and the saved data from 1.04 MB to 90 KB as sent.
- Saving happens about once a second after a step changes, no longer at every pause in the streamed text. If the saved data would still pass about 640 KB, logs of the oldest tasks are left out first, then removed finished tasks; logs of running tasks and every task's details stay.
- When the page refuses the saved data as too large, Bluebird retries once with half the size instead of sending the same oversized copy again at every step.
- Logs saved by earlier versions are shrunk the same way the next time Bluebird starts.
- 运行日志不再把插件数据撑大。同一次运行里流式来的片段（回答、思考、工具参数）合成一条，每种最多留 6000 字；过长的字段保留开头和结尾。一个真实任务的日志从 884221 字降到 64348 字，存一次传出去的数据从 1.04 MB 降到 90 KB。
- 改成步骤变化后约 1 秒存一次，不再在流式文字每次停顿时都存。整份数据仍会超过约 640 KB 时，先不存最旧任务的日志，再不存已移除的完成任务；正在跑的任务的日志、每个任务的信息都保留。
- 页面说数据太大拒收时，青鸟把大小减半重存一次，不再每一步都把同一份超大的数据再发一遍。
- 旧版本存下的日志，下次启动时按同样的规矩缩小。

## 2.5.0 — 2026-12-07

- Video fetching now also works on engines that have no shell but run a plugin's own bundled scripts. Bluebird runs its fetch script through that entry and, for videos without subtitles, has the engine transcribe the audio in the same task. The host has to declare this; on desktop nothing changes.
- Bilibili short links (b23.tv) are expanded first, so they get the same handling as full links, including the fallback below.
- When the Bilibili video page refuses the request (HTTP 412), Bluebird takes the anonymous cookie from the Bilibili home page and uses the public video API instead, so the audio can still be fetched.
- When YouTube asks to sign in to prove you are not a bot, the fetch now fails with that reason instead of saving an empty image post.
- On device pages opened through the relay, engine requests no longer carry the placeholder token, which made every request fail with 401.
- 没有命令行、但能跑插件自带脚本的引擎上，现在也能抓视频：青鸟经这个入口跑自带的抓取脚本；没字幕的视频由引擎在同一个任务里转写音频。要宿主声明支持；桌面上不变。
- B 站短链（b23.tv）先展开成完整链接，再按完整链接处理，下面那条回退也照样走。
- B 站视频页拒绝请求（HTTP 412）时，先从 B 站首页拿匿名 Cookie，再走公开的视频接口，音频照样能下到。
- YouTube 要求登录证明不是机器人时，如实报获取失败，不再存成一条空的图文收藏。
- 经中转打开的设备页上，发给引擎的请求不再带占位令牌（之前每个请求都会 401）。

## 2.4.1 — 2026-11-09

- Xiaohongshu and other platforms without a separate audio track now download the platform's own compressed version (720p or lower) instead of the original upload. A 5-minute Xiaohongshu video went from 801 MB (1440p, 60 fps) to 48 MB (720p) and from minutes to about 20 seconds. Full video still takes up to 1080p, and the original upload is only used when it is the only version. Bilibili and YouTube still fetch audio only.
- Restart Forsion once after updating so the new download script takes effect.
- 小红书这类没有单独音轨的平台，改下平台自己的压缩版（720p 及以下），不再下原画。一条 5 分钟的小红书视频从 801 MB（1440p 60 帧）降到 48 MB（720p），获取从几分钟变成 20 秒左右。「完整视频」档仍取最高 1080p；只有原画一个版本时才会下原画。B 站、YouTube 仍只下音频。
- 更新后重启一次 Forsion，新的下载脚本才会生效。

## 2.4.0 — 2026-11-09

Bilibili account / B 站账号

- Members-only, HD or rate-limited Bilibili videos can now be fetched with your own account. Connect it by scanning Bilibili's own QR code in a Forsion window. Needs Forsion 2.13.8 or later on desktop; elsewhere nothing changes.
- When Bilibili asks for sign-in, the failure says so and offers Connect Bilibili, then Retry. Pasting a Bilibili link shows a one-line note while no account is connected.
- Manage it under Platform accounts in the More menu of a Bilibili bookmark, the library actions, or the plugin settings. An advanced paste-cookie fallback is there too.
- The sign-in stays in Forsion's built-in browser on this computer. It is never written to the vault, notes, logs or prompts; each fetch hands it straight to the download script.
- B 站会员、高清或被风控的视频，现在可以用你自己的账号获取：在 Forsion 弹出的窗口里扫 B 站自己的二维码即可。需要桌面 2.13.8 及以上；其它端不变。
- B 站要求登录时，失败卡会说明原因并给「连接 B 站」，连好后变成「重试」。贴进 B 站链接时，没连接会提示一行。
- 在 B 站收藏的「更多」菜单、收藏夹操作或插件设置里的「平台账号」管理，也可以高级地粘贴 Cookie。
- 登录信息只留在这台电脑上 Forsion 的内置浏览器里，不写进智库、笔记、日志或提示词；每次获取时直接交给下载脚本。

Reading page / 阅读页

- Opening a bookmark now shows one page: the original content on the left and the note with Q&A on the right. The left column follows the content: video with a transcript that follows playback, image posts with a gallery and the post text, songs with the cover and lyrics, and web pages as a page card. Below 760 px it becomes one column with three tabs.
- The note is edited in place with the host editor. It only saves after you change it, re-reads the file before every write, and never overwrites a change made elsewhere; it offers Reload instead. Front matter is kept as is.
- Q&A asks about this bookmark only, with one conversation per bookmark, and now also gets the note, so image posts, pages and songs can be asked about too.
- While a task runs the right column shows only its progress. The page no longer opens host side panels, so the previous note can no longer show up during a run. Side panels left by earlier versions can be closed.
- The header is one line: title, source, author, length and save date, the original link, and a More menu for organize again, log, export and Open in Amadeus. Platform-internal author IDs are hidden.
- New notes keep the source, date and media in properties. The long share link, the "generated by" line and the extra player above the body are gone. Existing notes are unchanged.
- 打开一条收藏变成一页：左边原内容，右边笔记和问答。左列跟着类型换：视频 + 跟随播放的字幕、图文 + 轮播与正文、音乐封面 + 歌词、网页卡。窄于 760 改单列三标签。
- 笔记用宿主编辑器就地修改：只在你改过之后保存，每次写前重读，别处改过就不覆盖，改为提示重新载入；属性原样保留。
- 问答只问这一条，每条收藏一个会话，并带上笔记本身，图文、网页、音乐也能问。
- 整理中右列只显示进度。阅读页不再打开宿主分栏，整理时不会再露出上一篇笔记；旧版留下的分栏可以直接关掉。
- 页头一行：标题、来源、作者、时长、收藏日期、原帖链接和「更多」（重新整理、查看日志、导出、在 Amadeus 中打开）。平台内部的作者 ID 不再显示。
- 新笔记的来源、日期和媒体放进属性，不再在正文开头写整串分享链接、「由青鸟生成」和多一个播放器。旧笔记不变。

Media storage / 媒体存储

- Choose what each new save keeps: nothing, audio (default) or the full video, with a size limit per file (500 MB by default). Short videos from Xiaohongshu and Douyin keep their video on the audio level because the content is in the picture. Full video stops at 1080p.
- Entries show the media type and size, and can reveal or remove the file. When a file is too large or missing, the entry says so and plays online.
- The new storage page lists usage by saved item, sorts by largest, oldest or never opened, and moves files to the trash. Notes and transcripts stay. Removed files leave their `![[…]]` embed in the note.
- Files shared with another saved item are called out before removal. Deleting a saved item only offers to remove files nothing else uses, and cleanup pauses while any entry cannot be read.
- 每次新收藏可选不保存、音频（默认）或完整视频，并有单文件上限（默认 500 MB）。小红书和抖音的短视频内容在画面上，选音频时也保留视频。完整视频最高 1080p。
- 详情页显示媒体类型和大小，可在文件夹中显示或移除。文件过大或已丢失时会说明原因并改为在线播放。
- 新增存储页：按收藏看占用，可按最大、最久没看、未打开排序，文件移入回收站，笔记和字幕保留。移除后笔记里的 `![[…]]` 不改写。
- 移除多条收藏共用的文件前会提示。删除收藏时只询问没有其他收藏在用的文件；有条目读取失败时暂停清理。

Media retrieval fixes / 媒体获取修复

- Xiaohongshu videos without an audio track no longer fail: the video, cover and post text are saved. Music-only videos are organized from the post text instead of an empty transcript. Authors show their nickname, `/user/profile` links and `xhslink.cn` work, and share text with Chinese punctuation is cleaned.
- Bilibili audio downloads use Range requests, fixing HTTP 567, and no longer pick up the video stream selected during probing.
- Douyin falls back to the public share page when yt-dlp asks for cookies. Only video links are supported; archived videos keep the platform watermark.
- 小红书无音轨视频不再失败，保存视频、封面和正文；纯 BGM 视频按帖子正文整理，不再拿空转写硬写。作者显示昵称，支持个人页链接和 `xhslink.cn`，分享文案里的中文标点能正确去掉。
- B 站下载改用 Range 请求，修复 HTTP 567，并且不再误下探测时选中的视频流。
- 抖音在 yt-dlp 要 Cookie 时退到公开分享页。目前只支持视频链接，存档视频带平台水印。

Essentials: workbench fixes and library actions / 工作台修复与收藏管理

- While a task runs, the previous note and Chat are folded away; the new note and Q&A open when it finishes. 运行中收起上一篇笔记和 Chat，整理完再打开新笔记和问答。
- Plain web links no longer show a video player. They offer Open in browser and Fetch and organize, which replaces the bookmark in place and keeps its folder and the old note. 普通链接不再显示播放器，可打开网页或抓取正文并整理；原条目就地更新，保留文件夹和旧笔记。
- Move to now picks a folder from a list. Remove from library only leaves the list, keeps the note and offers Undo. Bookmarks can be renamed, and folders renamed or deleted, with Undo. 移动改为选择文件夹；移出收藏夹只离开列表、保留笔记并可撤销；支持收藏改名、文件夹改名和删除。
- New notes use the title as the file name, the date moves to the note properties, and the title appears once. Existing notes are unchanged. 新笔记文件名用标题，日期进属性，标题只出现一次；旧笔记不变。
- Wording is unified around save, organize and note. Menu emoji are gone and buttons follow the host control radius. 用词统一为收藏、整理、笔记；去掉菜单 emoji，按钮圆角跟随宿主。

Library desk and folder tree / 收藏台与文件夹树

- Home is now a desk: one input line that expands on paste, then In progress, Needs attention and Recently organized. Enter saves, ⌘/Ctrl+Enter saves and organizes, and the paperclip imports local files. Instructions, saved presets, template, length and drafts stay. 主页改为收藏台：一行输入框，粘贴后展开；下面是进行中、需要你处理、最近整理。回车仅收藏，⌘/Ctrl+回车收藏并整理，回形针导入本地文件；整理要求、常用要求、模板、长度和草稿都保留。
- The sidebar shows folders as a tree on hosts that support it, with bookmarks below. Drag into a folder or between unfiled rows to move, with Undo; folders rename in place and can be reordered. Older hosts keep the filter list. 支持树形的宿主上，左栏改为文件夹树，未分类平铺在下。拖动即可移入或移出文件夹并可撤销，文件夹可原地改名、拖动排序；旧宿主保留筛选列表。
- Running tasks appear in the list at once and are never written to the index until they finish. Dates read today, yesterday and N days ago; search flattens the list and names the folder. 任务一开始就进列表，完成前不写索引。日期显示今天、昨天、N 天前；搜索压平列表并显示所在文件夹。
- An unreadable index now says so on the home page and in the list, and is never treated as an empty library. 索引读不出来时主页和左栏都会说明，不再当成空库。

## 2.3.1 — 2026-10-21

Automatic upgrade migration and Bilibili retrieval / 自动迁移与 B 站获取修复

- Requires Forsion desktop 2.13.6 or later for scoped bookmark saves and the paired migration API. 需要桌面端 2.13.6 或以上，避免旧宿主缺少保存接口时更新插件。

- Old vault-root data automatically copies to the default `Plugins/bluebird` on a host with the migration API. Index/sidecar note paths are updated; original notes and media remain as backup. Completion is recorded per vault, and deleted records are not imported again.
- Manual work-folder choices are respected. Conflicting collections or damaged/missing files stop migration and keep the recovery entry available. Existing target assets are retained.
- Connect Bilibili pages without embedded metadata to the player's signed metadata/media APIs. Keep platform-provided CDN mirrors and use one if the primary media host fails. Public video BV1G4Jy6wEok was freshly fetched with Forsion's bundled Python: 536.404 seconds, 5,983,005-byte original audio and 16 kHz mono WAV.
- 新版宿主支持旧资料一次自动迁移；保留原目录备份、手动目录设置及迁移失败恢复入口。修复缺少页面数据和主 CDN 拒绝叠加的 B 站获取失败。

## 2.3.0 — Instructions and recoverable analysis / 整理要求与可恢复分析

- Focused collection form, editable bilingual/study presets and saved instruction drafts; queued tasks keep their submitted instructions.
- Native reading companions appear on demand and keep their content when returning to collection. Requires the paired host update. Older hosts retain existing note reading/export; new saves require scoped-write support to prevent cross-vault writes.
- Persistent task logs, TXT/JSON export, raw-tool option, redaction and explicit missing-history markers. Queue cleanup retains logs.
- Cancellation checks the engine’s terminal status; interrupted tasks reconnect to the original run. New result versions retain existing notes.
- Detect previous vault-root folders and explicitly reconnect without moving files. New and old data are never silently merged.
- Retrieval diagnostics record the real Python/yt-dlp/ffmpeg runtime, platform headers and failure stage. Metadata parsing errors are no longer mistaken for image posts. Local media/subtitle import provides a recovery route.
- 聚焦收集、可编辑整理要求、任务快照、原生日志面板和导出、取消确认与重连、旧目录检测均随此版本提供。平台限制仍可能阻止取流；没有承诺绕过登录或风控。

# 更新日志

## 2.2.2 (2026-10-04)

- Space 图标换成插件自己的图标,不再和别的插件共用图标库里的同一枚(`space.json` 的 `iconFile`)。需要支持 Space 自绘图标的 Forsion(2.12.2 之后的版本);更早的版本照旧显示原来的图标。配方版本不变,已保存的布局不受影响。
- **English:** The Space now shows the plugin's own icon instead of a shared library icon (`iconFile` in `space.json`). Needs a Forsion version that supports custom Space icons (later than 2.12.2); earlier versions keep the previous icon. The recipe version is unchanged, so saved layouts are not affected.

## 2.2.1 (2026-09-20)

- Amadeus 中的时间引用现在可以定位青鸟视频面板。新保存的总结自动生成 `[01:23](#bluebird=条目ID&t=83)`，把视频与时间绑定在一起；跨条目跳转不会替换正在阅读的文档和 Chat 引用。
- 兼容已有笔记中的 `[MM:SS]` / `[H:MM:SS]` 以及对应视频的旧在线时间链接，无需重新总结，也不批量改写笔记。
- 已存档媒体优先使用本地播放器，重复点击时间点无需重载媒体；在线视频仍受平台播放器限制。不支持内嵌的平台会提示先存档原始媒体。
- **English:** Amadeus timestamp citations now target the correct Bluebird player without replacing the source document or chat reference. New notes use entry-bound Markdown anchors; existing plain timecodes and matching online timestamp links remain clickable without rewriting notes. Archived media seeks locally; online playback remains subject to platform support.
- 新版宿主的插件引导会实测「本机执行能力」,只在确实缺失时才提示;英文引导补上了「增强自动模式」的说明。**English:** On newer hosts, the setup card checks for host execution and only prompts when it's actually missing; the English intro now also explains Enhanced auto mode.

## 2.2.0 — 2026-09-19

- 青鸟 Space 改成宿主原生三分栏：视频、Amadeus 文档与 ChatView 各自占一个 Dockview 面板，可独立滚动、拖动宽度与恢复布局。滚动长文档时，视频不再跟着滚出屏幕。
- 分析完成或打开收藏条目时，生成笔记会后台同步到固定的 Amadeus 伴随栏；ChatView 自动引用这篇笔记，可直接继续追问。插件面板不再重复绘制 Markdown 阅读器和聊天框。
- 直接从命令或旧宿主打开插件时仍保留原有一体式详情，作为向后兼容降级。
- UI 改用 Genesis 原生颜色、层级与滚动条规则，去掉插件自己的毛玻璃和滚动条覆盖。
- Space 配方升到 2.0.1，并修复开发版安装后仍恢复旧单栏的问题：插件异步注册完成时会同时废弃旧命名布局与已经恢复到屏幕上的当前布局，再按三分栏配方重建。
- Space 配方 2.0.2 调整为左上视频、左下 ChatView、右侧 Amadeus 文档通高；侧栏和底部面板由宿主围绕整个主区定位，开合不会再切进某个主区分屏。
- 修复冷启动时笔记库尚未就绪，预建工作夹可能用空索引覆盖已有收藏的竞态；已有索引（包括损坏数据）不再被初始化覆盖。
- **English:** Bluebird now uses native Dockview panes: video above ChatView on the left, with a full-height Amadeus document on the right. Each pane scrolls independently; notes sync into Amadeus and ChatView references them automatically. Shell panels stay outside the complete Main region, including when it contains several splits. The legacy all-in-one view remains available outside the new Space.

## 2.1.0 — 2026-09-09

- 新增「收藏链接」:使用宿主的本地笔记库时,无需 Forsion Server、账号、Tangu 引擎或网络即可收藏链接、打开记录。链接详情显示收藏时间与原始地址,不会伪装成视频总结或已抓取的正文。
- 支持 Unit / Web 宿主提供的资源 URL、本机路径和执行能力。视频分析缺少引擎、音频转写或本机执行能力时显示真实原因;云端库地址不会再被当成本机目录。
- **English:** Added **Save link** for local vaults without Forsion Server, an account, Tangu or network access. Bookmarks show their saved time and source without claiming a video summary or fetched page content. Unit / Web media and execution use explicit host capabilities, with clear errors when analysis requirements are unavailable.

## 2.0.3 — 2026-08-28

**修:收藏夹左栏「明明有记录却是空」**。冷启动之后打开收藏夹,列表一条不显示——索引文件好好地躺在工作文件夹里,里面的条目一条不少。

- 根因是**读索引的时机**:插件由宿主在**启动期**激活(桌面 2026-08-25 起插件不再懒装),而宿主的笔记库(vault)恢复是**懒的**——要等笔记 / 聊天类视图挂载才发生。列表源在 setup 里那一次读索引因此几乎必然撞在「还没有活动库」上,宿主 `readFile` 这时**静默返回 null**(不抛异常,所以插件的 try/catch 照不到),列表就此定格为空;此后只有一次新的「保存」才会重读。冷启直接进青鸟 Space 时谁也不会去存东西,于是列表恒空。
- 1.7.x 的自绘侧栏没这毛病:它是**每次挂载**都 `ensureWorkFolder().then(refresh)`。2.0.0 换成宿主统一左栏后,读索引从「每次挂载」退化成「插件激活时一次」——这是那次改版带进来的回归。
- 本版把重读挂到宿主的 `subscribe()` 上:宿主挂载列表面、以及**切库(Local↔Cloud)**时都会重订阅,插件借这个门重读索引。顺带修好切库后列表还停在上一个库的问题。
- 需要配套的宿主改动(同日桌面端):列表面挂载时唤起笔记库,且订阅以 vault 根为键。**老宿主装上不坏**,只是切库不会自动重读。
- 回归闸进 `check.mjs`:启动期读空 → `subscribe()` 必须触发重读,否则红。

## 2.0.2 — 2026-08-28

**条目行首的平台图标回来了**:B 站 / YouTube / 抖音 / 小红书 / 网易云 / QQ 音乐 / Apple Music / GitHub 各显官方 favicon,与 2.0.0 之前的自绘侧栏同一张图标表 —— 一眼认出这条是从哪儿收来的。

- 2.0.0 换成宿主统一左栏后,列表源只能按名引用宿主图标词表,而词表里没有平台专属图标,于是所有条目被降级成「音乐/图文/链接」三个通用图标(2.0.1 已记为已知缺口)。本版走宿主新加的 `ListItem.iconUrl` 接缝,直接给 favicon 地址。
- 需要宿主 2026-08-28+。**老宿主装上不坏**:不认 `iconUrl` 就照旧渲染同时给出的词表键;favicon 取不到(断网 / CDN 404)时宿主也会退回同一个词表图标。
- 同轮宿主侧修好一个连带问题:插件列表源的行首图标此前是 13px,比隔壁会话 / 笔记行的 16.9px 小一圈(容器 `.t2sw-plug` 没吃到侧栏的图标尺寸变量)。现在三者严格同大。

## 2.0.1 — 2026-08-25

**条目行与会话/笔记列表完全同款**:收藏条目现在由宿主的共享侧栏行组件渲染(与会话、笔记行是**同一个组件**),行高、缩进、图标位、悬停与选中态逐像素一致;行首按内容类型给图标(音乐/图文/视频三分,取自宿主图标词表)。

- 上一版虽然接进了统一左栏,条目却仍是插件自拼的 DOM,尺寸和其他列表对不上 —— 本版改为宿主组件注册渲染,插件只出数据(标题/日期/图标名/分组)。
- 词表暂无平台专属图标(B 站/小红书/网易云),故用通用语义键代替;要真平台角标需宿主图标词表增补。

## 2.0.0 — 2026-08-25

**收藏夹左栏只剩一套 UI**:自绘的 library 侧栏面板**已移除**,收藏夹左栏统一由宿主工作区视图渲染——文件夹(可点选过滤 + 计数)、搜索、历史条目、右键「移动到…／删除」、顶部「新建总结」一样不少,外观与会话列表、笔记库完全一致,并且能随手切回会话/文件/笔记档。

- 1.9.0 虽然接上了统一左栏,但自绘面还注册着:旧布局一恢复、命令面板一点,用户照样看到老界面,两套 UI 并存。本版**直接删掉**(-8.4KB 代码),不留第二条路。
- Space 配方版本升到 1.1.0;宿主 2026-08-25+ 会据此丢弃该 Space 的旧保存布局,让新左栏真正生效(否则「进 Space 还原上次布局」会把新配方一直挡在外面)。
- 「青鸟收藏夹:打开侧栏」命令改为打开工作台(其左栏即统一收藏夹面)。
- 需要宿主 2026-08-25+ 的完整列表源契约(search / groups / actions / groupActions / itemMenu)。老宿主装上会**没有左栏收藏面**——请一并升级桌面端。

## 1.9.0 — 2026-08-25

**收藏夹左栏真正换成统一工作区 UI**:青鸟 Space 的左栏不再是插件自绘面板,而是宿主的统一工作区视图渲染青鸟的数据——文件夹(可点选过滤 + 计数)、搜索、历史条目、右键「移动到…／删除」、顶部「新建总结」一个不少,但外观、行高、图标、选中态、主题跟会话列表和笔记库**完全一致**,而且可以随手切回会话/文件/笔记档。

- 1.8.1 那版只是「在别的 Space 里打开青鸟工作台时,左栏顺便列收藏」——青鸟自己的 Space 左栏还是老自绘面,等于没接入。本版把 `space.json` 的 `layout.left` 换成 `workspace` 视图 + 本插件的列表源,才是真替代。
- 需要宿主 2026-08-25+(`ctx.registerListSource` 的完整契约:search / groups / actions / groupActions / itemMenu)。**老宿主装上不坏**:接缝不存在时列表源不注册,左栏配方回退到自动档。
- 插件侧对界面**完全无状态**:搜索词与选中的文件夹由宿主持有,经 `items({ query, group })` 回传。
- 自绘的 `library` 视图仍保留注册(命令面板「青鸟收藏夹:打开侧栏」、旧布局恢复仍可用),但不再是 Space 默认左栏;待统一 UI 验收一轮后再决定是否删除。

## 1.8.1 — 2026-08-25

**收藏夹接入统一左栏(View 基座 P2)**:在 Tangu / Amadeus 等左栏为「统一工作区」的 Space 里打开青鸟工作台或收藏夹视图,左栏现在会自动切成青鸟的收藏条目列表(按文件夹分组,点击即打开该条),与内置的会话 / 笔记列表同一套 UI。

- 实现 = 新宿主接缝 `ctx.registerListSource`(2026-08-25+ 桌面)+ 视图声明 `workspaceSource`;**老宿主装上本包完全不坏**——可选调用,接缝不存在就静默跳过,一切照 1.8.0。
- 列表是收藏索引的**平面投影**(标题 / 文件夹分组 / 日期),完整体验(搜索、文件夹管理、卡片、新建)仍在 library 视图,一个没删。青鸟自己的 Space 左栏照旧是完整收藏夹面板。

## 1.8.0 — 2026-08-25

**聊天里直接让 agent 收视频**:给任意聊天 agent 贴一条视频链接说「存一下」,它现在会把活委派给青鸟 agent 在后台跑完——转录、总结、落笔记、回报路径,不用再被指去命令面板开工作台。工作台本身一切照旧,它仍是人手操作与批量排队的入口。

- 本包的改动只有两份技能文档(`skills/bluebird-link` 路由行、`agents/bluebird/skills/bluebird-video` 的 needs_asr 段),分析代码零变更;真正的接线在引擎侧(Tangu ≥ 2.8.1 本轮:delegate 装载具名 agent 技能面 + 桌面 ASR 桥 `transcribe_audio`)。老引擎装上本包也不坏——委派入口只是不出现,照旧引导去工作台。
- **无字幕视频(小红书/抖音常见)自动接力语音识别**:委派路径里 agent 拿到 `needs_asr` 后直接调桌面桥转写,不再中断;桌面 App 没在跑则如实告知。**工作台自己的接力流程一字未动**——技能里写明「调用方声明接力时,即使看得到桥工具也不调」,进度条与时间戳仍由工作台自己管。
- 委派产出的笔记落 `videos/`,**不进工作台侧栏**(那个索引只记工作台自己分析的条目,设计如此);要合流是后续的状态镜像议题。
- 传播说明:引擎同轮修了「agent 技能播种一次永不覆盖」——从本包起,`agents/bluebird/skills/` 里**用户没改过的副本会随包更新**,改过的(含更早无指纹的老副本)保护并在引擎日志里报出来。

## 1.7.0 — 2026-08-21

**音乐剪藏**:青鸟现在收得下一首歌。贴一条网易云 / QQ 音乐 / Apple Music 的单曲链接,出一张音乐收藏卡 —— 歌名、封面、歌手、专辑、发行日、时长、链接、**带时间戳的歌词**、**热评**,自动存进笔记库,和视频总结躺在同一个收藏夹里。

- **不下音频、不走语音识别**。歌词是现成的 ground truth,官方接口直接给;拿 ASR 去转唱歌又慢又错,而且三家的音源都有版权闸(QQ 要登录 cookie、Apple Music 是 FairPlay DRM)。绕开音频这条路,三家反而**全都不需要凭据**了。
- 新脚本 `scripts/music_meta.py`(随「青鸟视频分析」技能分发,纯标准库无依赖):一次拿全元数据 + LRC 歌词 + 专辑简介 + 热评。网易云 3 发请求、QQ 3 发、Apple Music 1 发(公开的 iTunes Lookup)。
- **Apple Music 只有元数据** —— 苹果没有公开的歌词/评论接口,技能里写死了「如实少这两节,不许拿先验知识补」。同理专辑简介经常是空的,空就整节省掉:收藏卡三个月后被人当事实读,编的和真的长得一模一样。
- 歌词落进 `segments`(和字幕同一个字段),所以详情页的面板、导出、问答**一行代码都没改**就接住了;右栏第二个标签在音乐条目上显示「歌词」而不是「字幕」。
- LRC 小数位按十进制小数读(`.5`=0.5s / `.93`=0.93s / `.930`=0.93s),`end` 取下一行的起点 —— LRC 本身只有起点;`[ti:][ar:]` 这类头部标签不是歌词,丢掉。三家时长单位不同(网易/苹果毫秒、QQ 秒),脚本里统一归秒,否则一首歌会渲染成 58 小时。
- 网易云的专辑简介/发行日改从 `song/detail` 里的 album 对象取,**不再打 `/api/album/`** —— 那一发经常被风控挡(code -462)。QQ 热评在 `hot_comment`(带下划线)不是 `comment`,评论里的 `[em]e401236[/em]` 表情码剥掉,剥空的纯表情评论不入卡。
- **修:掐掉总结正文里的铺垫句**。提示词写了「不要寒暄」,模型照样常起一句「我先按技能抓取…随后生成总结」——那句会**原样存进用户的笔记**(08-22 真机实跑里就写了一句;更早一条笔记的文件名干脆变成了「我先按技能要求抓取视频字幕;若视频无字幕…」)。改成落盘前掐掉首个标题之前的内容;只在**确有标题**时裁(整篇无标题=散文,裁了会吃掉正文),裁掉的部分若含列表/引用/代码/图片则说明那是正文不是铺垫,不动。
- **⚠️修:技能定位脚本的配方会拿到别的家目录里的旧副本**。旧写法是 `find ~/.forsion ~/.forsion-dev ~/.tangu -path '*bluebird*/scripts/transcribe.py' | head -1` —— 同一个脚本在 prod 家 / dev 家 / 插件包里各有一份,这条命令按 find 的目录读取顺序随机挑,而 `~/.forsion` 排在最前。结果:装到 dev 的新脚本被 prod 家里 8-19 的旧副本**静默遮蔽**,图文帖一直报 `No video formats found`,`--save-to` 被当多余参数忽略。改成先认 `$TANGU_HOME`(桌面 spawn 托管后端时显式传的 `<家>/tangu`,即**运行中**那个家,实测在其中唯一命中),没有才广搜兜底;`music_meta.py` 的定位同改 —— 它今天能用纯属侥幸(新文件名,prod 里没有,find 只可能命中新副本),等 prod 装上 1.7 就会犯同一个病。
  - 这个坑最阴的地方:**技能正文和脚本用的是两套不同的解析机制** —— `use_skill` 走引擎注册表(=运行中的家,拿到的是新 SKILL.md),脚本走模型在 shell 里跑的 `find`(跨家,拿到旧的)。于是现场是「新技能 + 旧脚本」,看日志会以为部署没生效,查文件又发现明明是新的。
  - **仪器**:`install.sh` 现在①自动把技能同步进引擎已播种的那份副本(此前要手动 cp,漏一次就跑旧脚本);②装完扫其它家目录,把每一份影子副本连同 mtime **逐行报出来**。这条要是早有,这个 bug 活不过第一轮。
- **⚠️修:`probe_opts` 缺 `ignore_no_formats_error: True`**。图文帖没有流,不加这个 flag yt-dlp 直接抛 `No video formats found`;加上则退成 warning 并照常回 info(缩略图/正文/时长都在)。web 版 `xiaohongshu_extractor.py` 一直有这个 flag,原生化时漏了。顺带补一道闸:有了这个 flag,「有时长却没有任何流」(地区限制/已删/需登录)也会回 info 而不是抛 —— 显式拦下并给人话错误,别让它掉进下音频那条路吐 ffmpeg 报错。
- **素材落库存档(新设置「存原始素材」,默认开)**。此前笔记里引的都是平台外链,CDN 一过期整篇剪藏就只剩文字。现在图文帖的图片、视频的原始音频会一并下载进 `{收藏夹}/assets/`,笔记里用 `![[文件名]]` 引本地文件 —— 宿主内嵌渲染:图直接显示,音频/视频出**带 seek 的播放器**。删笔记时宿主的附件回收(`assetRefs`)也认这种引用,生命周期是白捡的。
  - 通路:`ctx.app.vaultRoot()` 拿库的绝对路径 → 插件拼出 `--save-to "<绝对目录>"` 交给 agent → agent 原样传给 `transcribe.py`(脚本跑在真实文件系统上,vault 相对路径喂不进去 —— 这正是 `vaultRoot()` 契约里写明的用途)。**渲染进程自己下不了**:那些 CDN 没有 CORS 头,`fetch` 读不到字节。
  - **存的是原始压缩音频,不是那份 16k 单声道 WAV**。`keepvideo: True` 让转码后原件留下,WAV 继续喂语音识别 —— 不然一小时的视频要往库里塞 100MB+ 的降质音频。实测一条 5 秒样本:`audio.wav` 180KB(给 ASR)+ `audio.mp4` 2.7MB(存档),挑档逻辑取「非 wav 的那份」。
  - 图片扩展名**优先信 Content-Type** 再退 URL 后缀(小红书的图 URL 常常压根没有后缀,而扩展名决定宿主认不认它是图);单张 20MB 上限;**一张挂掉只跳过那一张**,不拖垮整条(实测混一个坏 URL 进去,另外两张照常落盘)。文件名 `bluebird-<id>-NN.ext`,`id` 来自 yt-dlp 所以先做字符白名单 —— 一个 `/` 就是一次目录穿越。
  - 关掉开关 / 云端库 / 没开库 → 不传 `--save-to`,退回外链,笔记照样成立。⚠️默认开意味着宿主在「值=默认」时**把键删掉**,所以判据是 `!== 'false'` 而不是 `=== 'true'`(写反了就是默认关,check.mjs 有负向验过的断言钉着)。
- **补上小红书图文帖**。此前图文笔记(没有音轨那种)在插件里是**直接失败**的:`transcribe.py` 抓不到字幕就去下音频,而图文帖没有流,yt-dlp 要么抛「no video formats」要么给一个下不动的 info。现在多了 `source:"image_text"` 一档 —— 图 + 正文就是全部内容,不下音频、不走 ASR。
  - 判据照搬同目录里 `xiaohongshu_extractor.py` 的实战配方:`duration == 0` **且**确有图或正文(光看 duration 会把「元数据缺时长的视频」误判成图文帖,静默交一份空卡),外加 `"no video formats"` / `"unable to extract"` 的异常兜底 —— 而且**探测和下音频两处都兜**,时长闸没拦住的帖子会在下音频时现形,不至于硬报错。
  - 图片按 CDN 变换后缀去重(yt-dlp 对同一张图会回 `urlDefault` 和 `urlPre` 两条),**URL 原样保留查询串**(小红书的图靠它取);`meta.thumbnail` 为空时退回第一张图,侧栏和详情的封面位照常有东西显。
  - 插件的 markdown 渲染器补了**独占一行的 `![](https://…)`** → `<img>`(非 https 一律不渲染,和宿主 CSP `img-src` 同一档)。⚠️ ponytail:只认独占一行的图,段落中间的行内图不管 —— 图文卡不会那么写,真需要再动 `inline()` 那串七个捕获组的正则。
  - ponytail:图是**外链**不是落库存档。CDN 过期或防盗链就会失效;要真正存下来得加二进制写盘那条路。
- **顺手修:「打开笔记」不再甩给系统默认程序**。青鸟写的是裸 `.md`,而宿主 `ctx.app.openFile` 只认插件注册过的后缀与内置那几类(`.excalidraw.md`/`.mindmap.md`/`.db`/`.pdf`/图片/`.html`),裸 `.md` 会回落到 `openVaultFile()` —— 于是笔记在 TextEdit 里打开,而不是在 Amadeus 里用 v4 渲染。裸 `.md` 一律改走 `ctx.app.loadPage`(两处调用点收进 `openNotePath()` 门面)。这是 08-21 那轮插件评审定过案的生态级坑,当时逐处裁决修了 readflow / worklog / gardener,**青鸟被漏了**。⚠️方向反了同样是事故:`loadPage` 吃到插件文件类型会把它当普通笔记导进 v3 = 毁档,所以门面只喂青鸟自己写的裸 .md;且 `loadPage` 对不存在的路径会凭空造空白页,只在 `saveEntry` 成功之后调用。check.mjs 的断言**钉的是「走了 loadPage」**(退回 openFile 会报红,负向测试验过)——08-21 那轮有三条断言正是把 bug 钉成了期望值。
- 仪器:`music_meta.py --selftest`(URL 解析 + LRC 解析 + 表情码剥离,不联网)已接进 `verify.mjs` 的 Python 段;`check.mjs` 增音乐三家的识别/不内嵌/进输入框断言。顺手补了 verify 的「疑似编造工具名」守卫 —— 它会把随技能分发的脚本文件名(`music_meta.py`)误判成编造的工具名。

## 1.6.0 — 2026-08-15

新增**「青鸟链接收藏」技能**:此前青鸟只在自己的工作台里收视频,普通链接(文章、文档、论文、帖子)得自己复制粘贴进笔记。现在在**任意** Tangu 对话里丢一条链接说「存一下」,就会抓正文、写成结构化笔记、存进 Amadeus 笔记库的 `Links/{日期}-{标题}.md`。

- **放在 bundle 级 `skills/`(不是 agent 级)**,所以对所有 agent 可见 —— 这正是「在日常对话里随手收藏」需要的作用域;agent 级技能只有「青鸟收藏夹」这一个 agent 看得到。
- **视频链接不抢活**:视频要转录(yt-dlp + 宿主语音识别),那条管线只在工作台里有队列与进度,技能会把用户引到工作台;只有它自己就是青鸟 agent(技能表里有「青鸟视频分析」)时才就地接手。
- **插件设置新增「增强自动模式」开关**(默认关):打开后,在对话里**单独**丢一条链接、语境没有歧义时不再问一句,直接抓正文入库。开关只翻转「裸链接要不要先问」这一个分支 —— 编码提问里的仓库链接、日志里的 URL 在两种模式下都一样不碰。
  - ⚠️实现上有一道进程墙:设置值住在**渲染进程的 localStorage**,读它的技能跑在**引擎进程**里,两边只有 vault 够得着。所以插件把开关镜像成 `<vault>/.bluebird/link-mode.json`,技能在「要开口问之前」读一次(仅本机 vault;云 vault 无插件=恒默认模式)。
  - 宿主的设置行直接写 localStorage 且不回调插件(既定语义「插件在使用处自行读取——轮询型插件下一轮生效」,同文档内 storage 事件也不触发),所以镜像走 **30s 轮询**,值没变不落盘;缓存的是 `(vaultRoot, 值)` 二元组 —— 只比值的话**切库之后新库里不会有这个文件**,UI 显示开着、技能却当默认模式。
- **按意图触发,不按「出现了 URL」触发**:编码提问里的仓库链接、粘贴日志里的 URL、让你去登录/下载的地址一律不入库;意图不明就问一句再动手。全自动 agent + 过于积极的技能 = 笔记库变垃圾场。
- **抓不到就说抓不到**:付费墙/登录墙/纯 JS 页面 `web_fetch` 拿不到正文时,如实报告并给出下一步(用户直接贴正文、或走浏览器工具),绝不靠标题和先验编一篇总结。
- 落盘走宿主 Amadeus 指引段(本机 vault = 普通文件工具;云 vault = `amadeus_write_note`),不写死单一模式;写前用 `amadeus_list_notes` 查重,同一链接追加而不是再开一篇。这些笔记是库里的普通 Markdown,**不会**出现在青鸟侧栏(那份列表由插件自己的索引驱动),技能也不去碰那个索引。
- `verify.mjs` 的技能契约段扩到两处作用域(bundle 级 + agent 级)同一套断言,`TOOLS` 白名单补上 `amadeus_*` 三个笔记工具;`check.mjs` 增设置项从 2 → 3 与镜像文件断言(翻开写 true / 关掉回写 false / 值没变不重复落盘)。

## 1.5.1 — 2026-08-14

双语改造的收尾:1.5.0 让界面会换语言了,这一版让「换语言」不再有副作用。

- **切语言不再抹掉正在编辑的内容**。1.5.0 的重画是整树重建、不保现场:去设置里把界面切成英文再回来,刚粘的链接、刚选的模板/详细度全没了,详情页里**整段 AI 问答记录**也一起没了(那些气泡只活在 DOM 里,没有任何 state 备份,抹掉就是真丢)。现在重建前快照、重建后原样搬回,连还没发出去的那句提问都留着。快照只做在语言重画这条路径上——「返回」按钮走的还是重置语义。
- **队列里已有的条目跟着换语言**。此前队列项存的是**渲染好的字符串**,入队那一刻是什么语言就永远是什么语言:英文界面里会看见一行 `Failed / 请先登录 Forsion / Remove`,而且永远不会再变(错误项不会再有引擎事件来刷新)。现在存的是词表键(`progressKey`/`errKey`),渲染时才落地成当前语言;引擎回的原始错误没有译文,照旧原样显示。
- **设置项标签也就地换语言**。宿主的 `registerSetting` 是同 key 覆盖(不是追加),所以切语言时重注册一次就够,顺序也不变。1.5.0 把它和命令面板/视图标签一起写进「已知缺口」是写错了 —— 缺口现在收窄到后两者,那两处宿主确实是直接追加不去重,重注册会长出重复项。
- **打开已存收藏时垫给新会话的那条字幕上下文补上输出语言约束**。此前是纯中文指令且没带 `respondIn()`:英文界面下打开旧收藏,模型先回一句中文,这轮中文对话进了会话历史,会把后续问答一路带回中文。
- 英文文案小修:1 条字幕不再写成 `1 segments`(单复数分键,中文侧两键同形);全角 `＋` 在英文侧换半角(拉丁文本里会撑出一格);字数横幅 `Length {n}` → `{n} characters`;「重新总结」浮层标题缩短 —— 那行是 `text-transform:uppercase`,英文整句大写塞不进 230px 的浮层会折行,中文不受影响所以只在英文侧难看。
- 自检脚本补上此前两道门禁都不覆盖的洞:切语言的现场搬运(断言 QA 节点的**同一性**,不是内容相等)、**已存在的**队列项跟着换语言、`repaint()` 真的调了快照/回填、`dispose()` 真的退掉语言订阅。mock ctx 补齐宿主形状:`subscribeLocale`、状态栏 `update()` 句柄、设置同 key 覆盖 —— 此前 mock 里根本没有 `subscribeLocale`,那几行退订代码从未被执行过。

## 1.5.0 — 2026-08-14

- **界面中英双语**:跟上宿主 UI 的语言设置。插件自带一份词表(中英两侧键集合完全相等,自检脚本会验),所有界面文案——侧栏、首页、分析队列、进度阶段、详情页、导出菜单、右键菜单、错误提示——都按当前语言渲染。日期按语言格式化(`zh-CN` / `en-US`)。
- **切语言即时生效**:插件订阅了宿主的语言广播(`ctx.subscribeLocale`),两个视图都会原地重画,**不需要关掉重开**;运行中的分析队列不受影响,只是换一套字。状态栏图标也就地更新。
- **用户数据一律不翻**:笔记正文、标签、文件夹名、模板值、落盘的日期与索引字段都不随语言变——切成英文不会像换了个数据目录。发给模型的指令段追加一句输出语言约束,所以英文界面下拿到的是英文总结与英文问答。
- **已知缺口**:命令面板、视图标签页、设置项这些**宿主贡献点的标题**是注册时的单字符串,宿主不做运行时重解析——切语言后它们要等重启才更新(不为它做重注册,那会打断正在跑的队列与已打开的视图)。
- manifest 补 `nameEn` / `descriptionEn` / `onboarding.en`;自检脚本新增双语断言(词表键集合相等、英文侧无残留中文、占位符两侧对齐、切 en 后渲染层真的吐英文、切回 zh 中文原样还在)。
- 顺手修:文件夹名此前经 `innerHTML` 插值(用户输入),改为 `textContent` 拼装;「移动到…」输入框的标题同理。

## 1.4.1 — 2026-08-04

- **Bilibili 视频可以内嵌播放了**(此前只有 YouTube 能放,B 站永远是占位图):照原版接 `player.bilibili.com/player.html?bvid=…&page=1&high_quality=1`,配套桌面宿主 CSP `frame-src` 放行该域(`Forsion-Genesis/desktop/frontend/index.html`,**需要本次或之后构建的桌面**;旧安装版 CSP 未放行会显示黑框)。
- **点时间戳即跳即播**:`[MM:SS]`/章节/字幕行点击后,YouTube 带 `&start=T&autoplay=1`、Bilibili 带 `&t=T&autoplay=1`;首次载入仍不自动播放。

## 1.4.0 — 2026-08-04

对齐原版青鸟收藏夹(apps/Bluebird-Folder)的逻辑与显示,四块大修:

- **分析队列(运行列表)**:照原版 analysis-queue-context 同构 —— 五态 `pending/parsing/transcribing/completed/error`、串行 FIFO、每项显示状态图标/标题/阶段文案/百分比/进度条/错误行,动作「查看 / 移除 / 清除已完成」;比原版多一个「取消」。队列在模块级:连贴多条链接排队跑,切走或关掉视图分析照常进行、照常自动落盘。
- **进度显示**:细粒度阶段文案(提交任务→排队中→准备中→抓取字幕/转录中→整理转录→生成总结中→保存记录→完成,全部来自引擎真事件)+ 五段步骤路标(✓ 已过/高亮当前)+ 逐秒耗时;直播页保留流式正文(原版没有的)。
- **历史列表**:平台官方 favicon 图标(失败退回文字徽标)、日期(今天)·时长·作者信息行、**拖拽历史项进文件夹归档**(右键「移动到…」保留)。
- **结果显示**:字数横幅(达标/偏少/偏多 + 目标区间 + 档位,照原版三档区间)、章节条(可点跳转,原版只入库不渲染这里补上)、字幕段显示起止时间与总条数、「生成于」脚注、标签页提示行、导出菜单新增 JSON;**不能内嵌的平台(如 Bilibili)显示视频封面**(转录脚本 meta 新增 thumbnail);「重新总结」弹层可改模板与档位后重新排队。
- **修「打开插件看不到工作文件夹」**:此前只有第一次分析成功才建夹;现在打开任一视图即落盘索引文件,「青鸟收藏夹」文件夹立刻出现在库树。
- 顺手修:详情页标题/元信息此前经 innerHTML 插值(模型可控字符串),改为 textContent 注入。

## 1.3.0 — 2026-08-03

- **分析完自动保存**:总结产出即写成 Markdown 笔记落进工作文件夹,不再需要手动点「存入收藏夹」;该按钮保存后变为「打开笔记」。自动保存失败只提醒、不打断浏览。
- **存储位置改用宿主标准「工作文件夹」**:即每个插件在设置页自动获得的那条设置(默认=插件名「青鸟收藏夹」)。1.2.x 自定义过 saveFolder 的自动迁移;旧默认夹 videos/ 里的老收藏读端兜底仍可见,下次保存时索引整份迁入新文件夹。老宿主(无 workFolder API)行为不变,仍存 videos/。

## 1.2.0 — 2026-07-26

- **语音识别改用 Forsion 自己的**:无字幕视频的转写不再需要单独的 ASR key。脚本只负责把音频抠成 16kHz 单声道 WAV,转写交给「设置 → 语音」里已经选好的那条链路(本地 SenseVoice 离线模型 / 自带 key 的 provider / Forsion 云)。原来的 `QWEN3_ASR_API_KEY` 及 DashScope 那条平行链路整条删除。
- 语音识别按需返回**分段时间戳**,所以无字幕的视频现在也有字幕面板、正文里的 `[MM:SS]` 也能点着跳播放器(该识别通道给不了时间戳时就只出纯文本,不编时间点)。
- 新增**分析进度条**:阶段来自引擎真事件(排队 → 准备 → 抓取字幕/转录 → 语音识别 → 生成总结),失败时进度条停在出错的那一步并转红,而不是整条消失。
- 按钮配色改按宿主的三档来(默认=卡片底、主按钮=强调色、ghost=透明),标签页与用户气泡改用淡染。此前每个按钮都是实心强调色,在任何配色下都过于抢眼。

## 1.1.1 — 2026-07-25

- 修:深浅色下按钮文字看不清。实心按钮/标签页/问答气泡原先写死白字,而 LCL 的 `--accent` 在 cream 暗色是纸白(#f8f7f6)、lovable 暗色是米白——白字压白底,对比度 1.02:1 等于全瞎。现在一律吃宿主的 `--on-accent`(宿主没给才按对比度自选黑白)。
- 修:右键菜单、导出菜单、输入弹窗挂在裸 `<body>` 上,拿不到插件的 CSS 变量,导致底色透明、按钮白字飘在页面上。改为挂进插件自己的浮层容器,主题变量与宿主深浅一并继承。
- 主题改为直接消费宿主 token(`--bg`/`--bg-card`/`--text-*`/`--border`/`--accent-hover`/`--accent-light`/`--danger`),缺哪个才回退到从计算样式派生;强调色当前景用时按对比度校正,失败提示改用 `--danger`。
- 视图声明 `color-scheme`,原生下拉框弹层与滚动条跟随深浅。

## 1.1.0 — 2026-07-24

- 改为**捆绑包(bundle)单目录发行**:manifest 在根,Agent(含「青鸟视频分析」技能)与 Space 内嵌在 `agents/`、`spaces/`。整包装进 `~/.forsion/plugins/bluebird/` 一处即可——引擎自动播种 Agent、桌面自动汇入 Space,不再需要手动铺三处。
- onboarding 去掉「装配套」步骤与 recommends:配套已内嵌,随包就位。

## 1.0.0 — 2026-07-24

- 首发。Bluebird Folder 视频分析应用的 Forsion 原生化:工作台 LCL 视图。
- 贴 Bilibili / YouTube / 抖音 / 小红书 链接 → 驱动本机「青鸟收藏夹」Tangu Agent 抓字幕(yt-dlp,无字幕走 Qwen3-ASR)并产出结构化 Markdown 总结。
- 10 套总结模板(通用/学术/访谈/播客/会议/新闻/教程/Vlog/旅行/测评)。
- 一键「保存到笔记」:总结写入 Amadeus 笔记库(默认 `videos/{日期}-{标题}.md`)。
- 安全:视图内 Markdown 走自建 DOM 渲染器(不 innerHTML 不可信内容),防转录/总结里的 HTML 注入。
