import type { MessageKey } from './en.ts'

export const ja: Record<MessageKey, string> = {
  // エラー
  'error.INVALID_ARGUMENT': '引数が無効です',
  'error.INVALID_DOCUMENT': '字幕ドキュメントが無効です',
  'error.TOPIC_NOT_FOUND': 'ヘルプトピックが見つかりません',
  'error.QUERY_TOO_COMPLEX': 'クエリが複雑さの制限を超えています',
  'error.PATH_INVALID': 'パスが無効です',
  'error.PATH_OUTSIDE_ROOT': 'パスが許可されたルートディレクトリの外にあります',
  'error.NOT_FOUND': 'ファイルまたはディレクトリが見つかりません',
  'error.NOT_A_DIRECTORY': 'パスはディレクトリではありません',
  'error.ALREADY_EXISTS': 'ファイルは既に存在します',
  'error.UNSUPPORTED_FORMAT': 'サポートされていない字幕形式です',
  'error.UNSUPPORTED_ENCODING':
    'サポートされていない、またはデコードできない文字エンコーディングです',
  'error.UNSUPPORTED_EVENT_FORMAT': 'サポートされていないイベント形式です',
  'error.TOO_MANY_EVENTS': '字幕イベントが多すぎます',
  'error.FILE_TOO_LARGE': 'ファイルがサイズ制限を超えています',
  'error.PARSE_ERROR': '字幕ファイルの解析に失敗しました',
  'error.READ_FAILED': '字幕ファイルの読み取りに失敗しました',
  'error.REVISION_CONFLICT': '読み取り後にファイルが変更されました',
  'error.STYLE_IN_USE': 'イベントから参照されているスタイルは削除できません',
  'error.READ_ONLY': 'サーバーは読み取り専用モードで動作しています',
  'error.SCRIPT_DISABLED': 'スクリプト実行は無効です',
  'error.SCRIPT_ERROR': 'スクリプトの実行に失敗しました',
  'error.SCRIPT_ERROR.syntax': 'スクリプトに構文エラーがあります',
  'error.SCRIPT_ERROR.runtime': 'スクリプトが未処理の例外をスローしました',
  'error.SCRIPT_ERROR.not_function': 'スクリプトは関数式に評価される必要があります',
  'error.SCRIPT_ERROR.serialize': 'スクリプトの結果は JSON にシリアライズできません',
  'error.SCRIPT_TIMEOUT': 'スクリプトの実行がタイムアウトしました',
  'error.SCRIPT_LIMIT_EXCEEDED': 'スクリプトが実行制限を超えました',
  'error.RENDER_DISABLED': 'プレビューレンダリングは無効です',
  'error.RENDERER_UNAVAILABLE': '利用可能な Chrome または Chromium ブラウザーがありません',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'サポートされていない背景形式です',
  'error.BACKGROUND_DECODE_FAILED': '背景の画像または動画のデコードに失敗しました',
  'error.TIMESTAMP_OUT_OF_RANGE': 'タイムスタンプが範囲外です',
  'error.RENDER_FAILED': 'プレビューのレンダリングに失敗しました',
  'error.RENDER_TIMEOUT': 'プレビューのレンダリングがタイムアウトしました',
  'error.WRITE_FAILED': '字幕ファイルの書き込みに失敗しました',

  // 警告
  'warn.ENCODING_NO_BOM': 'ファイルにバイトオーダーマークがないため UTF-8 として処理します',
  'warn.SKIPPED_STYLE_LINE': '無効なスタイル行をスキップしました',
  'warn.SKIPPED_EVENT_LINE': '無効なイベント行をスキップしました',
  'warn.SKIPPED_SRT_BLOCK': '無効な SRT キュー ブロックをスキップしました',
  'warn.LEGACY_FORMAT_ALIAS': 'イベント形式で旧フィールド別名が使われています',
  'warn.DUPLICATE_STYLE': 'スタイル名が重複しています',
  'warn.UNKNOWN_STYLE': 'イベントが未定義のスタイルを参照しています',
  'warn.TIME_PRECISION_TRUNCATED': 'ミリ秒精度がセンチ秒に切り捨てられました',
  'warn.NO_ACTIVE_EVENTS': 'このタイムスタンプに有効な字幕イベントはありません',
  'warn.INLINE_DOWNSCALED':
    'インラインサイズ制限に収めるため画像を {width}x{height} に縮小しました',
  'warn.FONT_FALLBACK': 'フォント「{font}」が利用できないため代替フォントを使用しました',

  // ツール名
  'tool.help.title': 'ヘルプ',
  'tool.list_subtitles.title': '字幕一覧',
  'tool.read_subtitle.title': '字幕を読み取る',
  'tool.query_events.title': 'イベントを検索',
  'tool.render_preview.title': 'プレビューをレンダリング',
  'tool.write_subtitle.title': '字幕を書き込む',
  'tool.run_script.title': 'スクリプトを実行',

  // ツールの説明
  'tool.help.desc': 'ツールの使い方（tool:<name>）、検索構文、CLI オプションを調べます。',
  'tool.list_subtitles.desc': 'ルート配下の ASS と SRT の字幕ファイルを一覧表示します。',
  'tool.read_subtitle.desc': '字幕文書全体とそのバージョン source.revision を読み取ります。',
  'tool.query_events.desc': 'テキスト、時刻などの項目で字幕イベントを絞り込み、並べ替えます。',
  'tool.render_preview.desc':
    '指定時刻の画像を生成します。背景には単色、画像、動画を使用できます。',
  'tool.write_subtitle.desc':
    '文書全体を書き込みます。更新には expectedRevision が必要で、省略したイベントやスタイルは削除されます。',
  'tool.run_script.desc':
    'サンドボックスで ctx API を利用できる JavaScript 関数を 1 つ実行します。',

  // 引数
  'param.lang': '会話の言語を表す BCP 47 タグ（例 ja）。',
  'param.path': 'ルートディレクトリ内の字幕パス（POSIX 形式）。',
  'param.directory': 'ルートディレクトリ内のディレクトリパス（POSIX 形式）。',
  'param.recursive': 'サブディレクトリを再帰的に探索するかどうか。',
  'param.limit': '返す結果の最大件数。',
  'param.offset': '返す最初の行のオフセット。',
  'param.includeTotal': '一致した行の総数を返すかどうか。',
  'param.topic':
    'ツールは tools または tool:<name>、検索は query、オプションは option:--<name>、総索引は overview。',
  'param.section': '完全な JSON Schema は input または output、呼び出し例は examples、全文は all。',
  'param.select': '投影するフィールド（1 項目以上）。path は常に含まれます。',
  'param.where': '検索条件の JSON AST。省略時はすべてのイベントに一致します。',
  'param.orderBy': '並び順。最大 3 件。既定では path asc、sourceLine asc が追加されます。',
  'param.document':
    '書き込む字幕ドキュメント全体（schemaVersion 1、scriptInfo・styles・events を含む。SRT では events[].type、startMs、endMs、text のみ使用）。',
  'param.expectedRevision': '読み取り時の revision。更新時は必須です。',
  'param.create':
    'true で新規ファイルを作成します。既に存在するか、親ディレクトリが存在しない場合は失敗します。',
  'param.timestampMs':
    'レンダリングのタイムスタンプ（ミリ秒）。有効イベントの選択と動画背景のシークに使われます。',
  'param.viewport': '出力キャンバスのサイズ（ピクセル）。width と height を含みます。',
  'param.mode':
    'キャプチャモード: full（背景+字幕）、background（字幕なし）、subtitles（透明背景の字幕のみ）。',
  'param.background': '背景ソース: none、color、image、video。',
  'param.browserPath':
    'このレンダリング要求でのみ使う Chrome/Chromium 実行ファイルの絶対パス（任意）。',
  'param.format': '出力画像形式: png、jpeg、webp。',
  'param.quality': 'JPEG/WebP の品質（1〜100）。既定値は 90。',
  'param.delivery': '画像の受け渡し方式: auto、inline、file。',
  'param.code': '単一の JavaScript 関数式。例: (ctx, args) => result。',
  'param.args': 'スクリプト関数に渡す JSON データ。',
  'param.limits':
    '実行制限。サーバー側の制限を緩めることはできず、上限を超える値は上限に切り詰められます。',
  'param.pathQuery': '単一ファイル検索のパス。directory と排他的です。',
  'param.directoryQuery': 'ディレクトリ検索のパス。既定値は "."。path と排他的です。',

  // CLI オプションの説明
  'option.--root.desc':
    'すべてのファイルアクセスを制限するルートディレクトリ。serve では必須です。',
  'option.--host.desc':
    'リッスンアドレス。既定値は 127.0.0.1。非ループバックには --token が必要です。',
  'option.--port.desc': 'リッスンポート。既定値は 7801。',
  'option.--read-only.desc': '読み取り・一覧・検索・レンダリングのみ許可し、書き込みを拒否します。',
  'option.--token.desc':
    '/mcp と serve モードの /help で Authorization: Bearer <token> を要求します。',
  'option.--backup.desc': '上書き前にファイルの隣に .bak バックアップを 1 つ作成します。',
  'option.--lang.desc': '既定のレスポンス言語。既定値は en。',
  'option.--max-events.desc': '1 字幕ファイルあたりの最大イベント数。既定値は 20000。',
  'option.--max-file-size.desc': '字幕ファイルの最大サイズ（バイト）。既定値は 67108864。',
  'option.--no-script.desc': 'スクリプトを無効にし、ツールを非表示にします。',
  'option.--script-timeout-ms.desc':
    '1 スクリプトあたりの実時間タイムアウト（ミリ秒）。既定値 2000、最大 10000。',
  'option.--script-memory-mb.desc': '1 スクリプトあたりのメモリ上限（MiB）。既定値 32、最大 256。',
  'option.--no-render.desc': 'プレビュー生成を無効にし、ツールを非表示にします。',
  'option.--render-max-width.desc': 'プレビューの最大幅（ピクセル）。既定値 1920、最大 4096。',
  'option.--render-max-height.desc': 'プレビューの最大高さ（ピクセル）。既定値 1080、最大 4096。',
  'option.--render-inline-max-bytes.desc': 'インラインで返す画像の元バイト上限。既定値は 2000000。',
  'option.--render-artifact-ttl-minutes.desc':
    '署名付きレンダリング成果物 URL の有効期間（分）。既定値は 15。',
  'option.--render-timeout-ms.desc':
    '1 レンダリングあたりのタイムアウト（ミリ秒）。既定値 10000、最大 60000。',
  'option.--help.desc': 'CLI ヘルプを表示します。help overview と同じです。',
  'option.--version.desc': 'サーバーのバージョンを表示します。',
  'option.--format.desc': 'help コマンドの出力形式: text または json。既定値は text。',

  // ヘルプトピックのタイトルと要約
  'help.topic.overview.title': '概要',
  'help.topic.overview.summary': 'サービス概要、ツール、CLI オプション、ヘルプ索引。',
  'help.topic.workflow.title': 'ワークフロー',
  'help.topic.workflow.summary': '有効な字幕ツールの操作手順。',
  'help.topic.tools.title': 'ツール',
  'help.topic.tools.summary': 'すべての MCP ツールと説明の一覧。',
  'help.topic.options.title': 'オプション',
  'help.topic.options.summary': 'すべての CLI コマンドとオプション。',
  'help.topic.query.title': 'クエリ構文',
  'help.topic.query.summary': 'query_events のフィールド、演算子、AST 構造、例。',
  'help.topic.render.title': 'レンダリング',
  'help.topic.render.summary': 'render_preview の引数、背景、キャプチャモード、画像の受け渡し。',
  'help.topic.script.title': 'サンドボックススクリプト',
  'help.topic.script.summary': 'run_script の規約、ctx API、制限、例。',
  'help.topic.encoding.title': 'エンコーディング',
  'help.topic.encoding.summary': 'エンコーディング検出、BOM ルール、警告、新規ファイルの既定値。',
  'help.topic.errors.title': 'エラーと警告',
  'help.topic.errors.summary': 'エラーコード、警告コード、details.help の構造。',
  'help.topic.i18n.title': '言語',
  'help.topic.i18n.summary': '対応言語、言語のネゴシエーション、Agent への指針。',
  'help.topic.concepts.title': 'データモデル',
  'help.topic.concepts.summary': 'ドキュメントモデル、revision、全量書き込み、最小限の書き換え。',

  // ヘルプ本文
  'help.hint':
    'help({"topic":"tools"}) でツールを一覧表示します。topic に tool:<name> を指定すると個別の説明、options で CLI オプション、overview で総索引を表示します。呼び出し例には section="examples" を追加します。',
  'help.overview.intro':
    'ステートレス HTTP MCP {version} でローカルの ASS と SRT 字幕にアクセスします。',
  'help.overview.commandsHeading': 'コマンド',
  'help.overview.toolsHeading': 'ツール',
  'help.overview.topicsHeading': 'ヘルプトピック',
  'help.overview.endpointHeading': 'エンドポイント',
  'help.workflow.steps':
    'list_subtitles でファイルを探し、query_events で絞り込むか read_subtitle で全文を読み取ります。',
  'help.workflow.write':
    'write_subtitle に文書全体を渡し、expectedRevision に source.revision を指定します。省略したイベントとスタイルは削除されます。REVISION_CONFLICT が発生したら再度読み取ります。',
  'help.query.intro':
    'query_events は JSON AST のみを受け付けます。SQL テキストや動的評価は拒否されます。ルートは述語、または op が "and"、"or"、"not" の論理ノードです。',
  'help.query.fieldsHeading': 'フィールド',
  'help.query.operatorsHeading': '演算子',
  'help.query.operators':
    '数値フィールド: eq、neq、gt、gte、lt、lte、between、in、notIn。文字列・列挙フィールド: eq、neq、in、notIn、contains、notContains、startsWith、endsWith、matches。文字列比較は既定で大文字小文字を区別します。caseSensitive: false で無視できます。matches は線形時間の RE2 風エンジンで、i・m・s フラグと最大 200 文字のパターンに対応します。後方参照と先読み・後読みは拒否されます。',
  'help.query.limitsHeading': '制限',
  'help.query.limits':
    'and/or は最大 32 項目、入れ子の深さは最大 8、ノード総数は最大 64、in/notIn は最大 100 値、文字列値は最大 512 文字、orderBy は最大 3 項目、limit は 1〜500（既定 50）。サイズ制限違反は QUERY_TOO_COMPLEX を返します。スキャンは最大 1000 ファイル・20000 イベントです。truncated はスキャン上限に達した場合のみ true になります。',
  'help.render.modesHeading': 'キャプチャモード',
  'help.render.modes':
    'full（既定）: 背景または動画フレームと字幕。background: 背景のみで字幕は解析しない。subtitles: 透明キャンバスに字幕のみ。背景は指定不可で png と webp のみ。',
  'help.render.backgroundHeading': '背景',
  'help.render.background':
    'type は none（透明、JPEG では黒）、color（#RRGGBB または #RRGGBBAA）、image（PNG、JPEG、WebP）、video（MP4、WebM、MKV、timestampMs にシークし background.seekMs を返す）。fit は contain（既定）、cover、stretch です。',
  'help.render.browserHeading': 'ブラウザーの解決',
  'help.render.browser':
    '起動時にブラウザーを探査することはありません。render_preview または ctx.renderPreview のときだけ解決します。browserPath が指定されれば最初に検証し、なければインストール済み Chrome を自動検出して成功時にキャッシュします。browserPath は Chrome/Chromium 実行ファイルの絶対パスで、--root の外でも構いません。失敗はキャッシュしません。--no-render ではブラウザーを探査しません。',
  'help.render.deliveryHeading': '画像の受け渡し',
  'help.render.delivery':
    'auto: エンコード後のバイト数が --render-inline-max-bytes 以下ならインライン MCP image を返し、超える場合は縮小インライン画像と署名付き成果物リンクを返します。inline: 常にインラインで、必要なら縮小し、成果物は作りません。file: 署名付き成果物 resource_link のみ返します。署名 URL は /renders/{id}?expires=&sig= で、有効期間は --render-artifact-ttl-minutes です。',
  'help.script.intro':
    'run_script は新しい隔離子プロセスで単一の関数式 (ctx, args) => result を評価します。ファイルシステム、ネットワーク、プロセス、モジュール、タイマーにはアクセスできず、eval、Function、WebAssembly も利用できません。',
  'help.script.ctxHeading': 'ctx API',
  'help.script.ctx':
    'ctx の非同期メソッドはツールと同じスキーマとアクセス制限を使用します。利用可能なメソッドは {methods} です。',
  'help.script.limitsHeading': '制限とエラー',
  'help.script.limits':
    '上限は {timeoutMs} ms、メモリ {memoryMb} MiB、コード 64 KiB、args と出力は各 1 MiB。ホスト呼び出しは既定 100 回、最大 500 回。未捕捉のツールエラーは元のコードを保持し、その他は SCRIPT_ERROR を返します。',
  'help.encoding.body':
    'BOM のないファイルはすべて ENCODING_NO_BOM 警告を出して UTF-8 としてデコードされます。デコードに失敗すると UNSUPPORTED_ENCODING になり、details.warnings には ENCODING_NO_BOM が含まれます。BOM 付きファイルは BOM に従って UTF-8、UTF-16LE、UTF-16BE を使います。既存ファイルを上書きする際は元のエンコーディング、BOM の有無、改行コードを保持します。create: true の新規ファイルは常に UTF-8 with BOM と LF です。',
  'help.errors.intro':
    'ツールエラーは isError: true で返り、content[0].text に JSON {code, message, details} が入ります。code と details のキーは翻訳されず、message と warnings はローカライズされます。details.help は help ツールを呼ぶための引数で、例: {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}。',
  'help.errors.codesHeading': 'エラーコード',
  'help.errors.warningsHeading': '警告コード',
  'help.i18n.intro':
    '組み込み言語: en（既定）、zh-Hans-CN、zh-Hant-TW、ja、ko、fr、de、es、pt、ru。',
  'help.i18n.advice':
    'サーバーはユーザーの会話言語を確実に推測できません。既定値に頼らず、毎回のツール呼び出しで会話言語を lang 引数として渡してください（例: 日本語なら ja）。',
  'help.i18n.priorityHeading': '言語の優先順位',
  'help.i18n.priority':
    '解決順: ツールの lang 引数、次に HTTP Accept-Language、最後にサーバーの --lang。明示的な lang は他を上書きします。未対応または一致しないタグはエラーにせず --lang（既定 en）にフォールバックします。レスポンスには Content-Language が付きます。',
  'help.i18n.matchingHeading': 'マッチング規則',
  'help.i18n.matching':
    'zh、zh-CN、zh-Hans、zh-SG は zh-Hans-CN に一致。zh-TW、zh-Hant、zh-HK は zh-Hant-TW に一致。en-US と en-GB は en に一致。pt-BR は pt に一致。ja、ko、fr、de、es、ru はそのまま一致します。',
  'help.i18n.scopeHeading': 'ローカライズ範囲',
  'help.i18n.scope':
    'ローカライズ対象: ヘルプ内容、CLI メッセージ、ツールと引数の説明、instructions、テキスト要約、警告、エラーメッセージ。翻訳しないもの: ツール名、引数名とフィールド名、CLI オプション名、エラーコードと警告コード、列挙値、クエリフィールドと演算子、プロトコルメソッド名、details のキー。',
  'help.concepts.body':
    'ドキュメントには scriptInfo の生の行、23 フィールドの styles、10 フィールドの events、読み取り専用の attachments と unknownSections、warnings が含まれます。SRT ドキュメントでは formats は null、scriptInfo・styles・attachments・unknownSections は常に空で、イベントは常に dialogue、layer は 0、style/name/effect は空、マージンは 0、複数行のテキストは改行で連結されます。source.revision は元ファイルのバイト列の sha256 です。書き込みは expectedRevision 付きの全量ドキュメント方式で、ASS の変更のない行は元のバイトを保持し、変更した行は元の Format 順で再シリアル化し、新しいエンティティは該当セクションに追加されます。attachments、unknownSections、スキップされた行は変更されません。SRT の変更のない cue は元のタイムライン行とテキスト行を保持し、番号は常に最終順序で 1 から連続して振り直されます。',
  'help.options.intro':
    '使い方: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version。',
  'help.tools.intro':
    '個別の説明には topic="tool:<name>" と section="examples"、"input" または "output" を指定します。',

  // 指示と要約
  instructions:
    'help で topic="tool:<name>" または "query" を指定します。lang には会話の言語を設定します。',
  'summary.list': '{count} 件の字幕ファイルが見つかりました',
  'summary.read': '{path} を読み取りました: {events} 件のイベント、revision {revision}',
  'summary.query': '{files} ファイルから {returned} 行を返しました',
  'summary.write': '{path} に書き込みました（revision {revision}）',
  'summary.write.noop': '{path} に変更はないため書き込みませんでした',
  'summary.render':
    '{path} @ {time} をレンダリングしました。{width}x{height}、有効イベント {active} 件',
  'summary.render.artifact': '成果物: {url}（有効期限 {expiresAt}）',
  'summary.render.downscaled': 'インライン画像を {width}x{height} に縮小しました',
  'summary.script': 'スクリプトが {elapsedMs} ms で完了しました。ホスト呼び出し {hostCalls} 回',
  'render.artifact.description':
    '{width}x{height} の元サイズのレンダリング結果。有効期限 {expiresAt}',
  'cli.unknownCommand': '不明なコマンド: {command}',
  'cli.unknownOption': '不明なオプション: {option}',
  'cli.unexpectedArgument': '予期しない引数: {argument}',
  'cli.missingRoot': '必須オプションがありません: --root <dir>',
  'cli.nonLoopbackRequiresToken': '非ループバックのホストには --token が必要です',
  'cli.invalidOption': '{option} の値が無効です',
  'cli.serverStarted': 'subtitle-edit-mcp は {url} で待機しています',
  'cli.relayPairing':
    'ターミナルで aegisub-mcp から始まる行全体をコピーし、Aegisub Web の MCP サイドバーに貼り付けてください。',
  'cli.usage': '使い方',
  'cli.commands': 'コマンド',
  'cli.helpTopicMissing': '不明なヘルプトピック: {topic}',
  'cli.availableTopics': '利用可能なトピック',

  // ヘルプ見出し
  'help.heading.summary': '概要',
  'help.heading.input': '入力',
  'help.heading.output': '出力',
  'help.heading.errors': 'エラー',
  'help.heading.examples': '例',
  'help.heading.parameters': '引数',
  'help.heading.outputFields': '結果フィールド',
  'help.heading.related': '関連トピック',
  'help.heading.fields': 'フィールド',
  'help.heading.operators': '演算子',
  'help.heading.limits': '制限',
  'help.heading.modes': 'キャプチャモード',
  'help.heading.background': '背景',
  'help.heading.browser': 'ブラウザーの解決',
  'help.heading.delivery': '画像の受け渡し',
  'help.heading.ctx': 'ctx API',
  'help.heading.priority': '言語の優先順位',
  'help.heading.matching': 'マッチング規則',
  'help.heading.scope': 'ローカライズ範囲',
  'help.table.type': '型',
  'help.table.description': '説明',
  'help.table.option': 'オプション',
  'help.table.code': 'コード',
  'help.table.meaning': '意味',
  'help.table.default': '既定値',
  'help.table.field': 'フィールド',
  'help.table.topic': 'トピック',
  'help.value.none': 'このセクションに追加の情報はありません。',
  'help.tool.schema':
    '? は省略可能です。完全な JSON Schema には section="input" または "output" を指定します。',

  // クエリフィールドの説明
  'help.field.path': 'ルートからの相対ファイルパス。',
  'help.field.id': '現在の revision 内で一意なイベント id。',
  'help.field.type': 'イベント種別: dialogue または comment。',
  'help.field.layer': 'イベントのレイヤー。SRT では常に 0。',
  'help.field.startMs': '開始時刻（ミリ秒）。',
  'help.field.endMs': '終了時刻（ミリ秒）。',
  'help.field.durationMs': '派生した長さ（ミリ秒、endMs - startMs）。',
  'help.field.style': 'スタイル名。SRT では常に空文字列。',
  'help.field.name': 'ASS の Name フィールド（話者または役名）。SRT では常に空文字列。',
  'help.field.marginL': '左マージン。SRT では常に 0。',
  'help.field.marginR': '右マージン。SRT では常に 0。',
  'help.field.marginV': '垂直マージン。SRT では常に 0。',
  'help.field.effect': 'エフェクト文字列。SRT では常に空文字列。',
  'help.field.text':
    'オーバーライドタグを含む生の ASS テキスト。SRT は cue の生テキスト（複数行は改行で連結）。',
  'help.field.plainText':
    'タグを除いたプレーンテキスト。ASS はオーバーライドタグを除去し、SRT は <...> と {...} も除去。',
  'help.field.sourceLine':
    '元ファイルでのイベントの開始行番号。SRT は cue の開始行（番号行があれば番号行）。',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': '整数',
  'help.field.string': '文字列',
  'help.query.exampleNote':
    '時間区間の重なり: startMs < rangeEnd AND endMs > rangeStart。完全包含: startMs >= rangeStart AND endMs <= rangeEnd。',
}
