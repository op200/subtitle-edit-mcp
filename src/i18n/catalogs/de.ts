import type { MessageKey } from './en.ts'

export const de: Record<MessageKey, string> = {
  // Fehler
  'error.INVALID_ARGUMENT': 'Ungültiges Argument',
  'error.INVALID_DOCUMENT': 'Ungültiges Untertitel-Dokument',
  'error.TOPIC_NOT_FOUND': 'Hilfethema nicht gefunden',
  'error.QUERY_TOO_COMPLEX': 'Abfrage überschreitet die Komplexitätsgrenzen',
  'error.PATH_INVALID': 'Ungültiger Pfad',
  'error.PATH_OUTSIDE_ROOT': 'Pfad liegt außerhalb des zulässigen Wurzelverzeichnisses',
  'error.NOT_FOUND': 'Datei oder Verzeichnis nicht gefunden',
  'error.NOT_A_DIRECTORY': 'Der Pfad ist kein Verzeichnis',
  'error.ALREADY_EXISTS': 'Datei existiert bereits',
  'error.UNSUPPORTED_FORMAT': 'Nicht unterstütztes Untertitelformat',
  'error.UNSUPPORTED_ENCODING': 'Nicht unterstützte oder nicht dekodierbare Textkodierung',
  'error.UNSUPPORTED_EVENT_FORMAT': 'Nicht unterstütztes Ereignisformat',
  'error.TOO_MANY_EVENTS': 'Zu viele Untertitelereignisse',
  'error.FILE_TOO_LARGE': 'Datei überschreitet die Größenbeschränkung',
  'error.PARSE_ERROR': 'Untertiteldatei konnte nicht geparst werden',
  'error.READ_FAILED': 'Untertiteldatei konnte nicht gelesen werden',
  'error.REVISION_CONFLICT': 'Datei wurde nach dem Lesen geändert',
  'error.STYLE_IN_USE': 'Ein noch von Ereignissen verwendeter Stil kann nicht gelöscht werden',
  'error.READ_ONLY': 'Der Server läuft im schreibgeschützten Modus',
  'error.SCRIPT_DISABLED': 'Skriptausführung ist deaktiviert',
  'error.SCRIPT_ERROR': 'Skriptausführung fehlgeschlagen',
  'error.SCRIPT_ERROR.syntax': 'Das Skript enthält einen Syntaxfehler',
  'error.SCRIPT_ERROR.runtime': 'Das Skript hat einen nicht abgefangenen Fehler ausgelöst',
  'error.SCRIPT_ERROR.not_function':
    'Das Skript muss zu einem Funktionsausdruck ausgewertet werden',
  'error.SCRIPT_ERROR.serialize': 'Das Skriptergebnis ist nicht JSON-serialisierbar',
  'error.SCRIPT_TIMEOUT': 'Zeitüberschreitung bei der Skriptausführung',
  'error.SCRIPT_LIMIT_EXCEEDED': 'Skript überschreitet die Ausführungsgrenzen',
  'error.RENDER_DISABLED': 'Vorschau-Rendering ist deaktiviert',
  'error.RENDERER_UNAVAILABLE': 'Kein Chrome- oder Chromium-Browser verfügbar',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'Nicht unterstütztes Hintergrundformat',
  'error.BACKGROUND_DECODE_FAILED': 'Hintergrundbild oder -video konnte nicht dekodiert werden',
  'error.TIMESTAMP_OUT_OF_RANGE': 'Zeitstempel liegt außerhalb des gültigen Bereichs',
  'error.RENDER_FAILED': 'Vorschau-Rendering fehlgeschlagen',
  'error.RENDER_TIMEOUT': 'Zeitüberschreitung beim Vorschau-Rendering',
  'error.WRITE_FAILED': 'Untertiteldatei konnte nicht geschrieben werden',

  // Warnungen
  'warn.ENCODING_NO_BOM': 'Die Datei hat keine Byte Order Mark und wird als UTF-8 dekodiert',
  'warn.SKIPPED_STYLE_LINE': 'Ungültige Stilzeile übersprungen',
  'warn.SKIPPED_EVENT_LINE': 'Ungültige Ereigniszeile übersprungen',
  'warn.SKIPPED_SRT_BLOCK': 'Ungültiger SRT-Untertitelblock übersprungen',
  'warn.LEGACY_FORMAT_ALIAS': 'Das Ereignisformat verwendet alte Feld-Aliase',
  'warn.DUPLICATE_STYLE': 'Doppelter Stilname',
  'warn.UNKNOWN_STYLE': 'Ein Ereignis verweist auf einen nicht definierten Stil',
  'warn.TIME_PRECISION_TRUNCATED': 'Millisekunden-Genauigkeit auf Hundertstel gekürzt',
  'warn.NO_ACTIVE_EVENTS': 'Zu diesem Zeitstempel ist kein Untertitelereignis aktiv',
  'warn.INLINE_DOWNSCALED':
    'Bild wurde auf {width}x{height} verkleinert, um das Inline-Größenlimit einzuhalten',
  'warn.FONT_FALLBACK': 'Schriftart „{font}“ ist nicht verfügbar; Ersatzschriftart wurde verwendet',

  // Werkzeugtitel
  'tool.help.title': 'Hilfe',
  'tool.list_subtitles.title': 'Untertitel auflisten',
  'tool.read_subtitle.title': 'Untertitel lesen',
  'tool.query_events.title': 'Ereignisse abfragen',
  'tool.render_preview.title': 'Vorschau rendern',
  'tool.write_subtitle.title': 'Untertitel schreiben',
  'tool.run_script.title': 'Skript ausführen',

  // Werkzeugbeschreibungen
  'tool.help.desc': 'Hilfe zu tool:<name>, Abfragesyntax oder CLI-Optionen abrufen.',
  'tool.list_subtitles.desc': 'ASS- und SRT-Dateien im Stammverzeichnis auflisten.',
  'tool.read_subtitle.desc': 'Das vollständige Untertiteldokument samt source.revision lesen.',
  'tool.query_events.desc':
    'Untertitelereignisse nach Text, Zeit oder anderen Feldern filtern und sortieren.',
  'tool.render_preview.desc':
    'Ein Einzelbild mit optionaler Hintergrundfarbe, Bild oder Video rendern.',
  'tool.write_subtitle.desc':
    'Ganzes Dokument schreiben. Änderungen erfordern expectedRevision und löschen ausgelassene Ereignisse und Stile.',
  'tool.run_script.desc': 'Eine JavaScript-Funktion mit der ctx-API in einer Sandbox ausführen.',

  // Argumente
  'param.lang': 'BCP-47-Sprachcode des Gesprächs, z. B. de.',
  'param.path': 'Untertitelpfad innerhalb des Wurzelverzeichnisses (POSIX-Stil).',
  'param.directory': 'Verzeichnispfad innerhalb des Wurzelverzeichnisses (POSIX-Stil).',
  'param.recursive': 'Unterverzeichnisse rekursiv durchsuchen.',
  'param.limit': 'Maximale Anzahl zurückgegebener Ergebnisse.',
  'param.offset': 'Offset der ersten zurückgegebenen Zeile.',
  'param.includeTotal': 'Gesamtanzahl übereinstimmender Zeilen zurückgeben.',
  'param.topic':
    'Gültig sind u. a. tools, tool:<name>, query und option:--<name>. Alle Themen stehen in overview.',
  'param.section':
    'Für das JSON-Schema input oder output wählen, für Beispiele examples und für alle Details all.',
  'param.select': 'Zu projizierende Felder (mindestens eines); path ist immer enthalten.',
  'param.where': 'JSON-AST der Abfragebedingung; ohne Angabe passt jedes Ereignis.',
  'param.orderBy':
    'Sortierung, maximal 3 Einträge; standardmäßig werden path asc und sourceLine asc angehängt.',
  'param.document':
    'Vollständiges zu schreibendes Dokument (schemaVersion 1 mit scriptInfo, styles und events; bei SRT werden nur events[].type, startMs, endMs und text verwendet).',
  'param.expectedRevision': 'Beim Lesen erhaltene revision; für Aktualisierungen erforderlich.',
  'param.create':
    'true legt eine neue Datei an; schlägt fehl, wenn sie bereits existiert oder das übergeordnete Verzeichnis fehlt.',
  'param.timestampMs':
    'Render-Zeitstempel in Millisekunden; wählt aktive Ereignisse und sucht die Videoposition.',
  'param.viewport': 'Abmessungen der Ausgabe-Leinwand in Pixeln, mit width und height.',
  'param.mode':
    'Aufnahmemodus: full (Hintergrund + Untertitel), background (ohne Untertitel) oder subtitles (nur Untertitel auf transparentem Grund).',
  'param.background': 'Hintergrundquelle: none, color, image oder video.',
  'param.browserPath':
    'Optionales absolutes Pfad zur Chrome/Chromium-Binärdatei, nur für diese Render-Anfrage.',
  'param.format': 'Ausgabebildformat: png, jpeg oder webp.',
  'param.quality': 'JPEG/WebP-Qualität von 1 bis 100; Standard 90.',
  'param.delivery': 'Bildauslieferung: auto, inline oder file.',
  'param.code': 'Einzelner JavaScript-Funktionsausdruck, z. B. (ctx, args) => result.',
  'param.args': 'JSON-Daten, die an die Skriptfunktion übergeben werden.',
  'param.limits':
    'Ausführungslimits; sie können die Serverlimits nur verschärfen; höhere Werte werden auf das Serverlimit begrenzt.',
  'param.pathQuery': 'Einzeldateipfad für die Abfrage; schließt directory aus.',
  'param.directoryQuery': 'Verzeichnispfad für die Abfrage; Standard "."; schließt path aus.',

  // CLI-Optionen
  'option.--root.desc': 'Wurzelverzeichnis für alle Dateizugriffe; für serve erforderlich.',
  'option.--host.desc':
    'Lauschadresse; Standard 127.0.0.1; eine nicht-lokale Adresse erfordert --token.',
  'option.--port.desc': 'Lauschport; Standard 7801.',
  'option.--read-only.desc':
    'Erlaubt nur Lesen, Auflisten, Abfragen und Rendern; verweigert Schreibvorgänge.',
  'option.--token.desc':
    'Verlangt Authorization: Bearer <token> für /mcp und im Modus serve auch für /help.',
  'option.--backup.desc': 'Erstellt vor dem Überschreiben eine .bak-Sicherung neben der Datei.',
  'option.--lang.desc': 'Standard-Antwortsprache; Standard en.',
  'option.--max-events.desc': 'Maximale Anzahl Ereignisse pro Untertiteldatei; Standard 20000.',
  'option.--max-file-size.desc':
    'Maximale Größe einer Untertiteldatei in Bytes; Standard 67108864.',
  'option.--no-script.desc': 'Skripte deaktivieren und Werkzeug ausblenden.',
  'option.--script-timeout-ms.desc':
    'Wanduhr-Timeout pro Skript in ms; Standard 2000, Maximum 10000.',
  'option.--script-memory-mb.desc': 'Speicherlimit pro Skript in MiB; Standard 32, Maximum 256.',
  'option.--no-render.desc': 'Vorschaubilder deaktivieren und Werkzeug ausblenden.',
  'option.--render-max-width.desc':
    'Maximale Vorschau-Breite in Pixeln; Standard 1920, Maximum 4096.',
  'option.--render-max-height.desc':
    'Maximale Vorschau-Höhe in Pixeln; Standard 1080, Maximum 4096.',
  'option.--render-inline-max-bytes.desc':
    'Byte-Limit des Originalbilds für die Inline-Rückgabe; Standard 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    'Gültigkeitsdauer signierter Render-URLs in Minuten; Standard 15.',
  'option.--render-timeout-ms.desc': 'Timeout pro Rendering in ms; Standard 10000, Maximum 60000.',
  'option.--help.desc': 'Zeigt die CLI-Hilfe; entspricht help overview.',
  'option.--version.desc': 'Zeigt die Serverversion an.',
  'option.--format.desc': 'Ausgabeformat von help: text oder json; Standard text.',

  // Hilfethemen
  'help.topic.overview.title': 'Übersicht',
  'help.topic.overview.summary': 'Dienstübersicht, Werkzeuge, CLI-Optionen und Hilfeindex.',
  'help.topic.workflow.title': 'Arbeitsablauf',
  'help.topic.workflow.summary': 'Ablauf mit den verfügbaren Untertitelwerkzeugen.',
  'help.topic.tools.title': 'Werkzeuge',
  'help.topic.tools.summary': 'Liste aller MCP-Werkzeuge mit Beschreibungen.',
  'help.topic.options.title': 'Optionen',
  'help.topic.options.summary': 'Alle CLI-Befehle und Optionen.',
  'help.topic.query.title': 'Abfragesyntax',
  'help.topic.query.summary': 'Felder, Operatoren, AST-Struktur und Beispiele für query_events.',
  'help.topic.render.title': 'Rendering',
  'help.topic.render.summary':
    'render_preview-Argumente, Hintergründe, Aufnahmemodi und Bildauslieferung.',
  'help.topic.script.title': 'Sandbox-Skripte',
  'help.topic.script.summary': 'run_script-Vertrag, ctx-API, Limits und Beispiele.',
  'help.topic.encoding.title': 'Kodierung',
  'help.topic.encoding.summary':
    'Kodierungserkennung, BOM-Regeln, Warnungen und Standardwerte neuer Dateien.',
  'help.topic.errors.title': 'Fehler und Warnungen',
  'help.topic.errors.summary': 'Fehler- und Warncodes sowie details.help-Struktur.',
  'help.topic.i18n.title': 'Sprachen',
  'help.topic.i18n.summary': 'Unterstützte Sprachen, Sprachaushandlung und Agent-Empfehlungen.',
  'help.topic.concepts.title': 'Datenmodell',
  'help.topic.concepts.summary':
    'Dokumentmodell, revision, vollständiges Schreiben und minimale Änderungen.',

  // Hilfetexte
  'help.hint':
    'help({"topic":"tools"}) listet die Werkzeuge auf. Verwenden Sie für topic den Wert tool:<name> für ein Werkzeug, options für CLI-Optionen oder overview für den Gesamtindex. Mit section="examples" erhalten Sie ein Beispiel.',
  'help.overview.intro': 'Lokale ASS- und SRT-Dateien über zustandsloses HTTP MCP {version}.',
  'help.overview.commandsHeading': 'Befehle',
  'help.overview.toolsHeading': 'Werkzeuge',
  'help.overview.topicsHeading': 'Hilfethemen',
  'help.overview.endpointHeading': 'Endpunkte',
  'help.workflow.steps':
    'Mit list_subtitles Dateien suchen, mit query_events filtern oder mit read_subtitle das ganze Dokument lesen.',
  'help.workflow.write':
    'An write_subtitle das ganze Dokument senden und expectedRevision auf source.revision setzen. Ausgelassene Ereignisse und Stile werden gelöscht. Bei REVISION_CONFLICT erneut lesen.',
  'help.query.intro':
    'query_events akzeptiert nur JSON-ASTs; SQL-Text und dynamische Auswertung werden abgelehnt. Die Wurzel ist ein Prädikat oder ein logischer Knoten mit op "and", "or" oder "not".',
  'help.query.fieldsHeading': 'Felder',
  'help.query.operatorsHeading': 'Operatoren',
  'help.query.operators':
    'Zahlenfelder: eq, neq, gt, gte, lt, lte, between, in, notIn. Text- und Aufzählungsfelder: eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. Zeichenkettenvergleiche unterscheiden standardmäßig Groß-/Kleinschreibung; caseSensitive: false ignoriert sie. matches nutzt eine lineare RE2-ähnliche Engine mit den Flags i, m, s und Mustern bis 200 Zeichen; Rückreferenzen und Lookarounds werden abgelehnt.',
  'help.query.limitsHeading': 'Limits',
  'help.query.limits':
    'and/or max. 32 Einträge; Tiefe 8; 64 Knoten; in/notIn max. 100 Werte; Zeichenkette max. 512 Zeichen; orderBy max. 3; limit 1-500 (Standard 50). Größenüberschreitungen ergeben QUERY_TOO_COMPLEX. Gescannt werden höchstens 1000 Dateien und 20000 Ereignisse; truncated ist nur dann true, wenn die Scan-Obergrenze erreicht wird.',
  'help.render.modesHeading': 'Aufnahmemodi',
  'help.render.modes':
    'full (Standard): Hintergrund oder Videobild mit Untertiteln. background: nur Hintergrund, Untertitel werden nicht geparst. subtitles: nur Untertitel auf transparentem Grund, kein Hintergrund, nur png oder webp.',
  'help.render.backgroundHeading': 'Hintergrund',
  'help.render.background':
    'type kann sein: none (transparent; bei JPEG schwarz), color (#RRGGBB oder #RRGGBBAA), image (PNG, JPEG, WebP) oder video (MP4, WebM, MKV; wird auf timestampMs gesucht, background.seekMs wird zurückgegeben). fit: contain (Standard), cover, stretch.',
  'help.render.browserHeading': 'Browser-Auflösung',
  'help.render.browser':
    'Beim Start wird niemals ein Browser gesucht. Nur render_preview oder ctx.renderPreview lösen die Suche aus: browserPath wird zuerst geprüft, sonst wird Chrome automatisch erkannt und ein Erfolg zwischengespeichert. browserPath muss ein absoluter Pfad zur Chrome/Chromium-Binärdatei sein und darf außerhalb von --root liegen. Fehlschläge werden nicht zwischengespeichert. Mit --no-render wird nie gesucht.',
  'help.render.deliveryHeading': 'Bildauslieferung',
  'help.render.delivery':
    'auto: bis --render-inline-max-bytes kodierte Bytes wird ein Inline-MCP-image zurückgegeben, darüber ein verkleinertes Inline-Bild plus signierter Artefakt-Link. inline: immer inline, bei Bedarf verkleinert, kein Artefakt. file: nur ein signierter resource_link. Die signierte URL lautet /renders/{id}?expires=&sig= und gilt --render-artifact-ttl-minutes Minuten.',
  'help.script.intro':
    'run_script wertet einen einzelnen Funktionsausdruck (ctx, args) => result in einem neuen isolierten Unterprozess aus; kein Zugriff auf Dateisystem, Netzwerk, Prozesse, Module oder Timer; eval, Function und WebAssembly sind gesperrt.',
  'help.script.ctxHeading': 'ctx-API',
  'help.script.ctx':
    'Asynchrone ctx-Methoden verwenden die Schemata und Zugriffsregeln der Werkzeuge. Verfügbar sind {methods}.',
  'help.script.limitsHeading': 'Limits und Fehler',
  'help.script.limits':
    'Grenzen sind {timeoutMs} ms, {memoryMb} MiB, 64 KiB Code sowie je 1 MiB für args und Ausgabe. Standardmäßig 100 Hostaufrufe, höchstens 500. Unbehandelte Werkzeugfehler behalten ihren Code. Sonstige Fehler liefern SCRIPT_ERROR.',
  'help.encoding.body':
    'Jede Datei ohne BOM erzeugt ENCODING_NO_BOM und wird als UTF-8 dekodiert; ein Dekodierfehler liefert UNSUPPORTED_ENCODING mit ENCODING_NO_BOM in details.warnings. Dateien mit BOM nutzen UTF-8, UTF-16LE oder UTF-16BE je nach BOM. Beim Überschreiben bleiben Kodierung, BOM-Status und Zeilenenden erhalten; create: true erzeugt immer UTF-8 mit BOM und LF.',
  'help.errors.intro':
    'Werkzeugfehler liefern isError: true, content[0].text enthält JSON {code, message, details}. code und die Schlüssel von details werden nicht übersetzt; message und warnings werden lokalisiert. details.help enthält die Argumente für das help-Werkzeug, z. B. {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': 'Fehlercodes',
  'help.errors.warningsHeading': 'Warncodes',
  'help.i18n.intro':
    'Eingebaute Sprachen: en (Standard), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    'Der Server kann die Gesprächssprache des Benutzers nicht zuverlässig ableiten. Bitte bei jedem Werkzeugaufruf das Argument lang übergeben (z. B. de), statt sich auf den Standard zu verlassen.',
  'help.i18n.priorityHeading': 'Sprachpriorität',
  'help.i18n.priority':
    'Reihenfolge: lang des Werkzeugs, dann HTTP Accept-Language, zuletzt --lang des Servers. Ein explizites lang überschreibt die anderen; nicht unterstützte oder nicht passende Tags fallen ohne Fehler auf --lang (Standard en) zurück. Antworten tragen Content-Language.',
  'help.i18n.matchingHeading': 'Zuordnungsregeln',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans, zh-SG entsprechen zh-Hans-CN; zh-TW, zh-Hant, zh-HK entsprechen zh-Hant-TW; en-US und en-GB entsprechen en; pt-BR entspricht pt; ja, ko, fr, de, es und ru entsprechen sich selbst.',
  'help.i18n.scopeHeading': 'Lokalisierungsumfang',
  'help.i18n.scope':
    'Lokalisiert: Hilfe, CLI-Meldungen, Werkzeug- und Argumentbeschreibungen, instructions, Zusammenfassungen, Warnungen und Fehlermeldungen. Nicht übersetzt: Werkzeug-, Argument- und Feldnamen, CLI-Optionen, Fehler- und Warncodes, Enum-Werte, Abfragefelder und -operatoren, Protokollmethoden sowie details-Schlüssel.',
  'help.concepts.body':
    'Das Dokument enthält rohe scriptInfo-Zeilen, styles mit 23 Feldern, events mit 10 Feldern, schreibgeschützte attachments und unknownSections sowie warnings. Bei SRT-Dokumenten ist formats null, scriptInfo, styles, attachments und unknownSections sind immer leer, Ereignisse sind immer dialogue mit layer 0, leerem style/name/effect, Margen 0 und mehrzeiligen Texten mit Zeilenumbrüchen. source.revision ist der sha256 der Originalbytes. Schreiben folgt der vollständigen Dokument-Semantik mit expectedRevision: bei ASS behalten unveränderte Zeilen ihre Originalbytes, geänderte Zeilen werden in ihrer Format-Reihenfolge neu serialisiert, neue Entitäten werden an ihre Sektion angehängt; attachments, unknownSections und übersprungene Zeilen bleiben unverändert; bei SRT behalten unveränderte Cues ihre ursprünglichen Zeit- und Textzeilen, und die Nummerierung wird immer in der finalen Reihenfolge von 1 bis N neu vergeben.',
  'help.options.intro':
    'Verwendung: subtitle-edit-mcp [serve] --root <dir> [options]; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json]; subtitle-edit-mcp --help; subtitle-edit-mcp --version.',
  'help.tools.intro':
    'Für einzelne Werkzeuge topic="tool:<name>" mit section="examples", "input" oder "output" verwenden.',

  // Anweisungen und Zusammenfassungen
  instructions:
    'Hilfe über help mit topic="tool:<name>" oder "query" abrufen. lang auf die Gesprächssprache setzen.',
  'summary.list': '{count} Untertiteldatei(en) gefunden',
  'summary.read': '{path} gelesen: {events} Ereignisse, revision {revision}',
  'summary.query': '{returned} Zeile(n) aus {files} Datei(en) zurückgegeben',
  'summary.write': '{path} geschrieben (revision {revision})',
  'summary.write.noop': '{path} unverändert, nicht auf Platte geschrieben',
  'summary.render': '{path} @ {time} gerendert, {width}x{height}, {active} aktive(s) Ereignis(se)',
  'summary.render.artifact': 'Artefakt: {url} (gültig bis {expiresAt})',
  'summary.render.downscaled': 'Inline-Bild auf {width}x{height} verkleinert',
  'summary.script': 'Skript in {elapsedMs} ms mit {hostCalls} Host-Aufruf(en) beendet',
  'render.artifact.description':
    'Originales Render-Artefakt {width}x{height}, gültig bis {expiresAt}',
  'cli.unknownCommand': 'Unbekannter Befehl: {command}',
  'cli.unknownOption': 'Unbekannte Option: {option}',
  'cli.unexpectedArgument': 'Unerwartetes Argument: {argument}',
  'cli.missingRoot': 'Pflichtoption fehlt: --root <dir>',
  'cli.nonLoopbackRequiresToken': 'Eine nicht-lokale Lauschadresse erfordert --token',
  'cli.invalidOption': 'Ungültiger Wert für {option}',
  'cli.serverStarted': 'subtitle-edit-mcp lauscht auf {url}',
  'cli.relayPairing':
    'Kopieren Sie die gesamte mit aegisub-mcp beginnende Zeile aus dem Terminal und fügen Sie sie in die MCP-Seitenleiste von Aegisub Web ein.',
  'cli.usage': 'Verwendung',
  'cli.commands': 'Befehle',
  'cli.helpTopicMissing': 'Unbekanntes Hilfethema: {topic}',
  'cli.availableTopics': 'Verfügbare Themen',

  // Hilfe-Struktur
  'help.heading.summary': 'Zusammenfassung',
  'help.heading.input': 'Eingabe',
  'help.heading.output': 'Ausgabe',
  'help.heading.errors': 'Fehler',
  'help.heading.examples': 'Beispiele',
  'help.heading.parameters': 'Parameter',
  'help.heading.outputFields': 'Ergebnisfelder',
  'help.heading.related': 'Verwandte Themen',
  'help.heading.fields': 'Felder',
  'help.heading.operators': 'Operatoren',
  'help.heading.limits': 'Limits',
  'help.heading.modes': 'Aufnahmemodi',
  'help.heading.background': 'Hintergrund',
  'help.heading.browser': 'Browser-Auflösung',
  'help.heading.delivery': 'Bildauslieferung',
  'help.heading.ctx': 'ctx-API',
  'help.heading.priority': 'Sprachpriorität',
  'help.heading.matching': 'Zuordnungsregeln',
  'help.heading.scope': 'Lokalisierungsumfang',
  'help.table.type': 'Typ',
  'help.table.description': 'Beschreibung',
  'help.table.option': 'Option',
  'help.table.code': 'Code',
  'help.table.meaning': 'Bedeutung',
  'help.table.default': 'Standard',
  'help.table.field': 'Feld',
  'help.table.topic': 'Thema',
  'help.value.none': 'Kein weiterer Inhalt in diesem Abschnitt.',
  'help.tool.schema':
    '? kennzeichnet optionale Felder. Das vollständige JSON-Schema erhalten Sie mit section="input" oder "output".',

  // Abfragefelder
  'help.field.path': 'Relativer Dateipfad ab dem Wurzelverzeichnis.',
  'help.field.id': 'Ereignis-ID, eindeutig innerhalb der aktuellen revision.',
  'help.field.type': 'Ereignistyp: dialogue oder comment.',
  'help.field.layer': 'Ebene des Ereignisses; bei SRT immer 0.',
  'help.field.startMs': 'Startzeit in Millisekunden.',
  'help.field.endMs': 'Endzeit in Millisekunden.',
  'help.field.durationMs': 'Abgeleitete Dauer in Millisekunden (endMs - startMs).',
  'help.field.style': 'Stilname; bei SRT leer.',
  'help.field.name': 'ASS-Feld Name (Sprecher oder Rolle); bei SRT leer.',
  'help.field.marginL': 'Linker Rand; bei SRT immer 0.',
  'help.field.marginR': 'Rechter Rand; bei SRT immer 0.',
  'help.field.marginV': 'Vertikaler Rand; bei SRT immer 0.',
  'help.field.effect': 'Effekttext; bei SRT leer.',
  'help.field.text':
    'Roher ASS-Text mit Override-Tags; bei SRT roher Cue-Text mit Zeilenumbrüchen.',
  'help.field.plainText':
    'Klartext ohne Override-Tags; SRT entfernt zusätzlich <...>- und {...}-Tags.',
  'help.field.sourceLine':
    'Startzeilennummer des Ereignisses in der Originaldatei; bei SRT die Startzeile des Cues (Indexzeile, falls vorhanden).',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': 'Ganzzahl',
  'help.field.string': 'Zeichenkette',
  'help.query.exampleNote':
    'Zeitüberlappung: startMs < rangeEnd AND endMs > rangeStart; vollständige Enthaltung: startMs >= rangeStart AND endMs <= rangeEnd.',
}
