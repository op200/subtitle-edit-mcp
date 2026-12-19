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

### MCP 工具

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

- 完整 API 规范：[docs/API.md](docs/API.md)
- English: [README.md](README.md)

## 许可证

[AGPL-3.0-or-later](LICENSE)
