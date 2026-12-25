# subtitle-edit-mcp

**English** | [简体中文](README.zh-Hans.md)

A Node.js [Model Context Protocol](https://modelcontextprotocol.io) server that lets AI agents list, read, query, render, and safely edit subtitle files over Streamable HTTP.

## Features

- **ASS and SRT support**: unified `SubtitleDocument` model; ASS 23-field styles, 10-field events, legacy `Marked` / `Effects` / `Actor` format aliases, font/graphic attachments, unknown sections; SRT cues mapped to dialogue events with sequential `1..N` renumbering on write and unified warnings.
- **Encoding preservation**: detects UTF-8 / UTF-16 with or without BOM, reports `ENCODING_NO_BOM` warnings, and preserves the original encoding, BOM, and line endings when overwriting.
- **Safe writes**: full-document writes with `expectedRevision` (SHA-256 of raw bytes), minimal line-level rewrites, optional `.bak` backups, read-only mode, and strict workspace path sandboxing.
- **Structured queries**: JSON AST filters (`and` / `or` / `not` plus predicates), a linear-time `matches` regex engine (no backtracking), field projection, sorting, and pagination. SQL text is not accepted.
- **Preview rendering**: ASS and SRT rendering with [`jassub`](https://github.com/ThaUnknown/jassub) in headless Chrome/Chromium (SRT is converted to a temporary ASS script in memory), supporting `full`, `background` (none / color / image / video), and `subtitles` modes with `inline` or signed-URL `file` delivery.
- **Sandboxed scripts**: `run_script` evaluates one JavaScript function expression in an isolated child process with a constrained `ctx` API and timeout / memory / call / size limits.
- **Built-in help & i18n**: help is available through the MCP `help` tool, `GET /help`, and the CLI `help` command, in `en`, `zh-Hans-CN`, `zh-Hant-TW`, `ja`, `ko`, `fr`, `de`, `es`, `pt`, and `ru`.

## Requirements

- Node.js `>=26.10.0`
- Chrome or Chromium — only needed when `render_preview` (or `ctx.renderPreview`) is used. The browser is detected lazily on first render, or you can pass an absolute `browserPath` per request.

## Install

```bash
npm install -g subtitle-edit-mcp
# or run directly
npx subtitle-edit-mcp --version
```

## Usage

### Control Aegisub Web

```bash
subtitle-edit-mcp relay --port 7801
```

From a checkout, run `pnpm build` and then `node dist/main.js relay`. After the server starts, the terminal prints a line in this format. Each launch generates a new 22-character pairing code in place of `<code>`.

```text
aegisub-mcp ws://127.0.0.1:7801/ws <code>
```

1. Copy the entire line starting with `aegisub-mcp` from your terminal. In Aegisub Web, click the plug beside AI Agent and paste the line into **One-line connection**. The editor connects automatically.
2. Configure your external MCP client with `http://127.0.0.1:7801/mcp` using the example below. Refresh its tools if it started before the editor connected.

Keep the pairing line private. It remains valid until the relay stops. After a restart, copy the new line. Closing the sidebar keeps the connection active. Use Disconnect or reload the page to end it.

The relay connects one editor at a time and needs no `--root`. It exposes the editor's own Agent tools, schemas, and undo history. Try `read_selection` before calling `edit_subtitles` with a returned cue ID. Only `subagent` requires a model configured in the editor. To also use the independent file server, start `serve` on a different port.

In relay mode, use `help({topic:"tool:edit_subtitles"})` for tool details or `help({topic:"video/play"})` for a command. Search docs with `help({search:"keyframe"})` and commands with `list_commands({query:"play"})`. Pass `nextOffset` as `offset` for the next page.

**Only connect trusted agents and relays.** Connected clients can execute JavaScript in the page, run Lua, edit subtitles and access virtual files. With the default loopback listener, local processes can call tools without authentication.

- Use `--token <secret>` to require `Authorization: Bearer <secret>` on HTTP MCP requests. Configure that secret only in your MCP client. The relay never prints it. When enabled, the browser must use the pairing line.
- Without `--token`, an editor served from loopback or `https://op200.github.io` can also connect by entering just `127.0.0.1:7801`. Other origins require the pairing line. An incorrect code always fails.
- Non-loopback listeners require `--token`. Wildcard listeners print a loopback address for use on the same computer. Across networks, use a trusted TLS reverse proxy and replace the URL in the line with its `wss://` endpoint. Use HTTPS for the MCP client.

| Relay endpoint | Behavior |
| --- | --- |
| `POST /mcp` | Accepts this project's `2026-07-28` envelope and `initialize` clients using `2025-11-25`, `2025-06-18` or `2025-03-26`. `tools/list` returns the connected editor's tools, or an empty list when disconnected. `tools/call` takes the original tool name and arguments. |
| `GET /healthz` | Reports `status`, `name`, `version`, `connected` and `toolCount`. |
| `WS /ws` | Within 10 seconds the browser sends `hello` with `version: 1`, `tools` and the startup pairing code in `token`. Omit `token` for a bare address. After `ready`, the relay sends `call` with a unique `id`, `name` and `arguments`. The editor replies with `result` carrying the same `id`, MCP `content` and optional `isError`. |

The editor executes calls in order. Images and audio use MCP content blocks. Video uses an embedded resource.

The relay sends `cancel` with the call ID to the browser only when the client aborts the original HTTP POST or the call times out after five minutes. Sending `notifications/cancelled` alone has no effect. Check the editor before retrying. Changes may already have been applied and the relay never replays calls.

WebSocket close codes include `4400` for invalid messages, `4401` for a missing or invalid pairing code, `4403` for a disallowed origin or host, and `4409` for an occupied editor connection.

### Serve subtitle files

Start the server with a workspace root:

```bash
subtitle-edit-mcp serve --root /path/to/subtitles --port 7801
```

HTTP endpoints:

| Endpoint | Description |
| --- | --- |
| `POST /mcp` | Stateless Streamable HTTP MCP endpoint (protocol `2026-07-28`) |
| `GET /help` | Help content as JSON, or Markdown with `Accept: text/markdown` |
| `GET /renders/{id}` | Signed, expiring render artifact download |
| `GET /healthz` | Health check |

Point an MCP client at `http://127.0.0.1:7801/mcp`, for example:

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

> The server binds to `127.0.0.1` by default. Binding to a non-loopback host requires `--token`, which enables `Authorization: Bearer <token>` for `/mcp` and `/help`.

### CLI

```text
subtitle-edit-mcp [serve] --root <dir> [options]
subtitle-edit-mcp relay [--host <host>] [--port <port>] [--token <token>] [--lang <locale>]
subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]
subtitle-edit-mcp --help | -h
subtitle-edit-mcp --version
```

Common options:

| Option | Default | Description |
| --- | --- | --- |
| `--root <dir>` | required | Workspace directory; all subtitle paths are sandboxed under it |
| `--host <host>` | `127.0.0.1` | Listen address |
| `--port <port>` | `7801` | Listen port |
| `--token <token>` | — | Bearer token for `/mcp` and `/help` |
| `--read-only` | off | Reject `write_subtitle` modifications |
| `--backup` | off | Save `<file>.bak` before overwriting |
| `--lang <locale>` | `en` | Default response language |
| `--no-render` | off | Omit `render_preview`; never probes for Chrome |
| `--no-script` | off | Omit `run_script` |
| `--max-events <n>` | `20000` | Maximum events per document |
| `--max-file-size <bytes>` | `67108864` | Maximum subtitle file size |

Run `subtitle-edit-mcp help options` or call the MCP `help` tool for the complete option list.

### File server MCP tools

Tools are always listed in this order: `help`, `list_subtitles`, `read_subtitle`, `query_events`, `render_preview`, `write_subtitle`, `run_script`.

| Tool | Purpose |
| --- | --- |
| `help` | Topic-based guidance: `overview`, `workflow`, `tools`, `tool:<name>`, `options`, `option:<name>`, `query`, `render`, `script`, `encoding`, `errors`, `i18n`, `concepts` |
| `list_subtitles` | List `.ass` and `.srt` files under the workspace |
| `read_subtitle` | Parse an ASS or SRT file into a structured document (styles, events, attachments, unknown sections, warnings, revision) |
| `query_events` | Filter, project, sort, and paginate events using a JSON AST |
| `render_preview` | Render a frame at `timestampMs` with `jassub` (`full` / `background` / `subtitles`) |
| `write_subtitle` | Full-document write with `expectedRevision` and minimal line diffs; `create: true` creates UTF-8 BOM + LF files |
| `run_script` | Run a single function expression in a sandbox with `ctx.{help,listSubtitles,readSubtitle,queryEvents,renderPreview,writeSubtitle}` |

All tools accept an optional `lang` argument; agents should pass the user's conversation language when possible. Responses include a `Content-Language` header, and tool errors are returned as structured `{ code, message, details }` payloads where `details.help` points to the relevant help topic.

## Documentation

- File server help keeps the default response short for AI clients. Use `help({})` for navigation, `help({topic:"overview"})` for the full index, and `help({topic:"tool:query_events",section:"input"})` for the input schema. Other sections include `summary`, `output`, `errors`, `examples` and `all`.
- `help` returns the same JSON in `structuredContent` and a single compact text block. Read either one. Non-object `arguments` return JSON-RPC `-32602`. Invalid topics or argument values return `isError: true`.
- 简体中文: [README.zh-Hans.md](README.zh-Hans.md)

## License

[AGPL-3.0-or-later](LICENSE)
