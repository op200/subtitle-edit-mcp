import type { MessageKey } from './en.ts'

export const pt: Record<MessageKey, string> = {
  // Erros
  'error.INVALID_ARGUMENT': 'Argumento inválido',
  'error.INVALID_DOCUMENT': 'Documento de legenda inválido',
  'error.TOPIC_NOT_FOUND': 'Tópico de ajuda não encontrado',
  'error.QUERY_TOO_COMPLEX': 'A consulta excede os limites de complexidade',
  'error.PATH_INVALID': 'Caminho inválido',
  'error.PATH_OUTSIDE_ROOT': 'O caminho está fora do diretório raiz permitido',
  'error.NOT_FOUND': 'Arquivo ou diretório não encontrado',
  'error.NOT_A_DIRECTORY': 'O caminho não é um diretório',
  'error.ALREADY_EXISTS': 'O arquivo já existe',
  'error.UNSUPPORTED_FORMAT': 'Formato de legenda não suportado',
  'error.UNSUPPORTED_ENCODING': 'Codificação de texto não suportada ou impossível de decodificar',
  'error.UNSUPPORTED_EVENT_FORMAT': 'Formato de evento não suportado',
  'error.TOO_MANY_EVENTS': 'Muitos eventos de legenda',
  'error.FILE_TOO_LARGE': 'O arquivo excede o limite de tamanho',
  'error.PARSE_ERROR': 'Falha ao analisar o arquivo de legenda',
  'error.READ_FAILED': 'Falha ao ler o arquivo de legenda',
  'error.REVISION_CONFLICT': 'O arquivo foi alterado após a leitura',
  'error.STYLE_IN_USE': 'Não é possível remover um estilo ainda referenciado por eventos',
  'error.READ_ONLY': 'O servidor está em modo somente leitura',
  'error.SCRIPT_DISABLED': 'A execução de scripts está desativada',
  'error.SCRIPT_ERROR': 'Falha na execução do script',
  'error.SCRIPT_ERROR.syntax': 'O script contém um erro de sintaxe',
  'error.SCRIPT_ERROR.runtime': 'O script lançou um erro não capturado',
  'error.SCRIPT_ERROR.not_function': 'O script deve ser avaliado como uma expressão de função',
  'error.SCRIPT_ERROR.serialize': 'O resultado do script não é serializável em JSON',
  'error.SCRIPT_TIMEOUT': 'Tempo limite de execução do script esgotado',
  'error.SCRIPT_LIMIT_EXCEEDED': 'O script excedeu os limites de execução',
  'error.RENDER_DISABLED': 'A renderização de pré-visualização está desativada',
  'error.RENDERER_UNAVAILABLE': 'Nenhum navegador Chrome ou Chromium disponível',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'Formato de plano de fundo não suportado',
  'error.BACKGROUND_DECODE_FAILED': 'Falha ao decodificar a imagem ou o vídeo de fundo',
  'error.TIMESTAMP_OUT_OF_RANGE': 'Carimbo de tempo fora do intervalo',
  'error.RENDER_FAILED': 'Falha ao renderizar a pré-visualização',
  'error.RENDER_TIMEOUT': 'Tempo limite de renderização da pré-visualização esgotado',
  'error.WRITE_FAILED': 'Falha ao gravar o arquivo de legenda',

  // Avisos
  'warn.ENCODING_NO_BOM': 'O arquivo não tem marca de ordem de bytes; decodificado como UTF-8',
  'warn.SKIPPED_STYLE_LINE': 'Linha de estilo inválida ignorada',
  'warn.SKIPPED_EVENT_LINE': 'Linha de evento inválida ignorada',
  'warn.SKIPPED_SRT_BLOCK': 'Bloco de legenda SRT inválido ignorado',
  'warn.LEGACY_FORMAT_ALIAS': 'O formato do evento usa aliases antigos de campos',
  'warn.DUPLICATE_STYLE': 'Nome de estilo duplicado',
  'warn.UNKNOWN_STYLE': 'Um evento referencia um estilo não definido',
  'warn.TIME_PRECISION_TRUNCATED': 'Precisão em milissegundos truncada para centésimos',
  'warn.NO_ACTIVE_EVENTS': 'Nenhum evento de legenda ativo neste carimbo de tempo',
  'warn.INLINE_DOWNSCALED':
    'Imagem reduzida para {width}x{height} para caber no limite de tamanho em linha',
  'warn.FONT_FALLBACK': 'A fonte "{font}" não está disponível; uma fonte substituta foi usada',

  // Títulos das ferramentas
  'tool.help.title': 'Ajuda',
  'tool.list_subtitles.title': 'Listar legendas',
  'tool.read_subtitle.title': 'Ler legenda',
  'tool.query_events.title': 'Consultar eventos',
  'tool.render_preview.title': 'Renderizar pré-visualização',
  'tool.write_subtitle.title': 'Gravar legenda',
  'tool.run_script.title': 'Executar script',

  // Descrições das ferramentas
  'tool.help.desc':
    'Consulta a ajuda integrada sobre ferramentas, argumentos, opções CLI, sintaxe de consulta, renderização e sandbox. Em caso de dúvida, chame esta ferramenta primeiro.',
  'tool.list_subtitles.desc':
    'Lista arquivos de legenda ASS e SRT sob a raiz. Em caso de dúvida sobre os argumentos, chame help com topic "tool:list_subtitles".',
  'tool.read_subtitle.desc':
    'Lê e analisa o documento ASS ou SRT completo com sua revision. Em caso de dúvida sobre a estrutura retornada, chame help com topic "tool:read_subtitle".',
  'tool.query_events.desc':
    'Consulta eventos de legenda com AST JSON estruturado: palavras-chave, filtros de campos, intervalos de tempo e operadores lógicos. Em caso de dúvida sobre campos ou operadores, chame help com topic "query".',
  'tool.render_preview.desc':
    'Renderiza uma captura de pré-visualização ASS ou SRT em um carimbo de tempo, com fundo de cor, imagem ou vídeo, nos modos full, background e subtitles. Em caso de dúvida sobre argumentos ou entrega da imagem, chame help com topic "render".',
  'tool.write_subtitle.desc':
    'Grava o documento completo em disco com controle de concorrência expectedRevision e reescrita mínima de linhas. Em caso de dúvida sobre campos ou semântica de gravação, chame help com topic "tool:write_subtitle".',
  'tool.run_script.desc':
    'Executa uma única função JavaScript em sandbox isolada com a API ctx controlada para consultar, processar e gravar. Em caso de dúvida sobre a API ou os limites, chame help com topic "script".',

  // Argumentos
  'param.lang':
    'Tag de idioma BCP 47 para esta chamada; recomenda-se passar o idioma da conversa do usuário, por exemplo pt.',
  'param.path': 'Caminho da legenda dentro da raiz (estilo POSIX).',
  'param.directory': 'Caminho do diretório dentro da raiz (estilo POSIX).',
  'param.recursive': 'Percorrer subdiretórios recursivamente.',
  'param.limit': 'Número máximo de resultados retornados.',
  'param.offset': 'Deslocamento da primeira linha retornada.',
  'param.includeTotal': 'Retornar o número total de linhas correspondentes.',
  'param.topic': 'Tópico de ajuda; padrão overview.',
  'param.section': 'Seção de ajuda a retornar; padrão all.',
  'param.select': 'Campos a projetar (pelo menos um); path é sempre incluído.',
  'param.where': 'AST JSON da condição; se omitido, corresponde a todos os eventos.',
  'param.orderBy':
    'Ordenação, no máximo 3 entradas; por padrão são adicionados path asc e sourceLine asc.',
  'param.document':
    'Documento completo a gravar (schemaVersion 1, com scriptInfo, styles e events; em SRT apenas events[].type, startMs, endMs e text são usados).',
  'param.expectedRevision': 'revision obtida ao ler o arquivo; obrigatória para atualização.',
  'param.create':
    'true cria um novo arquivo; falha se ele já existir ou se o diretório pai não existir.',
  'param.timestampMs':
    'Carimbo de tempo de renderização em milissegundos; seleciona eventos ativos e posiciona o vídeo.',
  'param.viewport': 'Dimensões da tela de saída em pixels, com width e height.',
  'param.mode':
    'Modo de captura: full (fundo + legendas), background (sem legendas) ou subtitles (apenas legendas em fundo transparente).',
  'param.background': 'Origem do fundo: none, color, image ou video.',
  'param.browserPath':
    'Caminho absoluto opcional do executável Chrome/Chromium, usado apenas nesta solicitação de renderização.',
  'param.format': 'Formato da imagem de saída: png, jpeg ou webp.',
  'param.quality': 'Qualidade JPEG/WebP de 1 a 100; padrão 90.',
  'param.delivery': 'Entrega da imagem: auto, inline ou file.',
  'param.code': 'Expressão de função JavaScript única, por exemplo (ctx, args) => result.',
  'param.args': 'Dados JSON passados para a função do script.',
  'param.limits':
    'Limites de execução; só podem restringir os limites do servidor; valores acima são limitados ao máximo do servidor.',
  'param.pathQuery': 'Caminho de arquivo único para a consulta; exclusivo com directory.',
  'param.directoryQuery': 'Caminho de diretório para a consulta; padrão "."; exclusivo com path.',

  // Opções CLI
  'option.--root.desc': 'Diretório raiz que limita todo acesso a arquivos; obrigatório para serve.',
  'option.--host.desc':
    'Endereço de escuta; padrão 127.0.0.1; um endereço não local exige --token.',
  'option.--port.desc': 'Porta de escuta; padrão 7801.',
  'option.--read-only.desc':
    'Permite apenas leitura, listagem, consulta e renderização; recusa gravações.',
  'option.--token.desc': 'Exige Authorization: Bearer <token> em cada solicitação HTTP.',
  'option.--backup.desc': 'Cria uma cópia .bak ao lado do arquivo antes de sobrescrevê-lo.',
  'option.--lang.desc': 'Idioma de resposta padrão; padrão en.',
  'option.--max-events.desc': 'Número máximo de eventos por arquivo de legenda; padrão 20000.',
  'option.--max-file-size.desc':
    'Tamanho máximo de um arquivo de legenda em bytes; padrão 67108864.',
  'option.--no-script.desc': 'Desativa run_script e o remove de tools/list.',
  'option.--script-timeout-ms.desc':
    'Tempo limite real por script em ms; padrão 2000, máximo 10000.',
  'option.--script-memory-mb.desc': 'Limite de memória por script em MiB; padrão 32, máximo 256.',
  'option.--no-render.desc': 'Desativa render_preview e o remove de tools/list.',
  'option.--render-max-width.desc':
    'Largura máxima da pré-visualização em pixels; padrão 1920, máximo 4096.',
  'option.--render-max-height.desc':
    'Altura máxima da pré-visualização em pixels; padrão 1080, máximo 4096.',
  'option.--render-inline-max-bytes.desc':
    'Limite em bytes da imagem original retornada em linha; padrão 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    'Validade da URL assinada de um render em minutos; padrão 15.',
  'option.--render-timeout-ms.desc':
    'Tempo limite por renderização em ms; padrão 10000, máximo 60000.',
  'option.--help.desc': 'Mostra a ajuda da CLI; equivale a help overview.',
  'option.--version.desc': 'Mostra a versão do servidor.',
  'option.--format.desc': 'Formato de saída de help: text ou json; padrão text.',

  // Tópicos de ajuda
  'help.topic.overview.title': 'Visão geral',
  'help.topic.overview.summary':
    'Visão geral do serviço, ferramentas, opções CLI e índice de ajuda.',
  'help.topic.workflow.title': 'Fluxo de trabalho',
  'help.topic.workflow.summary':
    'Fluxos comuns de leitura, consulta, renderização, gravação e scripts.',
  'help.topic.tools.title': 'Ferramentas',
  'help.topic.tools.summary': 'Lista de todas as ferramentas MCP e suas descrições.',
  'help.topic.options.title': 'Opções',
  'help.topic.options.summary': 'Todos os comandos e opções CLI.',
  'help.topic.query.title': 'Sintaxe de consulta',
  'help.topic.query.summary': 'Campos, operadores, estrutura AST e exemplos de query_events.',
  'help.topic.render.title': 'Renderização',
  'help.topic.render.summary':
    'Argumentos de render_preview, fundos, modos de captura e entrega de imagem.',
  'help.topic.script.title': 'Scripts em sandbox',
  'help.topic.script.summary': 'Contrato de run_script, API ctx, limites e exemplos.',
  'help.topic.encoding.title': 'Codificação',
  'help.topic.encoding.summary':
    'Detecção de codificação, regras de BOM, avisos e padrões de novos arquivos.',
  'help.topic.errors.title': 'Erros e avisos',
  'help.topic.errors.summary': 'Códigos de erro e aviso e estrutura details.help.',
  'help.topic.i18n.title': 'Idiomas',
  'help.topic.i18n.summary':
    'Idiomas suportados, negociação de idioma e recomendações para agentes.',
  'help.topic.concepts.title': 'Modelo de dados',
  'help.topic.concepts.summary':
    'Modelo de documento, revision, gravação completa e reescrita mínima.',

  // Corpo da ajuda
  'help.hint':
    'Em caso de dúvida sobre uma ferramenta, argumento, campo, operador de consulta, opção de renderização, API sandbox ou erro, chame primeiro a ferramenta help. CLI: subtitle-edit-mcp help; HTTP: GET /help.',
  'help.overview.intro':
    'subtitle-edit-mcp lê, consulta, renderiza e grava arquivos de legenda ASS e SRT locais via MCP HTTP sem estado (protocolo 2026-07-28).',
  'help.overview.commandsHeading': 'Comandos',
  'help.overview.toolsHeading': 'Ferramentas',
  'help.overview.optionsHeading': 'Opções CLI',
  'help.overview.topicsHeading': 'Tópicos de ajuda',
  'help.overview.endpointHeading': 'Endpoints',
  'help.workflow.steps':
    '1. Em caso de dúvida, chame help primeiro.\n2. Use list_subtitles para encontrar arquivos .ass e .srt sob a raiz.\n3. Use read_subtitle para obter o documento completo e source.revision.\n4. Opcional: query_events para consultas direcionadas ou run_script para processamento personalizado.\n5. Opcional: render_preview para capturar um carimbo de tempo com fundo de cor, imagem ou vídeo.\n6. Edite o documento (semântica de documento completo; eventos e estilos omitidos são removidos).\n7. Chame write_subtitle com expectedRevision; em REVISION_CONFLICT, releia e tente novamente.',
  'help.query.intro':
    'query_events aceita apenas AST JSON; texto SQL e avaliação dinâmica são recusados. A raiz é um predicado ou um nó lógico com op "and", "or" ou "not".',
  'help.query.fieldsHeading': 'Campos',
  'help.query.operatorsHeading': 'Operadores',
  'help.query.operators':
    'Campos numéricos: eq, neq, gt, gte, lt, lte, between, in, notIn. Campos de texto e enumeração: eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. Comparações de texto diferenciam maiúsculas por padrão; caseSensitive: false as ignora. matches usa um motor linear estilo RE2 com flags i, m, s e padrões de até 200 caracteres; rejeita referências inversas e lookarounds.',
  'help.query.limitsHeading': 'Limites',
  'help.query.limits':
    'and/or no máximo 32 itens; profundidade 8; 64 nós; in/notIn no máximo 100 valores; string no máximo 512 caracteres; orderBy no máximo 3; limit de 1 a 500 (padrão 50). Violações de tamanho retornam QUERY_TOO_COMPLEX. O limite de varredura é 1000 arquivos e 20000 eventos; truncated é true somente quando o limite de varredura é atingido.',
  'help.query.exampleHeading': 'Exemplo',
  'help.render.modesHeading': 'Modos de captura',
  'help.render.modes':
    'full (padrão): fundo ou quadro de vídeo com legendas. background: apenas fundo, sem analisar legendas. subtitles: apenas legendas em tela transparente, sem fundo, somente png ou webp.',
  'help.render.backgroundHeading': 'Fundo',
  'help.render.background':
    'type pode ser none (transparente; preto em JPEG), color (#RRGGBB ou #RRGGBBAA), image (PNG, JPEG, WebP) ou video (MP4, WebM, MKV; busca em timestampMs e retorna background.seekMs). fit aceita contain (padrão), cover ou stretch.',
  'help.render.browserHeading': 'Resolução do navegador',
  'help.render.browser':
    'O servidor nunca detecta um navegador na inicialização. Somente render_preview ou ctx.renderPreview fazem isso: browserPath é validado primeiro; caso contrário, o Chrome é detectado automaticamente e um sucesso é armazenado em cache. browserPath deve ser um caminho absoluto para um executável Chrome/Chromium, podendo estar fora de --root. Falhas não são armazenadas em cache. Com --no-render, o navegador nunca é sondado.',
  'help.render.deliveryHeading': 'Entrega da imagem',
  'help.render.delivery':
    'auto: se os bytes codificados não excederem --render-inline-max-bytes, retorna uma imagem MCP inline; caso contrário, retorna uma imagem inline reduzida mais um link de artefato assinado. inline: sempre em linha, reduzida se necessário, sem artefato. file: apenas um resource_link de artefato assinado. A URL assinada é /renders/{id}?expires=&sig=, válida por --render-artifact-ttl-minutes minutos.',
  'help.script.intro':
    'run_script avalia uma única expressão de função (ctx, args) => result em um novo subprocesso isolado, sem acesso a sistema de arquivos, rede, processos, módulos ou temporizadores; eval, Function e WebAssembly são proibidos.',
  'help.script.ctxHeading': 'API ctx',
  'help.script.ctx':
    'Todos os métodos de ctx são assíncronos e usam os esquemas das ferramentas: help, listSubtitles, readSubtitle, queryEvents, renderPreview (entrega forçada para file), writeSubtitle. Não existe ctx.runScript. Cada chamada revalida argumentos, caminhos, revision e regras de somente leitura; os resultados são copiados em profundidade via JSON.',
  'help.script.limitsHeading': 'Limites e erros',
  'help.script.limits':
    'Padrões: tempo limite 2000 ms (máx. 10000), memória 32 MiB (máx. 256), código 64 KiB, entrada e saída 1 MiB cada, chamadas ao host 100 (máx. 500). limits só pode restringir os limites do servidor. Um erro de negócio não capturado mantém seu code; outras falhas retornam SCRIPT_ERROR.',
  'help.encoding.body':
    'Todo arquivo sem BOM emite ENCODING_NO_BOM e é decodificado como UTF-8; uma falha de decodificação retorna UNSUPPORTED_ENCODING com ENCODING_NO_BOM em details.warnings. Arquivos com BOM usam UTF-8, UTF-16LE ou UTF-16BE conforme o BOM. Ao sobrescrever, codificação, BOM e fim de linha originais são preservados; create: true cria sempre UTF-8 with BOM e LF.',
  'help.errors.intro':
    'Um erro de ferramenta retorna isError: true com content[0].text em JSON {code, message, details}. code e as chaves de details não são traduzidos; message e warnings são localizados. details.help indica os argumentos para chamar help, por exemplo {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': 'Códigos de erro',
  'help.errors.warningsHeading': 'Códigos de aviso',
  'help.i18n.intro':
    'Idiomas integrados: en (padrão), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    'O servidor não consegue inferir com confiabilidade o idioma da conversa do usuário. Passe sempre o argumento lang em cada chamada de ferramenta (por exemplo pt), sem depender do valor padrão.',
  'help.i18n.priorityHeading': 'Prioridade de idioma',
  'help.i18n.priority':
    'Ordem de resolução: argumento lang da ferramenta, depois HTTP Accept-Language e, por fim, --lang do servidor. Um lang explícito prevalece; uma tag não suportada ou sem correspondência recua sem erro para --lang (en por padrão). A resposta inclui Content-Language.',
  'help.i18n.matchingHeading': 'Regras de correspondência',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans e zh-SG correspondem a zh-Hans-CN; zh-TW, zh-Hant e zh-HK a zh-Hant-TW; en-US e en-GB a en; pt-BR a pt; ja, ko, fr, de, es e ru correspondem a si mesmos.',
  'help.i18n.scopeHeading': 'Escopo da localização',
  'help.i18n.scope':
    'Localizado: ajuda, mensagens CLI, descrições de ferramentas e argumentos, instructions, resumos, avisos e mensagens de erro. Não traduzido: nomes de ferramentas, argumentos, campos, opções CLI, códigos de erro e aviso, valores de enumeração, campos e operadores de consulta, métodos de protocolo e chaves de details.',
  'help.concepts.body':
    'O documento contém as linhas brutas de scriptInfo, styles com 23 campos, events com 10 campos, attachments e unknownSections somente leitura, além de warnings. Em documentos SRT, formats é null, scriptInfo, styles, attachments e unknownSections são sempre vazios, os eventos são sempre dialogue com layer 0, style/name/effect vazios, margens 0 e textos multilinha unidos por quebras de linha. source.revision é o sha256 dos bytes originais. A gravação segue a semântica de documento completo com expectedRevision: em ASS, linhas inalteradas preservam os bytes originais, linhas alteradas são reserializadas na ordem Format e novas entidades são adicionadas à sua seção; attachments, unknownSections e linhas ignoradas nunca são modificados; em SRT, cues inalterados preservam suas linhas de tempo e texto originais e a numeração é sempre renumerada de 1 a N na ordem final.',
  'help.options.intro':
    'Uso: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version.',
  'help.tools.intro':
    'Use help(topic: "tool:<name>") para documentação completa de argumentos, resultados, erros e exemplos.',

  // Instruções e resumos
  instructions:
    'Este servidor lê e grava arquivos de legenda ASS e SRT locais e renderiza pré-visualizações em um carimbo de tempo. Em caso de dúvida sobre ferramentas, argumentos, campos, sintaxe de consulta, opções de renderização, API sandbox ou tratamento de erros, chame primeiro a ferramenta help; CLI: subtitle-edit-mcp help; HTTP: GET /help. Idioma: o idioma de resposta padrão é en. Deduza o idioma da conversa do usuário e passe sua tag BCP 47 como argumento lang em cada chamada de ferramenta (por exemplo pt), para que ajuda, resumos, avisos e erros correspondam. Fluxo de edição: list_subtitles -> read_subtitle para obter revision -> editar documento -> write_subtitle com expectedRevision. A gravação é de documento completo: eventos e estilos omitidos são removidos. Fluxo de pré-visualização: render_preview com path, timestampMs, viewport e, opcionalmente, fundo de imagem ou vídeo.',
  'summary.help': 'Ajuda sobre {topic} ({lang})',
  'summary.list': '{count} arquivo(s) de legenda encontrado(s)',
  'summary.read': '{path} lido: {events} evento(s), revision {revision}',
  'summary.query': '{returned} linha(s) retornada(s) de {files} arquivo(s)',
  'summary.write': '{path} gravado (revision {revision})',
  'summary.write.noop': '{path} sem alterações; nada foi gravado em disco',
  'summary.render': '{path} @ {time} renderizado, {width}x{height}, {active} evento(s) ativo(s)',
  'summary.render.artifact': 'Artefato: {url} (expira em {expiresAt})',
  'summary.render.downscaled': 'Imagem em linha reduzida para {width}x{height}',
  'summary.script': 'Script concluído em {elapsedMs} ms com {hostCalls} chamada(s) ao host',
  'render.artifact.description':
    'Artefato de renderização original {width}x{height}, válido até {expiresAt}',
  'cli.unknownCommand': 'Comando desconhecido: {command}',
  'cli.unknownOption': 'Opção desconhecida: {option}',
  'cli.unexpectedArgument': 'Argumento inesperado: {argument}',
  'cli.missingRoot': 'Opção obrigatória ausente: --root <dir>',
  'cli.nonLoopbackRequiresToken': 'Um endereço de escuta não local exige --token',
  'cli.invalidOption': 'Valor inválido para {option}',
  'cli.serverStarted': 'subtitle-edit-mcp está escutando em {url}',
  'cli.usage': 'Uso',
  'cli.commands': 'Comandos',
  'cli.helpTopicMissing': 'Tópico de ajuda desconhecido: {topic}',
  'cli.availableTopics': 'Tópicos disponíveis',

  // Estrutura da ajuda
  'help.heading.summary': 'Resumo',
  'help.heading.input': 'Entrada',
  'help.heading.output': 'Saída',
  'help.heading.errors': 'Erros',
  'help.heading.examples': 'Exemplos',
  'help.heading.parameters': 'Parâmetros',
  'help.heading.outputFields': 'Campos do resultado',
  'help.heading.related': 'Tópicos relacionados',
  'help.heading.fields': 'Campos',
  'help.heading.operators': 'Operadores',
  'help.heading.limits': 'Limites',
  'help.heading.modes': 'Modos de captura',
  'help.heading.background': 'Fundo',
  'help.heading.browser': 'Resolução do navegador',
  'help.heading.delivery': 'Entrega da imagem',
  'help.heading.ctx': 'API ctx',
  'help.heading.priority': 'Prioridade de idioma',
  'help.heading.matching': 'Regras de correspondência',
  'help.heading.scope': 'Escopo da localização',
  'help.table.parameter': 'Parâmetro',
  'help.table.type': 'Tipo',
  'help.table.required': 'Obrigatório',
  'help.table.description': 'Descrição',
  'help.table.option': 'Opção',
  'help.table.code': 'Código',
  'help.table.meaning': 'Significado',
  'help.table.default': 'Padrão',
  'help.table.field': 'Campo',
  'help.table.topic': 'Tópico',
  'help.value.yes': 'sim',
  'help.value.no': 'não',
  'help.value.none': 'Não há conteúdo adicional nesta seção.',
  'help.tool.invocation': 'Invocação: tools/call {name} com os argumentos abaixo.',

  // Campos de consulta
  'help.field.path': 'Caminho relativo do arquivo a partir da raiz.',
  'help.field.id': 'Id de evento único na revision atual.',
  'help.field.type': 'Tipo de evento: dialogue ou comment.',
  'help.field.layer': 'Camada do evento; sempre 0 em SRT.',
  'help.field.startMs': 'Hora de início em milissegundos.',
  'help.field.endMs': 'Hora de término em milissegundos.',
  'help.field.durationMs': 'Duração derivada em milissegundos (endMs - startMs).',
  'help.field.style': 'Nome do estilo; string vazia em SRT.',
  'help.field.name': 'Campo Name do ASS (falante ou personagem); string vazia em SRT.',
  'help.field.marginL': 'Margem esquerda; sempre 0 em SRT.',
  'help.field.marginR': 'Margem direita; sempre 0 em SRT.',
  'help.field.marginV': 'Margem vertical; sempre 0 em SRT.',
  'help.field.effect': 'Texto de efeito; string vazia em SRT.',
  'help.field.text':
    'Texto ASS bruto com tags de sobreposição; em SRT, texto original do cue com quebras de linha.',
  'help.field.plainText':
    'Texto simples sem tags: ASS remove as tags de sobreposição; SRT remove também <...> e {...}.',
  'help.field.sourceLine':
    'Número da linha inicial do evento no arquivo original; em SRT, linha inicial do cue (linha de índice, se houver).',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': 'inteiro',
  'help.field.string': 'texto',
  'help.query.exampleNote':
    'Sobreposição temporal: startMs < rangeEnd AND endMs > rangeStart; contenção total: startMs >= rangeStart AND endMs <= rangeEnd.',
  'help.render.exampleHeading': 'Exemplo',
  'help.script.exampleHeading': 'Exemplo',
}
