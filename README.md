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

### MCP tools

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

- Full API specification: [docs/API.md](docs/API.md)
- 简体中文: [README.zh-Hans.md](README.zh-Hans.md)

## License

[AGPL-3.0-or-later](LICENSE)
