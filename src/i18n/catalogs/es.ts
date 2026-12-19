import type { MessageKey } from './en.ts'

export const es: Record<MessageKey, string> = {
  // Errores
  'error.INVALID_ARGUMENT': 'Argumento no válido',
  'error.INVALID_DOCUMENT': 'Documento de subtítulos no válido',
  'error.TOPIC_NOT_FOUND': 'Tema de ayuda no encontrado',
  'error.QUERY_TOO_COMPLEX': 'La consulta supera los límites de complejidad',
  'error.PATH_INVALID': 'Ruta no válida',
  'error.PATH_OUTSIDE_ROOT': 'La ruta está fuera del directorio raíz permitido',
  'error.NOT_FOUND': 'Archivo o directorio no encontrado',
  'error.NOT_A_DIRECTORY': 'La ruta no es un directorio',
  'error.ALREADY_EXISTS': 'El archivo ya existe',
  'error.UNSUPPORTED_FORMAT': 'Formato de subtítulos no compatible',
  'error.UNSUPPORTED_ENCODING': 'Codificación de texto no compatible o no se puede decodificar',
  'error.UNSUPPORTED_EVENT_FORMAT': 'Formato de evento no compatible',
  'error.TOO_MANY_EVENTS': 'Demasiados eventos de subtítulos',
  'error.FILE_TOO_LARGE': 'El archivo supera el límite de tamaño',
  'error.PARSE_ERROR': 'Error al analizar el archivo de subtítulos',
  'error.READ_FAILED': 'Error al leer el archivo de subtítulos',
  'error.REVISION_CONFLICT': 'El archivo cambió después de leerlo',
  'error.STYLE_IN_USE': 'No se puede eliminar un estilo aún referenciado por eventos',
  'error.READ_ONLY': 'El servidor se ejecuta en modo de solo lectura',
  'error.SCRIPT_DISABLED': 'La ejecución de scripts está desactivada',
  'error.SCRIPT_ERROR': 'Error en la ejecución del script',
  'error.SCRIPT_ERROR.syntax': 'El script tiene un error de sintaxis',
  'error.SCRIPT_ERROR.runtime': 'El script lanzó una excepción no capturada',
  'error.SCRIPT_ERROR.not_function': 'El script debe evaluarse a una expresión de función',
  'error.SCRIPT_ERROR.serialize': 'El resultado del script no es serializable en JSON',
  'error.SCRIPT_TIMEOUT': 'Tiempo de ejecución del script agotado',
  'error.SCRIPT_LIMIT_EXCEEDED': 'El script supera los límites de ejecución',
  'error.RENDER_DISABLED': 'El renderizado de vistas previas está desactivado',
  'error.RENDERER_UNAVAILABLE': 'No hay ningún navegador Chrome o Chromium disponible',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'Formato de fondo no compatible',
  'error.BACKGROUND_DECODE_FAILED': 'Error al decodificar la imagen o el vídeo de fondo',
  'error.TIMESTAMP_OUT_OF_RANGE': 'Marca de tiempo fuera de rango',
  'error.RENDER_FAILED': 'Error al renderizar la vista previa',
  'error.RENDER_TIMEOUT': 'Tiempo de renderizado de la vista previa agotado',
  'error.WRITE_FAILED': 'Error al escribir el archivo de subtítulos',

  // Advertencias
  'warn.ENCODING_NO_BOM': 'El archivo no tiene marca de orden de bytes; se decodifica como UTF-8',
  'warn.SKIPPED_STYLE_LINE': 'Línea de estilo no válida omitida',
  'warn.SKIPPED_EVENT_LINE': 'Línea de evento no válida omitida',
  'warn.SKIPPED_SRT_BLOCK': 'Bloque de subtítulo SRT no válido omitido',
  'warn.LEGACY_FORMAT_ALIAS': 'El formato de evento usa alias de campos antiguos',
  'warn.DUPLICATE_STYLE': 'Nombre de estilo duplicado',
  'warn.UNKNOWN_STYLE': 'Un evento hace referencia a un estilo no definido',
  'warn.TIME_PRECISION_TRUNCATED': 'Precisión de milisegundos truncada a centésimas',
  'warn.NO_ACTIVE_EVENTS': 'No hay eventos de subtítulos activos en esta marca de tiempo',
  'warn.INLINE_DOWNSCALED':
    'Imagen reducida a {width}x{height} para cumplir el límite de tamaño en línea',
  'warn.FONT_FALLBACK': 'La fuente "{font}" no está disponible; se usó una fuente de reserva',

  // Títulos de herramientas
  'tool.help.title': 'Ayuda',
  'tool.list_subtitles.title': 'Listar subtítulos',
  'tool.read_subtitle.title': 'Leer subtítulo',
  'tool.query_events.title': 'Consultar eventos',
  'tool.render_preview.title': 'Renderizar vista previa',
  'tool.write_subtitle.title': 'Escribir subtítulo',
  'tool.run_script.title': 'Ejecutar script',

  // Descripciones de herramientas
  'tool.help.desc':
    'Consulta la ayuda integrada sobre herramientas, argumentos, opciones CLI, sintaxis de consulta, renderizado y sandbox. Si algo no está claro, llama primero a esta herramienta.',
  'tool.list_subtitles.desc':
    'Enumera los archivos de subtítulos ASS y SRT bajo la raíz. Si tienes dudas sobre los argumentos, llama a help con topic "tool:list_subtitles".',
  'tool.read_subtitle.desc':
    'Lee y analiza el documento ASS o SRT completo con su revision. Si tienes dudas sobre la estructura devuelta, llama a help con topic "tool:read_subtitle".',
  'tool.query_events.desc':
    'Consulta eventos de subtítulos con un AST JSON estructurado: palabras clave, filtros de campos, rangos de tiempo y operadores lógicos. Si tienes dudas sobre campos u operadores, llama a help con topic "query".',
  'tool.render_preview.desc':
    'Renderiza una captura de vista previa ASS o SRT en una marca de tiempo, con fondo de color, imagen o vídeo, en modos full, background y subtitles. Si tienes dudas sobre argumentos o entrega de imagen, llama a help con topic "render".',
  'tool.write_subtitle.desc':
    'Escribe el documento completo en disco con control de concurrencia expectedRevision y reescritura mínima de líneas. Si tienes dudas sobre campos o semántica de escritura, llama a help con topic "tool:write_subtitle".',
  'tool.run_script.desc':
    'Ejecuta una única función JavaScript en un sandbox aislado con la API ctx controlada para consultar, procesar y escribir. Si tienes dudas sobre la API o los límites, llama a help con topic "script".',

  // Argumentos
  'param.lang':
    'Etiqueta de idioma BCP 47 para esta llamada; se recomienda pasar el idioma de conversación del usuario, por ejemplo es.',
  'param.path': 'Ruta del subtítulo dentro de la raíz (estilo POSIX).',
  'param.directory': 'Ruta del directorio dentro de la raíz (estilo POSIX).',
  'param.recursive': 'Recorrer subdirectorios de forma recursiva.',
  'param.limit': 'Número máximo de resultados devueltos.',
  'param.offset': 'Desplazamiento de la primera fila devuelta.',
  'param.includeTotal': 'Devolver el número total de filas coincidentes.',
  'param.topic': 'Tema de ayuda; por defecto overview.',
  'param.section': 'Sección de ayuda a devolver; por defecto all.',
  'param.select': 'Campos a proyectar (al menos uno); path siempre se incluye.',
  'param.where': 'AST JSON de la condición; si se omite, coincide con todos los eventos.',
  'param.orderBy':
    'Ordenación, máximo 3 entradas; por defecto se añaden path asc y sourceLine asc.',
  'param.document':
    'Documento completo a escribir (schemaVersion 1, con scriptInfo, styles y events; en SRT solo se usan events[].type, startMs, endMs y text).',
  'param.expectedRevision': 'revision obtenida al leer el archivo; obligatoria para actualizar.',
  'param.create':
    'true crea un archivo nuevo; falla si ya existe o si el directorio superior no existe.',
  'param.timestampMs':
    'Marca de tiempo de renderizado en milisegundos; selecciona eventos activos y posiciona el vídeo.',
  'param.viewport': 'Dimensiones del lienzo de salida en píxeles, con width y height.',
  'param.mode':
    'Modo de captura: full (fondo + subtítulos), background (sin subtítulos) o subtitles (solo subtítulos sobre fondo transparente).',
  'param.background': 'Origen del fondo: none, color, image o video.',
  'param.browserPath':
    'Ruta absoluta opcional del ejecutable de Chrome/Chromium, solo para esta solicitud de renderizado.',
  'param.format': 'Formato de imagen de salida: png, jpeg o webp.',
  'param.quality': 'Calidad JPEG/WebP de 1 a 100; por defecto 90.',
  'param.delivery': 'Entrega de la imagen: auto, inline o file.',
  'param.code': 'Expresión de función JavaScript única, por ejemplo (ctx, args) => result.',
  'param.args': 'Datos JSON pasados a la función del script.',
  'param.limits':
    'Límites de ejecución; solo pueden restringir los límites del servidor; los valores superiores se limitan al máximo del servidor.',
  'param.pathQuery': 'Ruta de archivo único para la consulta; excluyente con directory.',
  'param.directoryQuery':
    'Ruta de directorio para la consulta; por defecto "."; excluyente con path.',

  // Opciones CLI
  'option.--root.desc':
    'Directorio raíz que limita todo acceso a archivos; obligatorio para serve.',
  'option.--host.desc':
    'Dirección de escucha; por defecto 127.0.0.1; una dirección no local exige --token.',
  'option.--port.desc': 'Puerto de escucha; por defecto 7801.',
  'option.--read-only.desc':
    'Permite solo lectura, listado, consulta y renderizado; rechaza escrituras.',
  'option.--token.desc': 'Exige Authorization: Bearer <token> en cada solicitud HTTP.',
  'option.--backup.desc': 'Crea una copia .bak junto al archivo antes de sobrescribirlo.',
  'option.--lang.desc': 'Idioma de respuesta por defecto; por defecto en.',
  'option.--max-events.desc':
    'Número máximo de eventos por archivo de subtítulos; por defecto 20000.',
  'option.--max-file-size.desc':
    'Tamaño máximo de un archivo de subtítulos en bytes; por defecto 67108864.',
  'option.--no-script.desc': 'Desactiva run_script y lo elimina de tools/list.',
  'option.--script-timeout-ms.desc':
    'Tiempo límite real por script en ms; por defecto 2000, máximo 10000.',
  'option.--script-memory-mb.desc':
    'Límite de memoria por script en MiB; por defecto 32, máximo 256.',
  'option.--no-render.desc': 'Desactiva render_preview y lo elimina de tools/list.',
  'option.--render-max-width.desc':
    'Ancho máximo de la vista previa en píxeles; por defecto 1920, máximo 4096.',
  'option.--render-max-height.desc':
    'Alto máximo de la vista previa en píxeles; por defecto 1080, máximo 4096.',
  'option.--render-inline-max-bytes.desc':
    'Límite en bytes de la imagen original devuelta en línea; por defecto 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    'Validez de la URL firmada de un renderizado en minutos; por defecto 15.',
  'option.--render-timeout-ms.desc':
    'Tiempo límite por renderizado en ms; por defecto 10000, máximo 60000.',
  'option.--help.desc': 'Muestra la ayuda de CLI; equivale a help overview.',
  'option.--version.desc': 'Muestra la versión del servidor.',
  'option.--format.desc': 'Formato de salida de help: text o json; por defecto text.',

  // Temas de ayuda
  'help.topic.overview.title': 'Descripción general',
  'help.topic.overview.summary':
    'Descripción del servicio, herramientas, opciones CLI e índice de ayuda.',
  'help.topic.workflow.title': 'Flujo de trabajo',
  'help.topic.workflow.summary':
    'Flujos comunes de lectura, consulta, renderizado, escritura y scripts.',
  'help.topic.tools.title': 'Herramientas',
  'help.topic.tools.summary': 'Lista de todas las herramientas MCP y sus descripciones.',
  'help.topic.options.title': 'Opciones',
  'help.topic.options.summary': 'Todos los comandos y opciones CLI.',
  'help.topic.query.title': 'Sintaxis de consulta',
  'help.topic.query.summary': 'Campos, operadores, estructura AST y ejemplos de query_events.',
  'help.topic.render.title': 'Renderizado',
  'help.topic.render.summary':
    'Argumentos de render_preview, fondos, modos de captura y entrega de imagen.',
  'help.topic.script.title': 'Scripts en sandbox',
  'help.topic.script.summary': 'Contrato de run_script, API ctx, límites y ejemplos.',
  'help.topic.encoding.title': 'Codificación',
  'help.topic.encoding.summary':
    'Detección de codificación, reglas BOM, advertencias y valores predeterminados de archivos nuevos.',
  'help.topic.errors.title': 'Errores y advertencias',
  'help.topic.errors.summary': 'Códigos de error y advertencia y estructura details.help.',
  'help.topic.i18n.title': 'Idiomas',
  'help.topic.i18n.summary':
    'Idiomas compatibles, negociación de idioma y recomendaciones para agentes.',
  'help.topic.concepts.title': 'Modelo de datos',
  'help.topic.concepts.summary':
    'Modelo de documento, revision, escritura completa y reescritura mínima.',

  // Cuerpo de la ayuda
  'help.hint':
    'Si tienes dudas sobre una herramienta, argumento, campo, operador de consulta, opción de renderizado, API sandbox o error, llama primero a la herramienta help. CLI: subtitle-edit-mcp help; HTTP: GET /help.',
  'help.overview.intro':
    'subtitle-edit-mcp lee, consulta, renderiza y escribe archivos de subtítulos ASS y SRT locales mediante MCP HTTP sin estado (protocolo 2026-07-28).',
  'help.overview.commandsHeading': 'Comandos',
  'help.overview.toolsHeading': 'Herramientas',
  'help.overview.optionsHeading': 'Opciones CLI',
  'help.overview.topicsHeading': 'Temas de ayuda',
  'help.overview.endpointHeading': 'Puntos de acceso',
  'help.workflow.steps':
    '1. Ante cualquier duda, llama primero a help.\n2. Usa list_subtitles para encontrar archivos .ass y .srt bajo la raíz.\n3. Usa read_subtitle para obtener el documento completo y source.revision.\n4. Opcional: query_events para consultas dirigidas o run_script para procesamiento personalizado.\n5. Opcional: render_preview para capturar una marca de tiempo con fondo de color, imagen o vídeo.\n6. Edita el documento (semántica de documento completo; los eventos y estilos omitidos se eliminan).\n7. Llama a write_subtitle con expectedRevision; ante REVISION_CONFLICT, vuelve a leer y reintenta.',
  'help.query.intro':
    'query_events solo acepta AST JSON; el texto SQL y la evaluación dinámica se rechazan. La raíz es un predicado o un nodo lógico con op "and", "or" o "not".',
  'help.query.fieldsHeading': 'Campos',
  'help.query.operatorsHeading': 'Operadores',
  'help.query.operators':
    'Campos numéricos: eq, neq, gt, gte, lt, lte, between, in, notIn. Campos de texto y enumerados: eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. Las comparaciones de texto distinguen mayúsculas por defecto; caseSensitive: false las ignora. matches usa un motor lineal tipo RE2 con indicadores i, m, s y patrones de hasta 200 caracteres; rechaza referencias inversas y lookarounds.',
  'help.query.limitsHeading': 'Límites',
  'help.query.limits':
    'and/or máximo 32 entradas; profundidad 8; 64 nodos; in/notIn máximo 100 valores; cadena máximo 512 caracteres; orderBy máximo 3; limit de 1 a 500 (por defecto 50). Superar los límites de tamaño devuelve QUERY_TOO_COMPLEX. Se escanean como máximo 1000 archivos y 20000 eventos; truncated es true solo cuando se alcanza el límite de escaneo.',
  'help.query.exampleHeading': 'Ejemplo',
  'help.render.modesHeading': 'Modos de captura',
  'help.render.modes':
    'full (predeterminado): fondo o fotograma de vídeo con subtítulos. background: solo fondo, sin analizar subtítulos. subtitles: solo subtítulos sobre lienzo transparente, sin fondo, solo png o webp.',
  'help.render.backgroundHeading': 'Fondo',
  'help.render.background':
    'type puede ser none (transparente; negro en JPEG), color (#RRGGBB o #RRGGBBAA), image (PNG, JPEG, WebP) o video (MP4, WebM, MKV; se busca en timestampMs y se devuelve background.seekMs). fit admite contain (predeterminado), cover o stretch.',
  'help.render.browserHeading': 'Resolución del navegador',
  'help.render.browser':
    'El servidor nunca detecta un navegador al iniciar. Solo render_preview o ctx.renderPreview lo hacen: primero valida browserPath, si no, detecta Chrome automáticamente y guarda en caché un éxito. browserPath debe ser una ruta absoluta a un ejecutable Chrome/Chromium, puede estar fuera de --root. Los fallos no se guardan en caché. Con --no-render nunca se sondea el navegador.',
  'help.render.deliveryHeading': 'Entrega de imagen',
  'help.render.delivery':
    'auto: si los bytes codificados no superan --render-inline-max-bytes devuelve una imagen MCP inline; si los supera, devuelve una imagen inline reducida más un enlace de artefacto firmado. inline: siempre en línea, reducida si es necesario, sin artefacto. file: solo un resource_link de artefacto firmado. La URL firmada es /renders/{id}?expires=&sig=, válida durante --render-artifact-ttl-minutes minutos.',
  'help.script.intro':
    'run_script evalúa una única expresión de función (ctx, args) => result en un nuevo subproceso aislado, sin acceso a sistema de archivos, red, procesos, módulos ni temporizadores; eval, Function y WebAssembly están prohibidos.',
  'help.script.ctxHeading': 'API ctx',
  'help.script.ctx':
    'Todos los métodos de ctx son asíncronos y comparten los esquemas de las herramientas: help, listSubtitles, readSubtitle, queryEvents, renderPreview (entrega forzada a file), writeSubtitle. No existe ctx.runScript. Cada llamada revalida argumentos, rutas, revision y reglas de solo lectura; los resultados se copian en profundidad mediante JSON.',
  'help.script.limitsHeading': 'Límites y errores',
  'help.script.limits':
    'Valores predeterminados: tiempo 2000 ms (máx. 10000), memoria 32 MiB (máx. 256), código 64 KiB, entrada y salida 1 MiB cada una, llamadas al host 100 (máx. 500). limits solo puede restringir los límites del servidor. Un error de negocio no capturado conserva su code; los demás fallos devuelven SCRIPT_ERROR.',
  'help.encoding.body':
    'Todo archivo sin BOM emite ENCODING_NO_BOM y se decodifica como UTF-8; un fallo de decodificación devuelve UNSUPPORTED_ENCODING con ENCODING_NO_BOM en details.warnings. Los archivos con BOM usan UTF-8, UTF-16LE o UTF-16BE según el BOM. Al sobrescribir se conservan la codificación, el BOM y el fin de línea originales; create: true crea siempre UTF-8 with BOM y LF.',
  'help.errors.intro':
    'Un error de herramienta devuelve isError: true con content[0].text en JSON {code, message, details}. code y las claves de details no se traducen; message y warnings se localizan. details.help indica los argumentos para llamar a help, por ejemplo {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': 'Códigos de error',
  'help.errors.warningsHeading': 'Códigos de advertencia',
  'help.i18n.intro':
    'Idiomas integrados: en (predeterminado), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    'El servidor no puede deducir de forma fiable el idioma de conversación del usuario. Pasa siempre el argumento lang en cada llamada a herramienta (por ejemplo es), sin depender del valor predeterminado.',
  'help.i18n.priorityHeading': 'Prioridad de idioma',
  'help.i18n.priority':
    'Orden de resolución: argumento lang de la herramienta, después HTTP Accept-Language y por último --lang del servidor. Un lang explícito prevalece; una etiqueta no compatible o no coincidente recurre sin error a --lang (en por defecto). La respuesta incluye Content-Language.',
  'help.i18n.matchingHeading': 'Reglas de coincidencia',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans y zh-SG coinciden con zh-Hans-CN; zh-TW, zh-Hant y zh-HK con zh-Hant-TW; en-US y en-GB con en; pt-BR con pt; ja, ko, fr, de, es y ru coinciden consigo mismos.',
  'help.i18n.scopeHeading': 'Alcance de la localización',
  'help.i18n.scope':
    'Se localiza: ayuda, mensajes CLI, descripciones de herramientas y argumentos, instructions, resúmenes, advertencias y mensajes de error. No se traduce: nombres de herramientas, argumentos, campos, opciones CLI, códigos de error y advertencia, valores de enumeración, campos y operadores de consulta, métodos del protocolo ni claves de details.',
  'help.concepts.body':
    'El documento contiene las líneas sin procesar de scriptInfo, styles de 23 campos, events de 10 campos, attachments y unknownSections de solo lectura, y warnings. En documentos SRT, formats es null, scriptInfo, styles, attachments y unknownSections siempre están vacíos, los eventos son siempre dialogue con layer 0, style/name/effect vacíos, márgenes 0 y textos multilínea unidos con saltos de línea. source.revision es el sha256 de los bytes originales. La escritura sigue la semántica de documento completo con expectedRevision: en ASS, las líneas sin cambios conservan sus bytes originales, las modificadas se reserializan en su orden Format y las entidades nuevas se añaden a su sección; attachments, unknownSections y líneas omitidas nunca se modifican; en SRT, los cues sin cambios conservan sus líneas de tiempo y texto originales y la numeración siempre se renumera de 1 a N en el orden final.',
  'help.options.intro':
    'Uso: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version.',
  'help.tools.intro':
    'Usa help(topic: "tool:<name>") para la documentación completa de argumentos, resultados, errores y ejemplos.',

  // Instrucciones y resúmenes
  instructions:
    'Este servidor lee y escribe archivos de subtítulos ASS y SRT locales y renderiza vistas previas en una marca de tiempo. Si tienes dudas sobre herramientas, argumentos, campos, sintaxis de consulta, opciones de renderizado, API sandbox o errores, llama primero a la herramienta help; CLI: subtitle-edit-mcp help; HTTP: GET /help. Idioma: el idioma de respuesta predeterminado es en. Deduce el idioma de conversación del usuario y pasa su etiqueta BCP 47 como argumento lang en cada llamada a herramienta (por ejemplo es) para que la ayuda, los resúmenes, las advertencias y los errores coincidan. Flujo de edición: list_subtitles -> read_subtitle para obtener revision -> editar documento -> write_subtitle con expectedRevision. La escritura es de documento completo: los eventos y estilos omitidos se eliminan. Flujo de vista previa: render_preview con path, timestampMs, viewport y, opcionalmente, fondo de imagen o vídeo.',
  'summary.help': 'Ayuda sobre {topic} ({lang})',
  'summary.list': 'Se encontraron {count} archivo(s) de subtítulos',
  'summary.read': '{path} leído: {events} evento(s), revision {revision}',
  'summary.query': 'Se devolvieron {returned} fila(s) de {files} archivo(s)',
  'summary.write': '{path} escrito (revision {revision})',
  'summary.write.noop': '{path} sin cambios; no se escribió en disco',
  'summary.render': '{path} @ {time} renderizado, {width}x{height}, {active} evento(s) activo(s)',
  'summary.render.artifact': 'Artefacto: {url} (caduca {expiresAt})',
  'summary.render.downscaled': 'Imagen en línea reducida a {width}x{height}',
  'summary.script': 'Script finalizado en {elapsedMs} ms con {hostCalls} llamada(s) al host',
  'render.artifact.description':
    'Artefacto de renderizado original {width}x{height}, válido hasta {expiresAt}',
  'cli.unknownCommand': 'Comando desconocido: {command}',
  'cli.unknownOption': 'Opción desconocida: {option}',
  'cli.unexpectedArgument': 'Argumento inesperado: {argument}',
  'cli.missingRoot': 'Falta la opción obligatoria: --root <dir>',
  'cli.nonLoopbackRequiresToken': 'Una dirección de escucha no local exige --token',
  'cli.invalidOption': 'Valor no válido para {option}',
  'cli.serverStarted': 'subtitle-edit-mcp escucha en {url}',
  'cli.usage': 'Uso',
  'cli.commands': 'Comandos',
  'cli.helpTopicMissing': 'Tema de ayuda desconocido: {topic}',
  'cli.availableTopics': 'Temas disponibles',

  // Estructura de ayuda
  'help.heading.summary': 'Resumen',
  'help.heading.input': 'Entrada',
  'help.heading.output': 'Salida',
  'help.heading.errors': 'Errores',
  'help.heading.examples': 'Ejemplos',
  'help.heading.parameters': 'Parámetros',
  'help.heading.outputFields': 'Campos del resultado',
  'help.heading.related': 'Temas relacionados',
  'help.heading.fields': 'Campos',
  'help.heading.operators': 'Operadores',
  'help.heading.limits': 'Límites',
  'help.heading.modes': 'Modos de captura',
  'help.heading.background': 'Fondo',
  'help.heading.browser': 'Resolución del navegador',
  'help.heading.delivery': 'Entrega de imagen',
  'help.heading.ctx': 'API ctx',
  'help.heading.priority': 'Prioridad de idioma',
  'help.heading.matching': 'Reglas de coincidencia',
  'help.heading.scope': 'Alcance de la localización',
  'help.table.parameter': 'Parámetro',
  'help.table.type': 'Tipo',
  'help.table.required': 'Obligatorio',
  'help.table.description': 'Descripción',
  'help.table.option': 'Opción',
  'help.table.code': 'Código',
  'help.table.meaning': 'Significado',
  'help.table.default': 'Predeterminado',
  'help.table.field': 'Campo',
  'help.table.topic': 'Tema',
  'help.value.yes': 'sí',
  'help.value.no': 'no',
  'help.value.none': 'No hay contenido adicional en esta sección.',
  'help.tool.invocation': 'Invocación: tools/call {name} con los siguientes argumentos.',

  // Campos de consulta
  'help.field.path': 'Ruta relativa del archivo desde la raíz.',
  'help.field.id': 'Id de evento único en la revision actual.',
  'help.field.type': 'Tipo de evento: dialogue o comment.',
  'help.field.layer': 'Capa del evento; siempre 0 en SRT.',
  'help.field.startMs': 'Hora de inicio en milisegundos.',
  'help.field.endMs': 'Hora de fin en milisegundos.',
  'help.field.durationMs': 'Duración derivada en milisegundos (endMs - startMs).',
  'help.field.style': 'Nombre del estilo; cadena vacía en SRT.',
  'help.field.name': 'Campo Name de ASS (interlocutor o personaje); cadena vacía en SRT.',
  'help.field.marginL': 'Margen izquierdo; siempre 0 en SRT.',
  'help.field.marginR': 'Margen derecho; siempre 0 en SRT.',
  'help.field.marginV': 'Margen vertical; siempre 0 en SRT.',
  'help.field.effect': 'Texto de efecto; cadena vacía en SRT.',
  'help.field.text':
    'Texto ASS sin procesar con etiquetas de anulación; en SRT, texto original del cue con saltos de línea.',
  'help.field.plainText':
    'Texto plano sin etiquetas: ASS elimina las etiquetas de anulación; SRT también elimina <...> y {...}.',
  'help.field.sourceLine':
    'Número de línea inicial del evento en el archivo original; en SRT, línea inicial del cue (línea de índice si existe).',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': 'entero',
  'help.field.string': 'cadena',
  'help.query.exampleNote':
    'Solapamiento temporal: startMs < rangeEnd AND endMs > rangeStart; contención completa: startMs >= rangeStart AND endMs <= rangeEnd.',
  'help.render.exampleHeading': 'Ejemplo',
  'help.script.exampleHeading': 'Ejemplo',
}
