import type { MessageKey } from './en.ts'

export const ru: Record<MessageKey, string> = {
  // Ошибки
  'error.INVALID_ARGUMENT': 'Недопустимый аргумент',
  'error.INVALID_DOCUMENT': 'Недопустимый документ субтитров',
  'error.TOPIC_NOT_FOUND': 'Тема справки не найдена',
  'error.QUERY_TOO_COMPLEX': 'Запрос превышает ограничения сложности',
  'error.PATH_INVALID': 'Недопустимый путь',
  'error.PATH_OUTSIDE_ROOT': 'Путь выходит за пределы разрешённого корневого каталога',
  'error.NOT_FOUND': 'Файл или каталог не найден',
  'error.NOT_A_DIRECTORY': 'Путь не является каталогом',
  'error.ALREADY_EXISTS': 'Файл уже существует',
  'error.UNSUPPORTED_FORMAT': 'Неподдерживаемый формат субтитров',
  'error.UNSUPPORTED_ENCODING': 'Неподдерживаемая или не декодируемая кодировка текста',
  'error.UNSUPPORTED_EVENT_FORMAT': 'Неподдерживаемый формат событий',
  'error.TOO_MANY_EVENTS': 'Слишком много событий субтитров',
  'error.FILE_TOO_LARGE': 'Файл превышает ограничение размера',
  'error.PARSE_ERROR': 'Не удалось разобрать файл субтитров',
  'error.READ_FAILED': 'Не удалось прочитать файл субтитров',
  'error.REVISION_CONFLICT': 'Файл был изменён после чтения',
  'error.STYLE_IN_USE': 'Нельзя удалить стиль, на который всё ещё ссылаются события',
  'error.READ_ONLY': 'Сервер работает в режиме только для чтения',
  'error.SCRIPT_DISABLED': 'Выполнение скриптов отключено',
  'error.SCRIPT_ERROR': 'Ошибка выполнения скрипта',
  'error.SCRIPT_ERROR.syntax': 'В скрипте есть синтаксическая ошибка',
  'error.SCRIPT_ERROR.runtime': 'Скрипт вызвал необработанное исключение',
  'error.SCRIPT_ERROR.not_function': 'Скрипт должен вычисляться в функциональное выражение',
  'error.SCRIPT_ERROR.serialize': 'Результат скрипта не сериализуется в JSON',
  'error.SCRIPT_TIMEOUT': 'Превышено время выполнения скрипта',
  'error.SCRIPT_LIMIT_EXCEEDED': 'Скрипт превысил ограничения выполнения',
  'error.RENDER_DISABLED': 'Рендеринг предпросмотра отключён',
  'error.RENDERER_UNAVAILABLE': 'Нет доступного браузера Chrome или Chromium',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'Неподдерживаемый формат фона',
  'error.BACKGROUND_DECODE_FAILED': 'Не удалось декодировать фоновое изображение или видео',
  'error.TIMESTAMP_OUT_OF_RANGE': 'Метка времени вне допустимого диапазона',
  'error.RENDER_FAILED': 'Не удалось отрендерить предпросмотр',
  'error.RENDER_TIMEOUT': 'Превышено время рендеринга предпросмотра',
  'error.WRITE_FAILED': 'Не удалось записать файл субтитров',

  // Предупреждения
  'warn.ENCODING_NO_BOM': 'В файле нет метки порядка байтов; используется декодирование UTF-8',
  'warn.SKIPPED_STYLE_LINE': 'Пропущена недопустимая строка стиля',
  'warn.SKIPPED_EVENT_LINE': 'Пропущена недопустимая строка события',
  'warn.SKIPPED_SRT_BLOCK': 'Пропущен недопустимый блок субтитров SRT',
  'warn.LEGACY_FORMAT_ALIAS': 'В формате событий используются устаревшие псевдонимы полей',
  'warn.DUPLICATE_STYLE': 'Повторяющееся имя стиля',
  'warn.UNKNOWN_STYLE': 'Событие ссылается на неопределённый стиль',
  'warn.TIME_PRECISION_TRUNCATED': 'Точность миллисекунд усечена до сотых секунды',
  'warn.NO_ACTIVE_EVENTS': 'На этой метке времени нет активных событий субтитров',
  'warn.INLINE_DOWNSCALED':
    'Изображение уменьшено до {width}x{height} для соблюдения лимита встроенного размера',
  'warn.FONT_FALLBACK': 'Шрифт «{font}» недоступен; использован резервный шрифт',

  // Названия инструментов
  'tool.help.title': 'Справка',
  'tool.list_subtitles.title': 'Список субтитров',
  'tool.read_subtitle.title': 'Чтение субтитров',
  'tool.query_events.title': 'Запрос событий',
  'tool.render_preview.title': 'Рендер предпросмотра',
  'tool.write_subtitle.title': 'Запись субтитров',
  'tool.run_script.title': 'Запуск скрипта',

  // Описания инструментов
  'tool.help.desc':
    'Возвращает встроенную справку по инструментам, аргументам, опциям CLI, синтаксису запросов, рендерингу и песочнице. При любых сомнениях сначала вызывайте этот инструмент.',
  'tool.list_subtitles.desc':
    'Перечисляет файлы субтитров ASS и SRT в корневом каталоге. Если аргументы неясны, вызовите help с topic "tool:list_subtitles".',
  'tool.read_subtitle.desc':
    'Читает и разбирает полный документ ASS или SRT вместе с revision. Если структура ответа неясна, вызовите help с topic "tool:read_subtitle".',
  'tool.query_events.desc':
    'Запрашивает события субтитров через структурированный JSON AST: ключевые слова, фильтры по полям, временные диапазоны и логические операторы. Если поля или операторы неясны, вызовите help с topic "query".',
  'tool.render_preview.desc':
    'Рендерит снимок предпросмотра ASS или SRT на указанной метке времени с фоном-цветом, изображением или видео в режимах full, background и subtitles. Если аргументы или доставка изображения неясны, вызовите help с topic "render".',
  'tool.write_subtitle.desc':
    'Записывает полный документ на диск с контролем конкурентности expectedRevision и минимальным изменением строк. Если поля или семантика записи неясны, вызовите help с topic "tool:write_subtitle".',
  'tool.run_script.desc':
    'Выполняет одну функцию JavaScript в изолированной песочнице с управляемым API ctx для запросов, обработки и записи. Если API песочницы или ограничения неясны, вызовите help с topic "script".',

  // Аргументы
  'param.lang':
    'Тег языка BCP 47 для этого вызова; рекомендуется передавать язык диалога пользователя, например ru.',
  'param.path': 'Путь к субтитрам внутри корня (в стиле POSIX).',
  'param.directory': 'Путь к каталогу внутри корня (в стиле POSIX).',
  'param.recursive': 'Рекурсивно обходить подкаталоги.',
  'param.limit': 'Максимальное число возвращаемых результатов.',
  'param.offset': 'Смещение первой возвращаемой строки.',
  'param.includeTotal': 'Возвращать общее число подходящих строк.',
  'param.topic': 'Тема справки; по умолчанию overview.',
  'param.section': 'Раздел справки для возврата; по умолчанию all.',
  'param.select': 'Поля для проекции (не менее одного); path всегда включается.',
  'param.where': 'JSON AST условия; если не указан, подходят все события.',
  'param.orderBy':
    'Сортировка, не более 3 пунктов; по умолчанию добавляются path asc и sourceLine asc.',
  'param.document':
    'Полный документ для записи (schemaVersion 1, с scriptInfo, styles и events; в SRT используются только events[].type, startMs, endMs и text).',
  'param.expectedRevision': 'revision, полученная при чтении файла; обязательна при обновлении.',
  'param.create':
    'true создаёт новый файл; завершается ошибкой, если файл уже существует или отсутствует родительский каталог.',
  'param.timestampMs':
    'Метка времени рендеринга в миллисекундах; выбирает активные события и позицию видео.',
  'param.viewport': 'Размеры выходного холста в пикселях, с width и height.',
  'param.mode':
    'Режим захвата: full (фон + субтитры), background (без субтитров) или subtitles (только субтитры на прозрачном фоне).',
  'param.background': 'Источник фона: none, color, image или video.',
  'param.browserPath':
    'Необязательный абсолютный путь к исполняемому файлу Chrome/Chromium, только для этого запроса рендеринга.',
  'param.format': 'Формат выходного изображения: png, jpeg или webp.',
  'param.quality': 'Качество JPEG/WebP от 1 до 100; по умолчанию 90.',
  'param.delivery': 'Способ доставки изображения: auto, inline или file.',
  'param.code': 'Одно выражение функции JavaScript, например (ctx, args) => result.',
  'param.args': 'JSON-данные, передаваемые функции скрипта.',
  'param.limits':
    'Ограничения выполнения; их можно только ужесточить относительно ограничений сервера; значения выше верхнего предела ограничиваются им.',
  'param.pathQuery': 'Путь к одному файлу для запроса; взаимоисключающий с directory.',
  'param.directoryQuery':
    'Путь к каталогу для запроса; по умолчанию "."; взаимоисключающий с path.',

  // Опции CLI
  'option.--root.desc':
    'Корневой каталог, ограничивающий весь доступ к файлам; обязателен для serve.',
  'option.--host.desc':
    'Адрес прослушивания; по умолчанию 127.0.0.1; для нелокального адреса требуется --token.',
  'option.--port.desc': 'Порт прослушивания; по умолчанию 7801.',
  'option.--read-only.desc':
    'Разрешает только чтение, список, запросы и рендеринг; запрещает запись.',
  'option.--token.desc': 'Требует заголовок Authorization: Bearer <token> в каждом HTTP-запросе.',
  'option.--backup.desc': 'Создаёт резервную копию .bak рядом с файлом перед перезаписью.',
  'option.--lang.desc': 'Язык ответов по умолчанию; по умолчанию en.',
  'option.--max-events.desc':
    'Максимальное число событий в одном файле субтитров; по умолчанию 20000.',
  'option.--max-file-size.desc':
    'Максимальный размер файла субтитров в байтах; по умолчанию 67108864.',
  'option.--no-script.desc': 'Отключает run_script и убирает его из tools/list.',
  'option.--script-timeout-ms.desc':
    'Ограничение времени выполнения скрипта в мс; по умолчанию 2000, максимум 10000.',
  'option.--script-memory-mb.desc':
    'Ограничение памяти скрипта в MiB; по умолчанию 32, максимум 256.',
  'option.--no-render.desc': 'Отключает render_preview и убирает его из tools/list.',
  'option.--render-max-width.desc':
    'Максимальная ширина предпросмотра в пикселях; по умолчанию 1920, максимум 4096.',
  'option.--render-max-height.desc':
    'Максимальная высота предпросмотра в пикселях; по умолчанию 1080, максимум 4096.',
  'option.--render-inline-max-bytes.desc':
    'Ограничение в байтах для исходного изображения, возвращаемого встроенно; по умолчанию 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    'Срок действия подписанной ссылки на артефакт рендера в минутах; по умолчанию 15.',
  'option.--render-timeout-ms.desc':
    'Ограничение времени одного рендера в мс; по умолчанию 10000, максимум 60000.',
  'option.--help.desc': 'Показывает справку CLI; эквивалентно help overview.',
  'option.--version.desc': 'Показывает версию сервера.',
  'option.--format.desc': 'Формат вывода команды help: text или json; по умолчанию text.',

  // Темы справки
  'help.topic.overview.title': 'Обзор',
  'help.topic.overview.summary': 'Обзор сервиса, инструменты, опции CLI и указатель справки.',
  'help.topic.workflow.title': 'Рабочий процесс',
  'help.topic.workflow.summary':
    'Типичные сценарии чтения, запроса, рендеринга, записи и скриптов.',
  'help.topic.tools.title': 'Инструменты',
  'help.topic.tools.summary': 'Список всех инструментов MCP с описаниями.',
  'help.topic.options.title': 'Опции',
  'help.topic.options.summary': 'Все команды и опции CLI.',
  'help.topic.query.title': 'Синтаксис запросов',
  'help.topic.query.summary': 'Поля, операторы, структура AST и примеры query_events.',
  'help.topic.render.title': 'Рендеринг',
  'help.topic.render.summary':
    'Аргументы render_preview, фоны, режимы захвата и доставка изображения.',
  'help.topic.script.title': 'Скрипты в песочнице',
  'help.topic.script.summary': 'Контракт run_script, API ctx, ограничения и примеры.',
  'help.topic.encoding.title': 'Кодировка',
  'help.topic.encoding.summary':
    'Определение кодировки, правила BOM, предупреждения и значения по умолчанию для новых файлов.',
  'help.topic.errors.title': 'Ошибки и предупреждения',
  'help.topic.errors.summary': 'Коды ошибок и предупреждений, структура details.help.',
  'help.topic.i18n.title': 'Языки',
  'help.topic.i18n.summary': 'Поддерживаемые языки, согласование языка и рекомендации для агентов.',
  'help.topic.concepts.title': 'Модель данных',
  'help.topic.concepts.summary':
    'Модель документа, revision, полная запись документа и минимальное изменение строк.',

  // Тексты справки
  'help.hint':
    'Если что-то неясно по инструменту, аргументу, полю, оператору запроса, опции рендеринга, API песочницы или ошибке, сначала вызовите инструмент help. CLI: subtitle-edit-mcp help; HTTP: GET /help.',
  'help.overview.intro':
    'subtitle-edit-mcp читает, запрашивает, рендерит и записывает локальные файлы субтитров ASS и SRT через HTTP MCP без сохранения состояния (протокол 2026-07-28).',
  'help.overview.commandsHeading': 'Команды',
  'help.overview.toolsHeading': 'Инструменты',
  'help.overview.optionsHeading': 'Опции CLI',
  'help.overview.topicsHeading': 'Темы справки',
  'help.overview.endpointHeading': 'Конечные точки',
  'help.workflow.steps':
    '1. При любых сомнениях сначала вызовите help.\n2. С помощью list_subtitles найдите файлы .ass и .srt в корне.\n3. С помощью read_subtitle получите полный документ и source.revision.\n4. При необходимости используйте query_events для точечных запросов или run_script для собственной обработки.\n5. При необходимости используйте render_preview для снимка на метке времени (фон: цвет, изображение или видео).\n6. Измените документ (семантика полного документа: опущенные события и стили удаляются).\n7. Вызовите write_subtitle с expectedRevision; при REVISION_CONFLICT перечитайте файл и повторите.',
  'help.query.intro':
    'query_events принимает только JSON AST; SQL-текст и динамическое вычисление отклоняются. Корень — это предикат или логический узел с op "and", "or" или "not".',
  'help.query.fieldsHeading': 'Поля',
  'help.query.operatorsHeading': 'Операторы',
  'help.query.operators':
    'Числовые поля: eq, neq, gt, gte, lt, lte, between, in, notIn. Строковые и перечисляемые поля: eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. Сравнение строк по умолчанию учитывает регистр; caseSensitive: false его игнорирует. matches использует линейный движок в стиле RE2 с флагами i, m, s и шаблоном до 200 символов; обратные ссылки и просмотр вперёд/назад запрещены.',
  'help.query.limitsHeading': 'Ограничения',
  'help.query.limits':
    'and/or — не более 32 элементов; глубина 8; всего 64 узла; in/notIn — до 100 значений; строка — до 512 символов; orderBy — до 3 пунктов; limit — от 1 до 500 (по умолчанию 50). Нарушение ограничений размера возвращает QUERY_TOO_COMPLEX. Сканируется не более 1000 файлов и 20000 событий; truncated равен true только при достижении предела сканирования.',
  'help.query.exampleHeading': 'Пример',
  'help.render.modesHeading': 'Режимы захвата',
  'help.render.modes':
    'full (по умолчанию): фон или кадр видео с субтитрами. background: только фон, субтитры не разбираются. subtitles: только субтитры на прозрачном холсте, без фона, только png или webp.',
  'help.render.backgroundHeading': 'Фон',
  'help.render.background':
    'type может быть none (прозрачный; для JPEG — чёрный), color (#RRGGBB или #RRGGBBAA), image (PNG, JPEG, WebP) или video (MP4, WebM, MKV; позиционируется на timestampMs и возвращает background.seekMs). fit поддерживает contain (по умолчанию), cover и stretch.',
  'help.render.browserHeading': 'Поиск браузера',
  'help.render.browser':
    'Сервер никогда не ищет браузер при запуске. Это делают только render_preview или ctx.renderPreview: сначала проверяется browserPath, иначе автоматически определяется Chrome и успешный результат кэшируется. browserPath должен быть абсолютным путём к исполняемому файлу Chrome/Chromium и может находиться вне --root. Неудачные попытки не кэшируются. С --no-render браузер вообще не проверяется.',
  'help.render.deliveryHeading': 'Доставка изображения',
  'help.render.delivery':
    'auto: если закодированный размер не превышает --render-inline-max-bytes, возвращается встроенное MCP image; иначе — уменьшенное встроенное изображение и ссылка на подписанный артефакт. inline: всегда встроенно, при необходимости с уменьшением, без артефакта. file: только подписанный resource_link. Подписанный URL: /renders/{id}?expires=&sig=, срок действия задаёт --render-artifact-ttl-minutes.',
  'help.script.intro':
    'run_script вычисляет одно выражение функции (ctx, args) => result в новом изолированном подпроцессе без доступа к файловой системе, сети, процессам, модулям и таймерам; eval, Function и WebAssembly запрещены.',
  'help.script.ctxHeading': 'API ctx',
  'help.script.ctx':
    'Все методы ctx асинхронны и используют схемы инструментов: help, listSubtitles, readSubtitle, queryEvents, renderPreview (доставка принудительно file), writeSubtitle. ctx.runScript отсутствует. Каждый вызов заново проверяет аргументы, пути, revision и правила только чтения; результаты передаются глубокой копией через JSON.',
  'help.script.limitsHeading': 'Ограничения и ошибки',
  'help.script.limits':
    'По умолчанию: таймаут 2000 мс (макс. 10000), память 32 MiB (макс. 256), код 64 KiB, вход и выход по 1 MiB, вызовы хоста 100 (макс. 500). limits может только ужесточать ограничения сервера. Непойманная бизнес-ошибка сохраняет свой code; остальные сбои дают SCRIPT_ERROR.',
  'help.encoding.body':
    'Любой файл без BOM выдаёт ENCODING_NO_BOM и декодируется как UTF-8; ошибка декодирования возвращает UNSUPPORTED_ENCODING с ENCODING_NO_BOM в details.warnings. Файлы с BOM используют UTF-8, UTF-16LE или UTF-16BE по BOM. При перезаписи сохраняются исходная кодировка, BOM и переводы строк; create: true всегда создаёт UTF-8 with BOM и LF.',
  'help.errors.intro':
    'Ошибка инструмента возвращает isError: true, а content[0].text содержит JSON {code, message, details}. code и ключи details не переводятся; message и warnings локализуются. details.help содержит аргументы для вызова help, например {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': 'Коды ошибок',
  'help.errors.warningsHeading': 'Коды предупреждений',
  'help.i18n.intro':
    'Встроенные языки: en (по умолчанию), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    'Сервер не может надёжно определить язык диалога пользователя. Передавайте аргумент lang при каждом вызове инструмента (например, ru), не полагаясь на значение по умолчанию.',
  'help.i18n.priorityHeading': 'Приоритет языков',
  'help.i18n.priority':
    'Порядок: аргумент lang инструмента, затем HTTP Accept-Language, затем --lang сервера. Явный lang переопределяет остальные; неподдерживаемый или несовпадающий тег без ошибки откатывается к --lang (по умолчанию en). Ответ содержит Content-Language.',
  'help.i18n.matchingHeading': 'Правила сопоставления',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans и zh-SG соответствуют zh-Hans-CN; zh-TW, zh-Hant и zh-HK — zh-Hant-TW; en-US и en-GB — en; pt-BR — pt; ja, ko, fr, de, es и ru соответствуют сами себе.',
  'help.i18n.scopeHeading': 'Область локализации',
  'help.i18n.scope':
    'Локализуются: справка, сообщения CLI, описания инструментов и аргументов, instructions, сводки, предупреждения и сообщения об ошибках. Не переводятся: имена инструментов, аргументов и полей, опции CLI, коды ошибок и предупреждений, значения перечислений, поля и операторы запросов, методы протокола и ключи details.',
  'help.concepts.body':
    'Документ содержит необработанные строки scriptInfo, styles из 23 полей, events из 10 полей, доступные только для чтения attachments и unknownSections, а также warnings. В SRT-документах formats равно null, scriptInfo, styles, attachments и unknownSections всегда пусты, события всегда dialogue с layer 0, пустыми style/name/effect, нулевыми полями и многострочным текстом через переводы строк. source.revision — это sha256 исходных байтов файла. Запись следует семантике полного документа с expectedRevision: в ASS неизменённые строки сохраняют исходные байты, изменённые строки сериализуются заново в порядке Format, новые сущности добавляются в свой раздел; attachments, unknownSections и пропущенные строки никогда не изменяются; в SRT неизменённые cue сохраняют исходные строки времени и текста, а нумерация всегда пересчитывается от 1 до N в итоговом порядке.',
  'help.options.intro':
    'Использование: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version.',
  'help.tools.intro':
    'Полную документацию по аргументам, результатам, ошибкам и примерам смотрите в help(topic: "tool:<name>").',

  // Инструкции и сводки
  instructions:
    'Этот сервер читает и записывает локальные файлы субтитров ASS и SRT, а также рендерит снимки предпросмотра на заданной метке времени. Если что-то неясно по инструментам, аргументам, полям, синтаксису запросов, опциям рендеринга, API песочницы или обработке ошибок, сначала вызовите инструмент help; CLI: subtitle-edit-mcp help; HTTP: GET /help. Язык: язык ответов по умолчанию — en. Определите язык диалога пользователя и передавайте его тег BCP 47 в аргументе lang при каждом вызове инструмента (например, ru), чтобы справка, сводки, предупреждения и ошибки совпадали с языком диалога. Сценарий редактирования: list_subtitles -> read_subtitle для получения revision -> изменение документа -> write_subtitle с expectedRevision. Запись использует семантику полного документа: опущенные события и стили удаляются. Сценарий предпросмотра: render_preview с path, timestampMs, viewport и при необходимости фоном-изображением или видео.',
  'summary.help': 'Справка по {topic} ({lang})',
  'summary.list': 'Найдено файлов субтитров: {count}',
  'summary.read': 'Прочитано {path}: событий {events}, revision {revision}',
  'summary.query': 'Возвращено строк: {returned} из файлов: {files}',
  'summary.write': 'Записано {path} (revision {revision})',
  'summary.write.noop': '{path} не изменён, запись на диск не выполнялась',
  'summary.render': 'Отрендерено {path} @ {time}, {width}x{height}, активных событий: {active}',
  'summary.render.artifact': 'Артефакт: {url} (действует до {expiresAt})',
  'summary.render.downscaled': 'Встроенное изображение уменьшено до {width}x{height}',
  'summary.script': 'Скрипт завершён за {elapsedMs} мс, вызовов хоста: {hostCalls}',
  'render.artifact.description':
    'Оригинальный артефакт рендера {width}x{height}, действителен до {expiresAt}',
  'cli.unknownCommand': 'Неизвестная команда: {command}',
  'cli.unknownOption': 'Неизвестная опция: {option}',
  'cli.unexpectedArgument': 'Неожиданный аргумент: {argument}',
  'cli.missingRoot': 'Отсутствует обязательная опция: --root <dir>',
  'cli.nonLoopbackRequiresToken': 'Для нелокального адреса прослушивания требуется --token',
  'cli.invalidOption': 'Недопустимое значение {option}',
  'cli.serverStarted': 'subtitle-edit-mcp слушает {url}',
  'cli.usage': 'Использование',
  'cli.commands': 'Команды',
  'cli.helpTopicMissing': 'Неизвестная тема справки: {topic}',
  'cli.availableTopics': 'Доступные темы',

  // Структура справки
  'help.heading.summary': 'Сводка',
  'help.heading.input': 'Вход',
  'help.heading.output': 'Выход',
  'help.heading.errors': 'Ошибки',
  'help.heading.examples': 'Примеры',
  'help.heading.parameters': 'Параметры',
  'help.heading.outputFields': 'Поля результата',
  'help.heading.related': 'Связанные темы',
  'help.heading.fields': 'Поля',
  'help.heading.operators': 'Операторы',
  'help.heading.limits': 'Ограничения',
  'help.heading.modes': 'Режимы захвата',
  'help.heading.background': 'Фон',
  'help.heading.browser': 'Поиск браузера',
  'help.heading.delivery': 'Доставка изображения',
  'help.heading.ctx': 'API ctx',
  'help.heading.priority': 'Приоритет языков',
  'help.heading.matching': 'Правила сопоставления',
  'help.heading.scope': 'Область локализации',
  'help.table.parameter': 'Параметр',
  'help.table.type': 'Тип',
  'help.table.required': 'Обязательный',
  'help.table.description': 'Описание',
  'help.table.option': 'Опция',
  'help.table.code': 'Код',
  'help.table.meaning': 'Значение',
  'help.table.default': 'По умолчанию',
  'help.table.field': 'Поле',
  'help.table.topic': 'Тема',
  'help.value.yes': 'да',
  'help.value.no': 'нет',
  'help.value.none': 'В этом разделе нет дополнительных сведений.',
  'help.tool.invocation': 'Вызов: tools/call {name} со следующими аргументами.',

  // Поля запроса
  'help.field.path': 'Относительный путь к файлу от корня.',
  'help.field.id': 'Уникальный id события в текущей revision.',
  'help.field.type': 'Тип события: dialogue или comment.',
  'help.field.layer': 'Слой события; в SRT всегда 0.',
  'help.field.startMs': 'Время начала в миллисекундах.',
  'help.field.endMs': 'Время окончания в миллисекундах.',
  'help.field.durationMs': 'Производная длительность в миллисекундах (endMs - startMs).',
  'help.field.style': 'Имя стиля; в SRT пустая строка.',
  'help.field.name': 'Поле Name в ASS (говорящий или персонаж); в SRT пустая строка.',
  'help.field.marginL': 'Левое поле; в SRT всегда 0.',
  'help.field.marginR': 'Правое поле; в SRT всегда 0.',
  'help.field.marginV': 'Вертикальное поле; в SRT всегда 0.',
  'help.field.effect': 'Текст эффекта; в SRT пустая строка.',
  'help.field.text':
    'Исходный текст ASS с тегами переопределения; в SRT — исходный текст cue с переводами строк.',
  'help.field.plainText':
    'Простой текст без тегов: ASS удаляет теги переопределения, SRT дополнительно удаляет <...> и {...}.',
  'help.field.sourceLine':
    'Номер начальной строки события в исходном файле; в SRT — начальная строка cue (строка номера, если есть).',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': 'целое число',
  'help.field.string': 'строка',
  'help.query.exampleNote':
    'Пересечение интервалов: startMs < rangeEnd AND endMs > rangeStart; полное вхождение: startMs >= rangeStart AND endMs <= rangeEnd.',
  'help.render.exampleHeading': 'Пример',
  'help.script.exampleHeading': 'Пример',
}
