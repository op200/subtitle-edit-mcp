import type { MessageKey } from './en.ts'

export const ko: Record<MessageKey, string> = {
  // 오류
  'error.INVALID_ARGUMENT': '인수가 올바르지 않습니다',
  'error.INVALID_DOCUMENT': '자막 문서가 올바르지 않습니다',
  'error.TOPIC_NOT_FOUND': '도움말 주제를 찾을 수 없습니다',
  'error.QUERY_TOO_COMPLEX': '쿼리가 복잡도 제한을 초과했습니다',
  'error.PATH_INVALID': '경로가 올바르지 않습니다',
  'error.PATH_OUTSIDE_ROOT': '경로가 허용된 루트 디렉터리를 벗어났습니다',
  'error.NOT_FOUND': '파일 또는 디렉터리를 찾을 수 없습니다',
  'error.NOT_A_DIRECTORY': '경로가 디렉터리가 아닙니다',
  'error.ALREADY_EXISTS': '파일이 이미 존재합니다',
  'error.UNSUPPORTED_FORMAT': '지원하지 않는 자막 형식입니다',
  'error.UNSUPPORTED_ENCODING': '지원하지 않거나 디코딩할 수 없는 문자 인코딩입니다',
  'error.UNSUPPORTED_EVENT_FORMAT': '지원하지 않는 이벤트 형식입니다',
  'error.TOO_MANY_EVENTS': '자막 이벤트가 너무 많습니다',
  'error.FILE_TOO_LARGE': '파일이 크기 제한을 초과했습니다',
  'error.PARSE_ERROR': '자막 파일을 구문 분석하지 못했습니다',
  'error.READ_FAILED': '자막 파일을 읽지 못했습니다',
  'error.REVISION_CONFLICT': '읽은 후 파일이 수정되었습니다',
  'error.STYLE_IN_USE': '이벤트에서 참조하는 스타일은 삭제할 수 없습니다',
  'error.READ_ONLY': '서버가 읽기 전용 모드로 실행 중입니다',
  'error.SCRIPT_DISABLED': '스크립트 실행이 비활성화되어 있습니다',
  'error.SCRIPT_ERROR': '스크립트 실행에 실패했습니다',
  'error.SCRIPT_ERROR.syntax': '스크립트에 문법 오류가 있습니다',
  'error.SCRIPT_ERROR.runtime': '스크립트에서 처리되지 않은 예외가 발생했습니다',
  'error.SCRIPT_ERROR.not_function': '스크립트는 함수 표현식으로 평가되어야 합니다',
  'error.SCRIPT_ERROR.serialize': '스크립트 결과를 JSON으로 직렬화할 수 없습니다',
  'error.SCRIPT_TIMEOUT': '스크립트 실행 시간이 초과되었습니다',
  'error.SCRIPT_LIMIT_EXCEEDED': '스크립트가 실행 제한을 초과했습니다',
  'error.RENDER_DISABLED': '미리 보기 렌더링이 비활성화되어 있습니다',
  'error.RENDERER_UNAVAILABLE': '사용할 수 있는 Chrome 또는 Chromium 브라우저가 없습니다',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': '지원하지 않는 배경 형식입니다',
  'error.BACKGROUND_DECODE_FAILED': '배경 이미지 또는 동영상을 디코딩하지 못했습니다',
  'error.TIMESTAMP_OUT_OF_RANGE': '타임스탬프가 범위를 벗어났습니다',
  'error.RENDER_FAILED': '미리 보기 렌더링에 실패했습니다',
  'error.RENDER_TIMEOUT': '미리 보기 렌더링 시간이 초과되었습니다',
  'error.WRITE_FAILED': '자막 파일을 쓰지 못했습니다',

  // 경고
  'warn.ENCODING_NO_BOM': '파일에 바이트 순서 표시가 없어 UTF-8로 디코딩했습니다',
  'warn.SKIPPED_STYLE_LINE': '잘못된 스타일 줄을 건너뛰었습니다',
  'warn.SKIPPED_EVENT_LINE': '잘못된 이벤트 줄을 건너뛰었습니다',
  'warn.SKIPPED_SRT_BLOCK': '잘못된 SRT 큐 블록을 건너뛰었습니다',
  'warn.LEGACY_FORMAT_ALIAS': '이벤트 Format에 이전 필드 별칭이 사용되었습니다',
  'warn.DUPLICATE_STYLE': '스타일 이름이 중복되었습니다',
  'warn.UNKNOWN_STYLE': '이벤트가 정의되지 않은 스타일을 참조합니다',
  'warn.TIME_PRECISION_TRUNCATED': '밀리초 정밀도가 센티초로 잘렸습니다',
  'warn.NO_ACTIVE_EVENTS': '이 타임스탬프에 활성 자막 이벤트가 없습니다',
  'warn.INLINE_DOWNSCALED':
    '인라인 크기 제한에 맞추기 위해 이미지를 {width}x{height}로 축소했습니다',
  'warn.FONT_FALLBACK': '글꼴 "{font}"을(를) 사용할 수 없어 대체 글꼴을 사용했습니다',

  // 도구 제목
  'tool.help.title': '도움말',
  'tool.list_subtitles.title': '자막 목록',
  'tool.read_subtitle.title': '자막 읽기',
  'tool.query_events.title': '이벤트 쿼리',
  'tool.render_preview.title': '미리 보기 렌더링',
  'tool.write_subtitle.title': '자막 쓰기',
  'tool.run_script.title': '스크립트 실행',

  // 도구 설명
  'tool.help.desc': '도구 사용법(tool:<name>), 쿼리 구문 또는 CLI 옵션을 확인합니다.',
  'tool.list_subtitles.desc': '루트 디렉터리 아래의 ASS 및 SRT 자막 파일을 나열합니다.',
  'tool.read_subtitle.desc': '전체 자막 문서와 버전 정보인 source.revision을 읽습니다.',
  'tool.query_events.desc': '텍스트, 시간 등으로 자막 이벤트를 필터링하고 정렬합니다.',
  'tool.render_preview.desc':
    '지정한 시점의 화면을 렌더링합니다. 단색, 이미지 또는 동영상을 배경으로 쓸 수 있습니다.',
  'tool.write_subtitle.desc':
    '전체 문서를 씁니다. 갱신 시 expectedRevision이 필요하며 생략된 이벤트와 스타일은 삭제됩니다.',
  'tool.run_script.desc':
    '샌드박스에서 ctx API를 사용할 수 있는 JavaScript 함수 하나를 실행합니다.',

  // 인수
  'param.lang': '대화 언어의 BCP 47 태그(예: ko).',
  'param.path': '루트 디렉터리 기준의 자막 경로(POSIX 스타일)입니다.',
  'param.directory': '루트 디렉터리 기준의 디렉터리 경로(POSIX 스타일)입니다.',
  'param.recursive': '하위 디렉터리를 재귀적으로 탐색할지 여부입니다.',
  'param.limit': '반환할 최대 결과 수입니다.',
  'param.offset': '반환을 시작할 행 오프셋입니다.',
  'param.includeTotal': '일치하는 행의 전체 개수를 반환할지 여부입니다.',
  'param.topic':
    'tools, tool:<name>, query 또는 option:--<name>을 지정합니다. 전체 색인은 overview입니다.',
  'param.section':
    '전체 JSON 스키마는 input 또는 output, 호출 예시는 examples, 전체 내용은 all을 지정합니다.',
  'param.select': '투영할 필드(하나 이상)입니다. path는 항상 포함됩니다.',
  'param.where': '쿼리 조건 JSON AST입니다. 생략하면 모든 이벤트와 일치합니다.',
  'param.orderBy': '정렬 기준이며 최대 3개입니다. 기본으로 path asc, sourceLine asc가 추가됩니다.',
  'param.document':
    '기록할 전체 자막 문서입니다(schemaVersion 1, scriptInfo, styles, events 포함; SRT는 events[].type, startMs, endMs, text만 사용합니다).',
  'param.expectedRevision': '파일을 읽을 때 얻은 revision입니다. 업데이트 시 필수입니다.',
  'param.create':
    'true이면 새 파일을 만듭니다. 파일이 이미 있거나 상위 디렉터리가 없으면 실패합니다.',
  'param.timestampMs':
    '렌더링 타임스탬프(밀리초)입니다. 활성 이벤트 선택과 동영상 배경 탐색에 사용됩니다.',
  'param.viewport': '출력 캔버스 크기(픽셀)이며 width와 height를 포함합니다.',
  'param.mode': '캡처 모드: full(배경+자막), background(자막 없음), subtitles(투명 배경 자막만).',
  'param.background': '배경 소스: none, color, image, video.',
  'param.browserPath':
    '이 렌더링 요청에만 사용할 Chrome/Chromium 실행 파일의 절대 경로(선택)입니다.',
  'param.format': '출력 이미지 형식: png, jpeg, webp.',
  'param.quality': 'JPEG/WebP 품질(1~100)이며 기본값은 90입니다.',
  'param.delivery': '이미지 전달 방식: auto, inline, file.',
  'param.code': '단일 JavaScript 함수 식입니다. 예: (ctx, args) => result.',
  'param.args': '스크립트 함수에 전달할 JSON 데이터입니다.',
  'param.limits':
    '실행 제한이며 서버 제한보다 완화할 수 없습니다. 서버 상한을 넘는 값은 상한으로 제한됩니다.',
  'param.pathQuery': '단일 파일 쿼리 경로입니다. directory와 상호 배타적입니다.',
  'param.directoryQuery': '디렉터리 쿼리 경로입니다. 기본값은 "."이며 path와 상호 배타적입니다.',

  // CLI 옵션
  'option.--root.desc': '모든 파일 접근을 제한하는 루트 디렉터리입니다. serve에서 필수입니다.',
  'option.--host.desc':
    '수신 주소입니다. 기본값은 127.0.0.1이며 비루프백 주소는 --token이 필요합니다.',
  'option.--port.desc': '수신 포트입니다. 기본값은 7801입니다.',
  'option.--read-only.desc': '읽기, 목록, 쿼리, 렌더링만 허용하고 쓰기는 거부합니다.',
  'option.--token.desc':
    '/mcp 및 serve 모드의 /help 요청에 Authorization: Bearer <token> 헤더를 요구합니다.',
  'option.--backup.desc': '기존 파일을 덮어쓰기 전에 옆에 .bak 백업을 하나 만듭니다.',
  'option.--lang.desc': '기본 응답 언어입니다. 기본값은 en입니다.',
  'option.--max-events.desc': '자막 파일당 최대 이벤트 수입니다. 기본값은 20000입니다.',
  'option.--max-file-size.desc': '자막 파일의 최대 바이트 수입니다. 기본값은 67108864입니다.',
  'option.--no-script.desc': '스크립트를 비활성화하고 도구를 숨깁니다.',
  'option.--script-timeout-ms.desc':
    '스크립트당 실제 시간 제한(밀리초)입니다. 기본값 2000, 최대 10000.',
  'option.--script-memory-mb.desc': '스크립트당 메모리 제한(MiB)입니다. 기본값 32, 최대 256.',
  'option.--no-render.desc': '미리보기 렌더링을 비활성화하고 도구를 숨깁니다.',
  'option.--render-max-width.desc': '미리 보기 최대 너비(픽셀)입니다. 기본값 1920, 최대 4096.',
  'option.--render-max-height.desc': '미리 보기 최대 높이(픽셀)입니다. 기본값 1080, 최대 4096.',
  'option.--render-inline-max-bytes.desc':
    '인라인으로 반환할 이미지의 원본 바이트 상한입니다. 기본값 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    '서명된 렌더링 산출물 URL의 유효 시간(분)입니다. 기본값 15.',
  'option.--render-timeout-ms.desc': '렌더링당 시간 제한(밀리초)입니다. 기본값 10000, 최대 60000.',
  'option.--help.desc': 'CLI 도움말을 표시합니다. help overview와 동일합니다.',
  'option.--version.desc': '서버 버전을 표시합니다.',
  'option.--format.desc': 'help 명령의 출력 형식: text 또는 json. 기본값은 text입니다.',

  // 도움말 주제 제목/요약
  'help.topic.overview.title': '개요',
  'help.topic.overview.summary': '서비스 개요, 도구, CLI 옵션, 도움말 색인.',
  'help.topic.workflow.title': '워크플로',
  'help.topic.workflow.summary': '활성화된 자막 도구 사용 절차입니다.',
  'help.topic.tools.title': '도구',
  'help.topic.tools.summary': '모든 MCP 도구와 설명 목록.',
  'help.topic.options.title': '옵션',
  'help.topic.options.summary': '모든 CLI 명령과 옵션.',
  'help.topic.query.title': '쿼리 구문',
  'help.topic.query.summary': 'query_events의 필드, 연산자, AST 구조, 예제.',
  'help.topic.render.title': '렌더링',
  'help.topic.render.summary': 'render_preview 인수, 배경, 캡처 모드, 이미지 전달.',
  'help.topic.script.title': '샌드박스 스크립트',
  'help.topic.script.summary': 'run_script 규칙, ctx API, 제한, 예제.',
  'help.topic.encoding.title': '인코딩',
  'help.topic.encoding.summary': '인코딩 감지, BOM 규칙, 경고, 새 파일 기본값.',
  'help.topic.errors.title': '오류와 경고',
  'help.topic.errors.summary': '오류 코드, 경고 코드, details.help 구조.',
  'help.topic.i18n.title': '언어',
  'help.topic.i18n.summary': '지원 언어, 언어 협상, Agent 권장 사항.',
  'help.topic.concepts.title': '데이터 모델',
  'help.topic.concepts.summary': '문서 모델, revision, 전체 문서 쓰기, 최소 수정.',

  // 도움말 본문
  'help.hint':
    'help({"topic":"tools"})로 도구를 나열합니다. topic에 tool:<name>을 지정하면 개별 도구 설명, options는 CLI 옵션, overview는 전체 색인을 표시합니다. 예시만 보려면 section="examples"를 추가합니다.',
  'help.overview.intro': '무상태 HTTP MCP {version}으로 로컬 ASS 및 SRT 자막에 접근합니다.',
  'help.overview.commandsHeading': '명령',
  'help.overview.toolsHeading': '도구',
  'help.overview.topicsHeading': '도움말 주제',
  'help.overview.endpointHeading': '엔드포인트',
  'help.workflow.steps':
    'list_subtitles로 파일을 찾고 query_events로 필터링하거나 read_subtitle로 전체 문서를 읽습니다.',
  'help.workflow.write':
    'write_subtitle에 전체 문서를 보내고 expectedRevision을 source.revision으로 설정합니다. 생략한 이벤트와 스타일은 삭제됩니다. REVISION_CONFLICT가 발생하면 다시 읽습니다.',
  'help.query.intro':
    'query_events는 JSON AST만 받습니다. SQL 텍스트와 동적 평가는 거부됩니다. 루트는 술어이거나 op가 "and", "or", "not"인 논리 노드입니다.',
  'help.query.fieldsHeading': '필드',
  'help.query.operatorsHeading': '연산자',
  'help.query.operators':
    '숫자 필드: eq, neq, gt, gte, lt, lte, between, in, notIn. 문자열/열거 필드: eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. 문자열 비교는 기본으로 대소문자를 구분하며 caseSensitive: false로 무시할 수 있습니다. matches는 선형 시간 RE2 스타일 엔진으로 i, m, s 플래그와 최대 200자 패턴을 지원하며 역참조와 전방/후방 탐색은 거부합니다.',
  'help.query.limitsHeading': '제한',
  'help.query.limits':
    'and/or는 최대 32개 항목, 중첩 깊이는 최대 8, 노드 수는 최대 64, in/notIn은 최대 100개 값, 문자열 값은 최대 512자, orderBy는 최대 3개, limit은 1-500(기본 50)입니다. 크기 제한 위반은 QUERY_TOO_COMPLEX를 반환합니다. 스캔 한도는 1000개 파일과 20000개 이벤트입니다. truncated는 스캔 한도에 도달한 경우에만 true입니다.',
  'help.render.modesHeading': '캡처 모드',
  'help.render.modes':
    'full(기본): 배경 또는 동영상 프레임 + 자막. background: 배경만, 자막 구문 분석 안 함. subtitles: 투명 캔버스에 자막만, 배경 금지, png와 webp만 지원.',
  'help.render.backgroundHeading': '배경',
  'help.render.background':
    'type은 none(투명, JPEG는 검정), color(#RRGGBB 또는 #RRGGBBAA), image(PNG, JPEG, WebP), video(MP4, WebM, MKV, timestampMs로 탐색하고 background.seekMs 반환)입니다. fit은 contain(기본), cover, stretch입니다.',
  'help.render.browserHeading': '브라우저 확인',
  'help.render.browser':
    '시작 시 브라우저를 탐지하지 않습니다. render_preview 또는 ctx.renderPreview에서만 확인합니다. browserPath가 있으면 먼저 검증하고, 없으면 설치된 Chrome을 자동 감지해 성공 결과를 캐시합니다. browserPath는 Chrome/Chromium 실행 파일의 절대 경로여야 하며 --root 밖이어도 됩니다. 실패는 캐시하지 않습니다. --no-render이면 브라우저를 전혀 탐지하지 않습니다.',
  'help.render.deliveryHeading': '이미지 전달',
  'help.render.delivery':
    'auto: 인코딩 후 바이트가 --render-inline-max-bytes 이하이면 인라인 MCP image로 반환하고, 초과하면 축소 인라인 이미지와 서명된 산출물 링크를 함께 반환합니다. inline: 항상 인라인이며 필요하면 축소하고 산출물을 만들지 않습니다. file: 서명된 산출물 resource_link만 반환합니다. 서명 URL은 /renders/{id}?expires=&sig=이며 유효 시간은 --render-artifact-ttl-minutes입니다.',
  'help.script.intro':
    'run_script는 새 격리 하위 프로세스에서 단일 함수 식 (ctx, args) => result를 평가합니다. 파일 시스템, 네트워크, 프로세스, 모듈, 타이머에 접근할 수 없으며 eval, Function, WebAssembly도 사용할 수 없습니다.',
  'help.script.ctxHeading': 'ctx API',
  'help.script.ctx':
    '비동기 ctx 메서드는 도구와 같은 스키마와 접근 규칙을 따릅니다. 사용 가능한 메서드는 {methods}입니다.',
  'help.script.limitsHeading': '제한과 오류',
  'help.script.limits':
    '한도는 {timeoutMs} ms, 메모리 {memoryMb} MiB, 코드 64 KiB, args와 출력 각각 1 MiB입니다. 호스트 호출은 기본 100회, 최대 500회입니다. 처리되지 않은 도구 오류는 원래 코드를 유지하고 그 외에는 SCRIPT_ERROR를 반환합니다.',
  'help.encoding.body':
    'BOM이 없는 파일은 항상 ENCODING_NO_BOM 경고를 내고 UTF-8로 디코딩됩니다. 디코딩에 실패하면 UNSUPPORTED_ENCODING이며 details.warnings에 ENCODING_NO_BOM이 포함됩니다. BOM이 있는 파일은 BOM에 따라 UTF-8, UTF-16LE, UTF-16BE를 사용합니다. 기존 파일을 덮어쓸 때 원래 인코딩, BOM 여부, 줄바꿈을 유지합니다. create: true로 새로 만드는 파일은 항상 UTF-8 with BOM과 LF입니다.',
  'help.errors.intro':
    '도구 오류는 isError: true로 반환되며 content[0].text에 JSON {code, message, details}가 들어갑니다. code와 details의 키는 번역되지 않고 message와 warnings는 현지화됩니다. details.help는 help 도구를 호출할 인수이며 예: {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': '오류 코드',
  'help.errors.warningsHeading': '경고 코드',
  'help.i18n.intro': '내장 언어: en(기본), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    '서버는 사용자의 대화 언어를 안정적으로 추론할 수 없습니다. 기본값에 의존하지 말고 매 도구 호출마다 대화 언어에 맞는 lang 인수를 전달하세요(예: 한국어는 ko).',
  'help.i18n.priorityHeading': '언어 우선순위',
  'help.i18n.priority':
    '해석 순서: 도구의 lang 인수, 다음 HTTP Accept-Language, 마지막 서버 --lang. 명시적 lang은 나머지를 덮어씁니다. 지원하지 않거나 일치하지 않는 태그는 오류 없이 --lang(기본 en)으로 폴백합니다. 응답에는 Content-Language가 포함됩니다.',
  'help.i18n.matchingHeading': '일치 규칙',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans, zh-SG는 zh-Hans-CN에 일치합니다. zh-TW, zh-Hant, zh-HK는 zh-Hant-TW에 일치합니다. en-US와 en-GB는 en에 일치합니다. pt-BR은 pt에 일치합니다. ja, ko, fr, de, es, ru는 그대로 일치합니다.',
  'help.i18n.scopeHeading': '현지화 범위',
  'help.i18n.scope':
    '현지화 대상: 도움말 내용, CLI 메시지, 도구와 인수 설명, instructions, 텍스트 요약, 경고, 오류 메시지. 번역하지 않음: 도구 이름, 인수와 필드 이름, CLI 옵션 이름, 오류/경고 코드, 열거 값, 쿼리 필드와 연산자, 프로토콜 메서드 이름, details 키.',
  'help.concepts.body':
    '문서에는 scriptInfo 원본 줄, 23개 필드의 styles, 10개 필드의 events, 읽기 전용 attachments와 unknownSections, warnings가 포함됩니다. SRT 문서의 formats는 null이며 scriptInfo, styles, attachments, unknownSections는 항상 비어 있고, 이벤트는 항상 dialogue이며 layer는 0, style/name/effect는 빈 문자열, 여백은 0, 여러 줄 텍스트는 줄바꿈으로 연결됩니다. source.revision은 원본 파일 바이트의 sha256입니다. 쓰기는 expectedRevision을 동반한 전체 문서 의미론이며 ASS의 변경되지 않은 줄은 원본 바이트를 유지하고, 변경된 줄은 원래 Format 순서로 다시 직렬화하며, 새 엔티티는 해당 섹션에 추가됩니다. attachments, unknownSections, 건너뛴 줄은 수정되지 않습니다. SRT의 변경되지 않은 cue는 원본 타임라인 줄과 텍스트 줄을 유지하며, 번호는 항상 최종 순서대로 1부터 연속 재번호됩니다.',
  'help.options.intro':
    '사용법: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version.',
  'help.tools.intro':
    '개별 도구의 경우 topic="tool:<name>" 및 section="examples", "input" 또는 "output"을 지정합니다.',

  // 지침 및 요약
  instructions:
    'help의 topic을 "tool:<name>" 또는 "query"로 지정합니다. lang에는 대화 언어를 설정합니다.',
  'summary.list': '자막 파일 {count}개를 찾았습니다',
  'summary.read': '{path}을(를) 읽었습니다: 이벤트 {events}개, revision {revision}',
  'summary.query': '{files}개 파일에서 {returned}행을 반환했습니다',
  'summary.write': '{path}에 기록했습니다(revision {revision})',
  'summary.write.noop': '{path}에 변경이 없어 디스크에 쓰지 않았습니다',
  'summary.render': '{path} @ {time} 렌더링됨, {width}x{height}, 활성 이벤트 {active}개',
  'summary.render.artifact': '산출물: {url}(만료 {expiresAt})',
  'summary.render.downscaled': '인라인 이미지를 {width}x{height}로 축소했습니다',
  'summary.script': '스크립트가 {elapsedMs} ms에 완료되었습니다. 호스트 호출 {hostCalls}회',
  'render.artifact.description': '{width}x{height} 원본 렌더링 산출물, 만료 {expiresAt}',
  'cli.unknownCommand': '알 수 없는 명령: {command}',
  'cli.unknownOption': '알 수 없는 옵션: {option}',
  'cli.unexpectedArgument': '예상치 못한 인수: {argument}',
  'cli.missingRoot': '필수 옵션이 없습니다: --root <dir>',
  'cli.nonLoopbackRequiresToken': '비루프백 호스트에는 --token이 필요합니다',
  'cli.invalidOption': '{option}의 값이 올바르지 않습니다',
  'cli.serverStarted': 'subtitle-edit-mcp가 {url}에서 수신 중입니다',
  'cli.relayPairing':
    '터미널에서 aegisub-mcp로 시작하는 줄 전체를 복사하여 Aegisub Web의 MCP 사이드바에 붙여넣으세요.',
  'cli.usage': '사용법',
  'cli.commands': '명령',
  'cli.helpTopicMissing': '알 수 없는 도움말 주제: {topic}',
  'cli.availableTopics': '사용 가능한 주제',

  // 도움말 구조 제목
  'help.heading.summary': '요약',
  'help.heading.input': '입력',
  'help.heading.output': '출력',
  'help.heading.errors': '오류',
  'help.heading.examples': '예제',
  'help.heading.parameters': '인수',
  'help.heading.outputFields': '결과 필드',
  'help.heading.related': '관련 주제',
  'help.heading.fields': '필드',
  'help.heading.operators': '연산자',
  'help.heading.limits': '제한',
  'help.heading.modes': '캡처 모드',
  'help.heading.background': '배경',
  'help.heading.browser': '브라우저 확인',
  'help.heading.delivery': '이미지 전달',
  'help.heading.ctx': 'ctx API',
  'help.heading.priority': '언어 우선순위',
  'help.heading.matching': '일치 규칙',
  'help.heading.scope': '현지화 범위',
  'help.table.type': '유형',
  'help.table.description': '설명',
  'help.table.option': '옵션',
  'help.table.code': '코드',
  'help.table.meaning': '의미',
  'help.table.default': '기본값',
  'help.table.field': '필드',
  'help.table.topic': '주제',
  'help.value.none': '이 섹션에 추가 내용이 없습니다.',
  'help.tool.schema':
    '?는 선택 사항입니다. 전체 JSON 스키마는 section="input" 또는 "output"으로 확인합니다.',

  // 쿼리 필드 설명
  'help.field.path': '루트 기준 상대 파일 경로입니다.',
  'help.field.id': '현재 revision 내에서 고유한 이벤트 id입니다.',
  'help.field.type': '이벤트 유형: dialogue 또는 comment.',
  'help.field.layer': '이벤트 레이어입니다. SRT에서는 항상 0입니다.',
  'help.field.startMs': '시작 시간(밀리초)입니다.',
  'help.field.endMs': '종료 시간(밀리초)입니다.',
  'help.field.durationMs': '파생 길이(밀리초, endMs - startMs)입니다.',
  'help.field.style': '스타일 이름입니다. SRT에서는 항상 빈 문자열입니다.',
  'help.field.name': 'ASS Name 필드(화자 또는 배역)입니다. SRT에서는 항상 빈 문자열입니다.',
  'help.field.marginL': '왼쪽 여백입니다. SRT에서는 항상 0입니다.',
  'help.field.marginR': '오른쪽 여백입니다. SRT에서는 항상 0입니다.',
  'help.field.marginV': '세로 여백입니다. SRT에서는 항상 0입니다.',
  'help.field.effect': '효과 텍스트입니다. SRT에서는 항상 빈 문자열입니다.',
  'help.field.text':
    '오버라이드 태그를 포함한 원본 ASS 텍스트입니다. SRT는 cue 원본 텍스트(여러 줄은 줄바꿈으로 연결)입니다.',
  'help.field.plainText':
    '태그를 제거한 일반 텍스트입니다. ASS는 오버라이드 태그를 제거하고 SRT는 <...>와 {...} 태그도 제거합니다.',
  'help.field.sourceLine':
    '원본 파일에서 이벤트가 시작하는 줄 번호입니다. SRT는 cue 시작 줄(번호 줄이 있으면 번호 줄)입니다.',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': '정수',
  'help.field.string': '문자열',
  'help.query.exampleNote':
    '시간 범위 겹침: startMs < rangeEnd AND endMs > rangeStart. 완전 포함: startMs >= rangeStart AND endMs <= rangeEnd.',
}
