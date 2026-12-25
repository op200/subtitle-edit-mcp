# subtitle-edit-mcp

[English](README.md) | **简体中文**

一个基于 Node.js 的 [Model Context Protocol](https://modelcontextprotocol.io) 服务，通过 Streamable HTTP 让 AI Agent 列目录、读取、查询、渲染预览并安全编辑字幕文件。

## 主要特性

- **ASS 与 SRT 支持**：统一 `SubtitleDocument` 模型；ASS 支持 23 字段样式、10 字段事件、旧版 `Marked` / `Effects` / `Actor` 格式别名、字体/图形附件与未知段；SRT cue 映射为 dialogue 事件，写入时序号按最终顺序 `1..N` 连续重排，并共用警告机制。
- **编码保留**：识别带或不带 BOM 的 UTF-8 / UTF-16，对无 BOM 文件给出 `ENCODING_NO_BOM` 警告；覆写时保持原编码、BOM 与换行符。
- **安全写入**：基于 `expectedRevision`（原始字节 SHA-256）的全量文档写入、最小行级改写、可选 `.bak` 备份、只读模式与工作区路径沙箱。
- **结构化查询**：JSON AST 过滤（`and` / `or` / `not` 与谓词）、线性时间 `matches` 正则引擎（无回溯）、字段投影、排序与分页，不接受 SQL 文本。
- **预览渲染**：在无头 Chrome/Chromium 中通过 [`jassub`](https://github.com/ThaUnknown/jassub) 渲染 ASS 与 SRT 画面（SRT 在内存中转换为临时 ASS 脚本），支持 `full`、`background`（none / color / image / video）与 `subtitles` 三档模式，输出支持 `inline` 内联或签名 URL 的 `file` 交付。
- **脚本沙箱**：`run_script` 在隔离子进程中执行单个 JavaScript 函数表达式，提供受限 `ctx` 以及超时、内存、调用次数与输入输出大小限制。
- **内置帮助与多语言**：MCP `help` 工具、`GET /help` 与 CLI `help` 命令均可用，支持 `en`、`zh-Hans-CN`、`zh-Hant-TW`、`ja`、`ko`、`fr`、`de`、`es`、`pt`、`ru`。

## 环境要求

- Node.js `>=26.10.0`
- Chrome 或 Chromium —— 仅在调用 `render_preview`（或 `ctx.renderPreview`）时需要；首次渲染时才懒探测，也可在请求中传入绝对路径 `browserPath`。

## 安装

```bash
npm install -g subtitle-edit-mcp
# 或直接运行
npx subtitle-edit-mcp --version
```

## 使用方式

### 转发到 Aegisub Web

```bash
subtitle-edit-mcp relay --port 7801
```

从源码运行时先执行 `pnpm build`，再执行 `node dist/main.js relay`。默认监听 `127.0.0.1:7801`，无需 `--root`。启动成功后，终端会打印下面格式的一行内容。`<code>` 的位置是本次启动生成的 22 位临时配对码。

```text
aegisub-mcp ws://127.0.0.1:7801/ws <code>
```

1. 从终端复制以 `aegisub-mcp` 开头的整行内容。在 Aegisub Web 的 AI Agent 按钮旁点击插头，粘贴到 MCP 侧栏的“一行参数填写”中，网页会自动连接。
2. 将外部 Agent 的 HTTP MCP 地址设为 `http://127.0.0.1:7801/mcp`。客户端配置示例见下文。若客户端已缓存空清单，请在网页连接后刷新工具或重新连接。

请妥善保管配对信息。配对码在本次转发服务运行期间有效，重启服务后需重新复制。

`relay` 只转发已连接页面的工具，`serve` 只操作服务器上的字幕文件。两者可使用不同端口同时运行。每个转发服务同时接受一个编辑器。关闭侧栏仍保持连接，点击“断开连接”或刷新页面结束会话。

**只将连接开放给可信客户端。** 外部 Agent 具有内置 Agent 的完整权限，包括执行页面 JavaScript、访问虚拟文件、修改字幕和运行 Lua。默认回环监听下，本机程序可直接调用工具。

- 建议用 `--token <随机令牌>` 启用 HTTP 认证。仅在外部 MCP 客户端设置 `Authorization: Bearer <随机令牌>`。服务不会打印这个令牌。启用后，网页必须使用终端输出的整行配对信息连接。
- 未设置 `--token` 时，来自本地回环地址及 `https://op200.github.io` 的编辑器也可以直接输入 `127.0.0.1:7801` 连接。其他来源需使用配对信息。显式提供错误配对码时，服务会拒绝连接。
- 监听非回环地址时必须设置 `--token`。监听 `0.0.0.0` 或 `::` 时，终端输出适合同机连接的回环地址。跨网络连接时，请用可信反向代理提供 HTTPS 和 WSS，将配对信息中的地址换成代理的 `wss://` 地址，并为外部 Agent 配置 HTTPS 地址。

#### 转发接口

| 端点 | 行为 |
| --- | --- |
| `POST /mcp` | 支持本项目的 `2026-07-28` 请求格式和使用 `initialize` 的 `2025-11-25`、`2025-06-18`、`2025-03-26` 客户端。`tools/list` 直接返回浏览器注册的工具，断线时为空。`tools/call` 接受原始工具名和参数。 |
| `GET /healthz` | 返回 `status`、`name`、`version`、`connected`、`toolCount`，不含文档或令牌。 |
| `WS /ws` | 浏览器主动连接，在 10 秒内提交 `hello`。首条消息的 `token` 字段传入临时配对码，仅输入地址连接时省略此字段。服务端确认 `ready` 后才转发调用。 |

例如，先用 `read_selection` 取得当前行 ID，再调用 `edit_subtitles`，传入 `{"commands":[{"type":"updateCue","id":"<行 ID>","patch":{"text":"新字幕"}}]}`。编辑和撤销都在当前页面完成。只有 `subagent` 需要本地模型配置。`ask_user` 会在 MCP 侧栏等待回答。

转发模式下，`help({topic:"tool:edit_subtitles"})` 查网页工具，`help({topic:"video/play"})` 查命令。`help({search:"关键词"})` 搜文档，`list_commands({query:"play"})` 搜命令，翻页将 `nextOffset` 传给 `offset`。

WebSocket v1 使用 JSON 文本消息。以下示例仅展示一个工具，实际列表由网页从内置 Agent 工具表生成。

```jsonl
{"type":"hello","version":1,"token":"<code>","tools":[{"name":"read_selection","description":"读取选区","inputSchema":{"type":"object"},"annotations":{"readOnlyHint":true}}]}
{"type":"ready"}
{"type":"call","id":"1","name":"read_selection","arguments":{}}
{"type":"result","id":"1","content":[{"type":"text","text":"{}"}]}
```

`result` 可带 `isError: true`，图片和音频使用对应 MCP 内容块，视频使用内嵌 `resource`。浏览器按顺序执行请求。

只有客户端中断原 HTTP POST 请求或调用超过 5 分钟时，转发服务才会向浏览器发送 `{"type":"cancel","id":"1"}`。单独发送 `notifications/cancelled` 不会取消调用。每次调用使用独立的转发 ID，断线不会重放。已执行的操作无法自动回滚，重试前请先核对编辑器。

关闭码 `4400` 表示协议错误，`4401` 表示配对码缺失或错误，`4403` 表示来源或主机不允许，`4409` 表示已有编辑器连接。

### 字幕文件服务

指定字幕工作区根目录启动服务：

```bash
subtitle-edit-mcp serve --root /path/to/subtitles --port 7801
```

HTTP 端点：

| 端点 | 说明 |
| --- | --- |
| `POST /mcp` | 无状态 Streamable HTTP MCP 端点（协议 `2026-07-28`） |
| `GET /help` | 帮助内容，默认 JSON；`Accept: text/markdown` 返回 Markdown |
| `GET /renders/{id}` | 带签名与过期时间的渲染产物下载 |
| `GET /healthz` | 健康检查 |

将 MCP 客户端指向 `http://127.0.0.1:7801/mcp`，例如：

```json
{
  "mcpServers": {
    "subtitle-edit-mcp": {
      "type": "http",
      "url": "http://127.0.0.1:7801/mcp"
    }
  }
}
```

> 默认绑定 `127.0.0.1`。绑定到非回环地址时必须提供 `--token`，之后 `/mcp` 与 `/help` 需要 `Authorization: Bearer <token>`。

### CLI

```text
subtitle-edit-mcp [serve] --root <dir> [options]
subtitle-edit-mcp relay [--host <host>] [--port <port>] [--token <token>] [--lang <locale>]
subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]
subtitle-edit-mcp --help | -h
subtitle-edit-mcp --version
```

常用选项：

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `--root <dir>` | 必填 | 工作区目录，所有字幕路径都被沙箱限制在其中 |
| `--host <host>` | `127.0.0.1` | 监听地址 |
| `--port <port>` | `7801` | 监听端口 |
| `--token <token>` | — | `/mcp` 与 `/help` 的 Bearer 令牌 |
| `--read-only` | 关闭 | 禁止 `write_subtitle` 修改文件 |
| `--backup` | 关闭 | 覆写前保存 `<file>.bak` |
| `--lang <locale>` | `en` | 默认响应语言 |
| `--no-render` | 关闭 | 省略 `render_preview`，且永不探测 Chrome |
| `--no-script` | 关闭 | 省略 `run_script` |
| `--max-events <n>` | `20000` | 单个文档最大事件数 |
| `--max-file-size <bytes>` | `67108864` | 单个字幕文件最大字节数 |

完整选项列表可运行 `subtitle-edit-mcp help options` 或调用 MCP `help` 工具查看。

### 文件服务的 MCP 工具

工具固定顺序：`help`、`list_subtitles`、`read_subtitle`、`query_events`、`render_preview`、`write_subtitle`、`run_script`。

| 工具 | 用途 |
| --- | --- |
| `help` | 按主题获取帮助：`overview`、`workflow`、`tools`、`tool:<name>`、`options`、`option:<name>`、`query`、`render`、`script`、`encoding`、`errors`、`i18n`、`concepts` |
| `list_subtitles` | 列出工作区内的 `.ass` 与 `.srt` 文件 |
| `read_subtitle` | 解析 ASS 或 SRT 文件为结构化文档（样式、事件、附件、未知段、警告、revision） |
| `query_events` | 通过 JSON AST 过滤、投影、排序并分页事件 |
| `render_preview` | 在 `timestampMs` 处用 `jassub` 渲染画面（`full` / `background` / `subtitles`） |
| `write_subtitle` | 基于 `expectedRevision` 全量写入并使用最小行级差异；`create: true` 创建 UTF-8 BOM + LF 新文件 |
| `run_script` | 在沙箱中运行单个函数表达式，`ctx` 提供 `help`、`listSubtitles`、`readSubtitle`、`queryEvents`、`renderPreview`、`writeSubtitle` |

所有工具都接受可选参数 `lang`；建议 Agent 尽量传入对话语言。响应包含 `Content-Language` 响应头，工具错误以结构化 `{ code, message, details }` 返回，其中 `details.help` 指向相关帮助主题。

## 文档

- MCP 帮助面向 AI，默认精简。`help({})` 返回短导航，`help({topic:"overview"})` 返回完整索引，`help({topic:"tool:query_events",section:"input"})` 返回输入 Schema。`section` 还可选 `summary`、`output`、`errors`、`examples` 和 `all`。
- `help` 同时在 `structuredContent` 和一个紧凑 JSON 文本块提供相同结果。客户端只需读取一份。`arguments` 非对象时返回 JSON-RPC `-32602`，主题或参数值无效时返回 `isError: true`。
- English: [README.md](README.md)

## 许可证

[AGPL-3.0-or-later](LICENSE)
