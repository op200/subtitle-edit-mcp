export const en = {
  // Errors
  'error.INVALID_ARGUMENT': 'Invalid argument',
  'error.INVALID_DOCUMENT': 'Invalid subtitle document',
  'error.TOPIC_NOT_FOUND': 'Help topic not found',
  'error.QUERY_TOO_COMPLEX': 'Query exceeds complexity limits',
  'error.PATH_INVALID': 'Invalid path',
  'error.PATH_OUTSIDE_ROOT': 'Path is outside the allowed root directory',
  'error.NOT_FOUND': 'File or directory not found',
  'error.NOT_A_DIRECTORY': 'Path is not a directory',
  'error.ALREADY_EXISTS': 'File already exists',
  'error.UNSUPPORTED_FORMAT': 'Unsupported subtitle format',
  'error.UNSUPPORTED_ENCODING': 'Unsupported or undecodable text encoding',
  'error.UNSUPPORTED_EVENT_FORMAT': 'Unsupported event format',
  'error.TOO_MANY_EVENTS': 'Too many subtitle events',
  'error.FILE_TOO_LARGE': 'File exceeds the size limit',
  'error.PARSE_ERROR': 'Failed to parse subtitle file',
  'error.READ_FAILED': 'Failed to read the subtitle file',
  'error.REVISION_CONFLICT': 'File has been modified since it was read',
  'error.STYLE_IN_USE': 'Cannot delete a style that is still referenced by events',
  'error.READ_ONLY': 'Server is running in read-only mode',
  'error.SCRIPT_DISABLED': 'Script execution is disabled',
  'error.SCRIPT_ERROR': 'Script failed',
  'error.SCRIPT_ERROR.syntax': 'Script has a syntax error',
  'error.SCRIPT_ERROR.runtime': 'Script threw an uncaught error',
  'error.SCRIPT_ERROR.not_function': 'Script must evaluate to a function expression',
  'error.SCRIPT_ERROR.serialize': 'Script result is not JSON serializable',
  'error.SCRIPT_TIMEOUT': 'Script execution timed out',
  'error.SCRIPT_LIMIT_EXCEEDED': 'Script exceeded execution limits',
  'error.RENDER_DISABLED': 'Preview rendering is disabled',
  'error.RENDERER_UNAVAILABLE': 'No usable Chrome or Chromium browser is available',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'Unsupported background format',
  'error.BACKGROUND_DECODE_FAILED': 'Failed to decode the background image or video',
  'error.TIMESTAMP_OUT_OF_RANGE': 'Timestamp is out of range',
  'error.RENDER_FAILED': 'Preview rendering failed',
  'error.RENDER_TIMEOUT': 'Preview rendering timed out',
  'error.WRITE_FAILED': 'Failed to write the subtitle file',

  // Warnings
  'warn.ENCODING_NO_BOM': 'File has no byte order mark; assuming UTF-8',
  'warn.SKIPPED_STYLE_LINE': 'Skipped an invalid style line',
  'warn.SKIPPED_EVENT_LINE': 'Skipped an invalid event line',
  'warn.SKIPPED_SRT_BLOCK': 'Skipped an invalid SRT cue block',
  'warn.LEGACY_FORMAT_ALIAS': 'Event format uses legacy field aliases',
  'warn.DUPLICATE_STYLE': 'Duplicate style name',
  'warn.UNKNOWN_STYLE': 'Event references an undefined style',
  'warn.TIME_PRECISION_TRUNCATED': 'Millisecond precision was truncated to centiseconds',
  'warn.NO_ACTIVE_EVENTS': 'No dialogue event is active at this timestamp',
  'warn.INLINE_DOWNSCALED': 'Image was downscaled to {width}x{height} to fit the inline size limit',
  'warn.FONT_FALLBACK': 'Font "{font}" is unavailable; a fallback font was used',

  // Tool titles
  'tool.help.title': 'Help',
  'tool.list_subtitles.title': 'List subtitles',
  'tool.read_subtitle.title': 'Read subtitle',
  'tool.query_events.title': 'Query events',
  'tool.render_preview.title': 'Render preview',
  'tool.write_subtitle.title': 'Write subtitle',
  'tool.run_script.title': 'Run script',

  // Tool descriptions
  'tool.help.desc':
    'Query built-in help for tools, parameters, CLI options, query syntax, rendering, and sandbox usage. Call this first whenever anything is unclear.',
  'tool.list_subtitles.desc':
    'List ASS and SRT subtitle files under the root directory. If unsure about parameters, call help with topic "tool:list_subtitles".',
  'tool.read_subtitle.desc':
    'Read and parse a complete ASS or SRT subtitle document with its revision. If unsure about the result shape, call help with topic "tool:read_subtitle".',
  'tool.query_events.desc':
    'Query subtitle events with a structured JSON AST for keywords, field filters, time ranges, and logical operators. If unsure about fields or operators, call help with topic "query".',
  'tool.render_preview.desc':
    'Render a preview screenshot of an ASS or SRT subtitle at a timestamp with an optional color, image, or video background in full, background, or subtitles-only mode. If unsure about parameters or delivery, call help with topic "render".',
  'tool.write_subtitle.desc':
    'Write a complete subtitle document back to disk using expectedRevision concurrency control and minimal line rewrites. If unsure about fields or write semantics, call help with topic "tool:write_subtitle".',
  'tool.run_script.desc':
    'Run one JavaScript function in an isolated sandbox with a controlled ctx API for custom querying, processing, and writing. If unsure about the sandbox API or limits, call help with topic "script".',

  // Parameters
  'param.lang':
    'BCP 47 language tag for this call; recommended: pass the language of the user conversation, e.g. zh-Hans-CN.',
  'param.path': 'Subtitle path inside the root directory (POSIX style).',
  'param.directory': 'Directory inside the root directory (POSIX style).',
  'param.recursive': 'Whether to traverse directories recursively.',
  'param.limit': 'Maximum number of results.',
  'param.offset': 'Offset of the first returned row.',
  'param.includeTotal': 'Whether to return the total number of matched rows.',
  'param.topic': 'Help topic; defaults to overview.',
  'param.section': 'Section of the help content to return; defaults to all.',
  'param.select': 'Fields to project (at least one); path is always included.',
  'param.where': 'Query condition JSON AST; matches all events when omitted.',
  'param.orderBy': 'Sort order, up to 3 entries; defaults to path asc, sourceLine asc.',
  'param.document':
    'Complete subtitle document to write (schemaVersion 1 with scriptInfo, styles, and events; for SRT only events[].type, startMs, endMs, and text are used).',
  'param.expectedRevision': 'Revision of the file that was read; required when updating.',
  'param.create':
    'Set true to create a new file; fails if it already exists or the parent directory does not exist.',
  'param.timestampMs':
    'Render timestamp in milliseconds; selects active events and seeks video backgrounds.',
  'param.viewport': 'Output canvas size in pixels, width and height.',
  'param.mode':
    'Capture mode: full (background + subtitles), background (no subtitles), or subtitles (transparent background only).',
  'param.background': 'Background source: none, color, image, or video.',
  'param.browserPath':
    'Optional absolute path to a Chrome/Chromium executable for this render request only.',
  'param.format': 'Output image format: png, jpeg, or webp.',
  'param.quality': 'JPEG/WebP quality from 1 to 100; defaults to 90.',
  'param.delivery': 'Image delivery mode: auto, inline, or file.',
  'param.code': 'Single JavaScript function expression, e.g. (ctx, args) => result.',
  'param.args': 'JSON data passed to the script function.',
  'param.limits':
    'Execution limits that may only tighten the server limits; larger values are clamped to the server limit.',
  'param.pathQuery': 'Single-file query path; mutually exclusive with directory.',
  'param.directoryQuery': 'Directory query path; defaults to "."; mutually exclusive with path.',

  // CLI option descriptions
  'option.--root.desc': 'Root directory that bounds all file access; required for serve.',
  'option.--host.desc':
    'Listen address; defaults to 127.0.0.1; non-loopback addresses require --token.',
  'option.--port.desc': 'Listen port; defaults to 7801.',
  'option.--read-only.desc':
    'Allow only read, list, query, and render operations and reject writes.',
  'option.--token.desc': 'Require Authorization: Bearer <token> on every HTTP request.',
  'option.--backup.desc': 'Create a single .bak backup next to the file before overwriting it.',
  'option.--lang.desc': 'Default response language; defaults to en.',
  'option.--max-events.desc': 'Maximum number of events per subtitle file; defaults to 20000.',
  'option.--max-file-size.desc': 'Maximum subtitle file size in bytes; defaults to 67108864.',
  'option.--no-script.desc': 'Disable run_script and remove it from tools/list.',
  'option.--script-timeout-ms.desc':
    'Wall-clock timeout per script in milliseconds; defaults to 2000, maximum 10000.',
  'option.--script-memory-mb.desc': 'Memory limit per script in MiB; defaults to 32, maximum 256.',
  'option.--no-render.desc': 'Disable render_preview and remove it from tools/list.',
  'option.--render-max-width.desc':
    'Maximum preview width in pixels; defaults to 1920, maximum 4096.',
  'option.--render-max-height.desc':
    'Maximum preview height in pixels; defaults to 1080, maximum 4096.',
  'option.--render-inline-max-bytes.desc':
    'Maximum raw image bytes returned inline; defaults to 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    'Validity of signed render artifact URLs in minutes; defaults to 15.',
  'option.--render-timeout-ms.desc':
    'Timeout per render in milliseconds; defaults to 10000, maximum 60000.',
  'option.--help.desc': 'Show CLI help; equivalent to help overview.',
  'option.--version.desc': 'Show the server version.',
  'option.--format.desc': 'Output format for the help command: text or json; defaults to text.',

  // Help topic titles and summaries
  'help.topic.overview.title': 'Overview',
  'help.topic.overview.summary': 'Service overview, tools, CLI options, and help index.',
  'help.topic.workflow.title': 'Workflow',
  'help.topic.workflow.summary': 'Typical read, query, render, write, and script workflows.',
  'help.topic.tools.title': 'Tools',
  'help.topic.tools.summary': 'List of all MCP tools with descriptions.',
  'help.topic.options.title': 'Options',
  'help.topic.options.summary': 'All CLI commands and options.',
  'help.topic.query.title': 'Query syntax',
  'help.topic.query.summary': 'Fields, operators, AST structure, and examples for query_events.',
  'help.topic.render.title': 'Rendering',
  'help.topic.render.summary':
    'render_preview parameters, backgrounds, capture modes, and image delivery.',
  'help.topic.script.title': 'Sandbox script',
  'help.topic.script.summary': 'run_script conventions, ctx API, limits, and examples.',
  'help.topic.encoding.title': 'Encoding',
  'help.topic.encoding.summary': 'Encoding detection, BOM rules, warnings, and new-file defaults.',
  'help.topic.errors.title': 'Errors and warnings',
  'help.topic.errors.summary': 'Error codes, warning codes, and details.help structure.',
  'help.topic.i18n.title': 'Languages',
  'help.topic.i18n.summary': 'Supported languages, language negotiation, and Agent guidance.',
  'help.topic.concepts.title': 'Data model',
  'help.topic.concepts.summary':
    'Document model, revisions, full-document writes, and minimal rewrites.',

  // Help body fragments
  'help.hint':
    'If any tool, parameter, field, query operator, render option, sandbox API, or error is unclear, call the help tool first. CLI: subtitle-edit-mcp help; HTTP: GET /help.',
  'help.overview.intro':
    'subtitle-edit-mcp reads, queries, renders, and writes local ASS and SRT subtitle files over stateless HTTP MCP (protocol 2026-07-28).',
  'help.overview.commandsHeading': 'Commands',
  'help.overview.toolsHeading': 'Tools',
  'help.overview.optionsHeading': 'CLI options',
  'help.overview.topicsHeading': 'Help topics',
  'help.overview.endpointHeading': 'Endpoint',
  'help.workflow.steps':
    '1. Unsure about anything: call help first.\n2. list_subtitles to discover .ass and .srt files under the root.\n3. read_subtitle to get the full document and its source.revision.\n4. Optional: query_events for targeted reads, or run_script for custom processing.\n5. Optional: render_preview for a screenshot at a timestamp (background can be color, image, or video).\n6. Modify the document (full document semantics; omitted events and styles are deleted).\n7. write_subtitle with expectedRevision; on REVISION_CONFLICT re-read and retry.',
  'help.query.intro':
    'query_events accepts a JSON AST only; SQL text and dynamic evaluation are rejected. The root is a predicate or a logical node using op "and", "or", or "not".',
  'help.query.fieldsHeading': 'Fields',
  'help.query.operatorsHeading': 'Operators',
  'help.query.operators':
    'Numeric fields: eq, neq, gt, gte, lt, lte, between, in, notIn. String and enum fields: eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. String comparisons are case-sensitive by default; set caseSensitive: false to ignore case. matches uses a linear-time RE2-style engine with flags i, m, s and a 200-character pattern limit; backreferences and lookaround are rejected.',
  'help.query.limitsHeading': 'Limits',
  'help.query.limits':
    'and/or up to 32 items; depth up to 8; total nodes up to 64; in/notIn up to 100 values; string values up to 512 characters; orderBy up to 3 entries; limit 1-500 (default 50). Violations of size limits return QUERY_TOO_COMPLEX. Scanning is capped at 1000 files and 20000 events; truncated is true only when the scan cap is reached.',
  'help.query.exampleHeading': 'Example',
  'help.render.modesHeading': 'Capture modes',
  'help.render.modes':
    'full (default): background or video frame plus subtitles. background: background only, no subtitle parsing. subtitles: subtitles only on a transparent canvas, no background allowed, only png or webp.',
  'help.render.backgroundHeading': 'Background',
  'help.render.background':
    'type none (transparent; black for JPEG), color (#RRGGBB or #RRGGBBAA), image (PNG, JPEG, WebP), video (MP4, WebM, MKV; seeks to timestampMs and returns background.seekMs). fit is contain (default), cover, or stretch.',
  'help.render.browserHeading': 'Browser resolution',
  'help.render.browser':
    'The browser is never probed at startup. Only render_preview or ctx.renderPreview resolves a browser: browserPath is validated first; otherwise installed Chrome is auto-detected and cached after success. browserPath must be an absolute Chrome/Chromium executable; it may be outside --root. Failures are not cached. With --no-render nothing probes a browser.',
  'help.render.deliveryHeading': 'Image delivery',
  'help.render.delivery':
    'auto: inline MCP image when encoded bytes fit --render-inline-max-bytes; otherwise a downscaled inline image plus a signed artifact link. inline: always inline, downscale if needed, no artifact. file: only a signed artifact resource_link. Signed URLs live at /renders/{id}?expires=&sig= and expire after --render-artifact-ttl-minutes.',
  'help.script.intro':
    'run_script evaluates one function expression (ctx, args) => result in a fresh isolated child process without file system, network, process, module, or timer access. eval, Function, and WebAssembly are not available to the script.',
  'help.script.ctxHeading': 'ctx API',
  'help.script.ctx':
    'All ctx methods are async and use the same input/output schemas as the tools: help, listSubtitles, readSubtitle, queryEvents, renderPreview (forced file delivery), writeSubtitle. ctx.runScript is not provided. Every call revalidates arguments, paths, revisions, and read-only rules; results are deep-copied JSON.',
  'help.script.limitsHeading': 'Limits and errors',
  'help.script.limits':
    'Defaults: timeout 2000ms (max 10000), memory 32 MiB (max 256), code 64 KiB, args and output 1 MiB each, host calls 100 (max 500). Request limits may only tighten server limits. Uncaught business errors keep their code; other failures return SCRIPT_ERROR.',
  'help.encoding.body':
    'Any file without a BOM produces warning ENCODING_NO_BOM and is decoded as UTF-8; if decoding fails the error is UNSUPPORTED_ENCODING and details.warnings still includes ENCODING_NO_BOM. Files with a BOM use UTF-8, UTF-16LE, or UTF-16BE according to the BOM. Overwriting an existing file keeps its original encoding, BOM state, and line endings; new files created with create: true are always UTF-8 with BOM and LF.',
  'help.errors.intro':
    'Tool errors return isError: true with content[0].text containing JSON {code, message, details}. code and details keys are never translated; message and warnings are localized. details.help gives arguments for the help tool, for example {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': 'Error codes',
  'help.errors.warningsHeading': 'Warning codes',
  'help.i18n.intro':
    'Built-in languages: en (default), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    'The server cannot reliably infer the language of the user conversation. On every tool call, pass the conversation language as the lang argument (for example zh-Hans-CN for Simplified Chinese) instead of relying on the default.',
  'help.i18n.priorityHeading': 'Language priority',
  'help.i18n.priority':
    'Resolution order: explicit tool lang argument, then HTTP Accept-Language, then server --lang. An explicit lang overrides both; an unsupported or unmatched tag falls back to --lang (default en) without error. Responses include Content-Language.',
  'help.i18n.matchingHeading': 'Matching rules',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans, zh-SG match zh-Hans-CN; zh-TW, zh-Hant, zh-HK match zh-Hant-TW; en-US and en-GB match en; pt-BR matches pt; bare ja, ko, fr, de, es, ru match themselves.',
  'help.i18n.scopeHeading': 'Localized scope',
  'help.i18n.scope':
    'Localized: help content, CLI messages, tool and parameter descriptions, instructions, summaries, warnings, and error messages. Not translated: tool names, parameter and field names, CLI option names, error and warning codes, enum values, query fields and operators, protocol methods, and details keys.',
  'help.concepts.body':
    'An ASS document contains scriptInfo raw lines, styles with 23 fields, events with 10 fields, read-only attachments and unknownSections, and warnings. An SRT document uses the same event shape with formats: null and empty scriptInfo, styles, attachments, and unknownSections; SRT events are always dialogue with layer 0, empty style/name/effect, zero margins, and multiline text joined by newlines. source.revision is sha256 of the raw file bytes. Writes use full-document semantics with expectedRevision: for ASS, unchanged lines keep their original bytes, changed lines are re-serialized in the original Format order, new entities are appended to their section, attachments, unknown sections, and skipped lines are never modified; for SRT, unchanged cues keep their timing and text lines while the cue index is renumbered sequentially from 1.',
  'help.options.intro':
    'Usage: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version.',
  'help.tools.intro':
    'Use help(topic: "tool:<name>") for full parameter, result, error, and example documentation.',

  // Instructions and summaries
  instructions:
    "This server reads and writes local ASS and SRT subtitle files and renders preview screenshots at a given timestamp. If you are unsure about any tool, parameter, field, query syntax, render options, sandbox API, or error handling, call the help tool first; CLI: subtitle-edit-mcp help; HTTP: GET /help. Language: the default response language is en. Infer the language of the user's conversation and pass its BCP 47 tag as the lang argument on every tool call (for example, zh-Hans-CN for Simplified Chinese) so help, summaries, warnings, and errors match the conversation. Edit flow: list_subtitles -> read_subtitle to get revision -> modify document -> write_subtitle with expectedRevision. Writes use full-document semantics: omitted events and styles are deleted. Preview flow: render_preview with path, timestampMs, viewport, and optional image or video background.",
  'summary.help': 'Help for {topic} ({lang})',
  'summary.list': 'Found {count} subtitle file(s)',
  'summary.read': 'Read {path}: {events} event(s), revision {revision}',
  'summary.query': 'Returned {returned} row(s) from {files} file(s)',
  'summary.write': 'Wrote {path} (revision {revision})',
  'summary.write.noop': 'No changes written to {path}',
  'summary.render': 'Rendered {path} @ {time}, {width}x{height}, {active} active event(s)',
  'summary.render.artifact': 'Artifact: {url} (expires {expiresAt})',
  'summary.render.downscaled': 'Inline image was downscaled to {width}x{height}',
  'summary.script': 'Script finished in {elapsedMs} ms with {hostCalls} host call(s)',
  'render.artifact.description': '{width}x{height} original render, valid until {expiresAt}',
  'cli.unknownCommand': 'Unknown command: {command}',
  'cli.unknownOption': 'Unknown option: {option}',
  'cli.unexpectedArgument': 'Unexpected argument: {argument}',
  'cli.missingRoot': 'Missing required option: --root <dir>',
  'cli.nonLoopbackRequiresToken': 'Non-loopback host requires --token',
  'cli.invalidOption': 'Invalid value for {option}',
  'cli.serverStarted': 'subtitle-edit-mcp listening on {url}',
  'cli.usage': 'Usage',
  'cli.commands': 'Commands',
  'cli.helpTopicMissing': 'Unknown help topic: {topic}',
  'cli.availableTopics': 'Available topics',

  // Help structural headings
  'help.heading.summary': 'Summary',
  'help.heading.input': 'Input',
  'help.heading.output': 'Output',
  'help.heading.errors': 'Errors',
  'help.heading.examples': 'Examples',
  'help.heading.parameters': 'Parameters',
  'help.heading.outputFields': 'Result fields',
  'help.heading.related': 'Related topics',
  'help.heading.fields': 'Fields',
  'help.heading.operators': 'Operators',
  'help.heading.limits': 'Limits',
  'help.heading.modes': 'Capture modes',
  'help.heading.background': 'Background',
  'help.heading.browser': 'Browser resolution',
  'help.heading.delivery': 'Image delivery',
  'help.heading.ctx': 'ctx API',
  'help.heading.priority': 'Language priority',
  'help.heading.matching': 'Matching rules',
  'help.heading.scope': 'Localized scope',
  'help.table.parameter': 'Parameter',
  'help.table.type': 'Type',
  'help.table.required': 'Required',
  'help.table.description': 'Description',
  'help.table.option': 'Option',
  'help.table.code': 'Code',
  'help.table.meaning': 'Meaning',
  'help.table.default': 'Default',
  'help.table.field': 'Field',
  'help.table.topic': 'Topic',
  'help.value.yes': 'yes',
  'help.value.no': 'no',
  'help.value.none': 'No additional details for this section.',
  'help.tool.invocation': 'Invocation: tools/call {name} with the arguments below.',

  // Query field descriptions
  'help.field.path': 'File path relative to the root.',
  'help.field.id': 'Event id, unique within the current revision.',
  'help.field.type': 'Event type: dialogue or comment.',
  'help.field.layer': 'Event layer; 0 for SRT.',
  'help.field.startMs': 'Start time in milliseconds.',
  'help.field.endMs': 'End time in milliseconds.',
  'help.field.durationMs': 'Derived duration in milliseconds (endMs - startMs).',
  'help.field.style': 'Style name; empty for SRT.',
  'help.field.name': 'ASS Name field (speaker or actor); empty for SRT.',
  'help.field.marginL': 'Left margin; 0 for SRT.',
  'help.field.marginR': 'Right margin; 0 for SRT.',
  'help.field.marginV': 'Vertical margin; 0 for SRT.',
  'help.field.effect': 'Effect text; empty for SRT.',
  'help.field.text': 'Raw text: ASS override tags, or SRT cue text with newlines.',
  'help.field.plainText':
    'Derived plain text with override tags removed (SRT also strips HTML-like tags).',
  'help.field.sourceLine': 'Source line number in the original file (SRT cue start line).',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': 'integer',
  'help.field.string': 'string',
  'help.query.exampleNote':
    'Time range overlap: startMs < rangeEnd AND endMs > rangeStart; full containment: startMs >= rangeStart AND endMs <= rangeEnd.',
  'help.render.exampleHeading': 'Example',
  'help.script.exampleHeading': 'Example',
} as const

export type MessageKey = keyof typeof en
