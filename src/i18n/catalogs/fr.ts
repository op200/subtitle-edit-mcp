import type { MessageKey } from './en.ts'

export const fr: Record<MessageKey, string> = {
  // Erreurs
  'error.INVALID_ARGUMENT': 'Argument invalide',
  'error.INVALID_DOCUMENT': 'Document de sous-titres invalide',
  'error.TOPIC_NOT_FOUND': 'Sujet d’aide introuvable',
  'error.QUERY_TOO_COMPLEX': 'La requête dépasse les limites de complexité',
  'error.PATH_INVALID': 'Chemin invalide',
  'error.PATH_OUTSIDE_ROOT': 'Le chemin sort du répertoire racine autorisé',
  'error.NOT_FOUND': 'Fichier ou répertoire introuvable',
  'error.NOT_A_DIRECTORY': 'Le chemin n’est pas un répertoire',
  'error.ALREADY_EXISTS': 'Le fichier existe déjà',
  'error.UNSUPPORTED_FORMAT': 'Format de sous-titres non pris en charge',
  'error.UNSUPPORTED_ENCODING': 'Encodage de texte non pris en charge ou impossible à décoder',
  'error.UNSUPPORTED_EVENT_FORMAT': 'Format d’événement non pris en charge',
  'error.TOO_MANY_EVENTS': 'Trop d’événements de sous-titres',
  'error.FILE_TOO_LARGE': 'Le fichier dépasse la limite de taille',
  'error.PARSE_ERROR': 'Échec de l’analyse du fichier de sous-titres',
  'error.READ_FAILED': 'Échec de la lecture du fichier de sous-titres',
  'error.REVISION_CONFLICT': 'Le fichier a été modifié après sa lecture',
  'error.STYLE_IN_USE': 'Impossible de supprimer un style encore référencé par des événements',
  'error.READ_ONLY': 'Le serveur fonctionne en mode lecture seule',
  'error.SCRIPT_DISABLED': 'L’exécution de scripts est désactivée',
  'error.SCRIPT_ERROR': 'Échec de l’exécution du script',
  'error.SCRIPT_ERROR.syntax': 'Le script comporte une erreur de syntaxe',
  'error.SCRIPT_ERROR.runtime': 'Le script a levé une erreur non interceptée',
  'error.SCRIPT_ERROR.not_function': 'Le script doit être évalué en une expression de fonction',
  'error.SCRIPT_ERROR.serialize': 'Le résultat du script n’est pas sérialisable en JSON',
  'error.SCRIPT_TIMEOUT': 'Délai d’exécution du script dépassé',
  'error.SCRIPT_LIMIT_EXCEEDED': 'Le script dépasse les limites d’exécution',
  'error.RENDER_DISABLED': 'Le rendu des aperçus est désactivé',
  'error.RENDERER_UNAVAILABLE': 'Aucun navigateur Chrome ou Chromium disponible',
  'error.UNSUPPORTED_BACKGROUND_FORMAT': 'Format d’arrière-plan non pris en charge',
  'error.BACKGROUND_DECODE_FAILED': 'Échec du décodage de l’image ou de la vidéo d’arrière-plan',
  'error.TIMESTAMP_OUT_OF_RANGE': 'Horodatage hors limites',
  'error.RENDER_FAILED': 'Échec du rendu de l’aperçu',
  'error.RENDER_TIMEOUT': 'Délai de rendu de l’aperçu dépassé',
  'error.WRITE_FAILED': 'Échec de l’écriture du fichier de sous-titres',

  // Avertissements
  'warn.ENCODING_NO_BOM': 'Le fichier n’a pas de marque d’ordre des octets ; décodage en UTF-8',
  'warn.SKIPPED_STYLE_LINE': 'Ligne de style invalide ignorée',
  'warn.SKIPPED_EVENT_LINE': 'Ligne d’événement invalide ignorée',
  'warn.SKIPPED_SRT_BLOCK': 'Bloc de sous-titre SRT invalide ignoré',
  'warn.LEGACY_FORMAT_ALIAS': 'Le format d’événement utilise d’anciens alias de champs',
  'warn.DUPLICATE_STYLE': 'Nom de style en double',
  'warn.UNKNOWN_STYLE': 'Un événement référence un style non défini',
  'warn.TIME_PRECISION_TRUNCATED': 'Précision en millisecondes tronquée en centièmes de seconde',
  'warn.NO_ACTIVE_EVENTS': 'Aucun événement de sous-titres actif à cet horodatage',
  'warn.INLINE_DOWNSCALED':
    'Image réduite à {width}x{height} pour respecter la limite de taille en ligne',
  'warn.FONT_FALLBACK':
    'La police « {font} » est indisponible ; une police de secours a été utilisée',

  // Titres des outils
  'tool.help.title': 'Aide',
  'tool.list_subtitles.title': 'Lister les sous-titres',
  'tool.read_subtitle.title': 'Lire un sous-titre',
  'tool.query_events.title': 'Interroger les événements',
  'tool.render_preview.title': 'Rendre un aperçu',
  'tool.write_subtitle.title': 'Écrire un sous-titre',
  'tool.run_script.title': 'Exécuter un script',

  // Descriptions des outils
  'tool.help.desc':
    'Consultez l’aide intégrée sur les outils, arguments, options CLI, syntaxe de requête, rendu et sandbox. En cas de doute, appelez d’abord cet outil.',
  'tool.list_subtitles.desc':
    'Liste les fichiers de sous-titres ASS et SRT sous la racine. En cas de doute sur les arguments, appelez help avec topic "tool:list_subtitles".',
  'tool.read_subtitle.desc':
    'Lit et analyse le document ASS ou SRT complet avec sa revision. En cas de doute sur la structure retournée, appelez help avec topic "tool:read_subtitle".',
  'tool.query_events.desc':
    'Interroge les événements de sous-titres avec un AST JSON structuré : mots-clés, filtres de champs, plages temporelles et opérateurs logiques. En cas de doute sur les champs ou opérateurs, appelez help avec topic "query".',
  'tool.render_preview.desc':
    'Rend une capture d’aperçu ASS ou SRT à un horodatage donné, avec un arrière-plan uni, une image ou une vidéo, en modes full, background ou subtitles. En cas de doute sur les arguments ou la livraison d’image, appelez help avec topic "render".',
  'tool.write_subtitle.desc':
    'Écrit le document complet sur disque avec contrôle de concurrence expectedRevision et réécriture minimale des lignes. En cas de doute sur les champs ou la sémantique d’écriture, appelez help avec topic "tool:write_subtitle".',
  'tool.run_script.desc':
    'Exécute une fonction JavaScript unique dans une sandbox isolée avec une API ctx contrôlée pour interroger, traiter et écrire. En cas de doute sur l’API ou les limites, appelez help avec topic "script".',

  // Arguments
  'param.lang':
    'Balise de langue BCP 47 pour cet appel ; transmettez de préférence la langue de conversation de l’utilisateur, par exemple fr.',
  'param.path': 'Chemin du sous-titre à l’intérieur de la racine (style POSIX).',
  'param.directory': 'Chemin du répertoire à l’intérieur de la racine (style POSIX).',
  'param.recursive': 'Parcourir récursivement les sous-répertoires.',
  'param.limit': 'Nombre maximal de résultats retournés.',
  'param.offset': 'Décalage de la première ligne retournée.',
  'param.includeTotal': 'Retourner le nombre total de lignes correspondantes.',
  'param.topic': 'Sujet d’aide ; par défaut overview.',
  'param.section': 'Section de l’aide à retourner ; par défaut all.',
  'param.select': 'Champs à projeter (au moins un) ; path est toujours inclus.',
  'param.where': 'AST JSON de condition ; s’il est omis, tous les événements correspondent.',
  'param.orderBy': 'Tri, 3 entrées maximum ; path asc et sourceLine asc sont ajoutés par défaut.',
  'param.document':
    'Document complet à écrire (schemaVersion 1, avec scriptInfo, styles et events ; pour le SRT, seuls events[].type, startMs, endMs et text sont utilisés).',
  'param.expectedRevision':
    'revision obtenue lors de la lecture ; obligatoire pour une mise à jour.',
  'param.create':
    'true pour créer un nouveau fichier ; échoue s’il existe déjà ou si le répertoire parent n’existe pas.',
  'param.timestampMs':
    'Horodatage de rendu en millisecondes ; sélectionne les événements actifs et positionne la vidéo.',
  'param.viewport': 'Dimensions du canevas de sortie en pixels, avec width et height.',
  'param.mode':
    'Mode de capture : full (arrière-plan + sous-titres), background (sans sous-titres) ou subtitles (sous-titres sur fond transparent).',
  'param.background': 'Source d’arrière-plan : none, color, image ou video.',
  'param.browserPath':
    'Chemin absolu facultatif de l’exécutable Chrome/Chromium, utilisé uniquement pour cette requête.',
  'param.format': 'Format d’image de sortie : png, jpeg ou webp.',
  'param.quality': 'Qualité JPEG/WebP de 1 à 100 ; par défaut 90.',
  'param.delivery': 'Mode de livraison de l’image : auto, inline ou file.',
  'param.code': 'Expression de fonction JavaScript unique, par exemple (ctx, args) => result.',
  'param.args': 'Données JSON transmises à la fonction du script.',
  'param.limits':
    'Limites d’exécution ; elles ne peuvent que resserrer les limites du serveur ; les valeurs supérieures sont plafonnées à la limite du serveur.',
  'param.pathQuery': 'Chemin de fichier unique pour la requête ; exclusif avec directory.',
  'param.directoryQuery':
    'Chemin de répertoire pour la requête ; par défaut "." ; exclusif avec path.',

  // Options CLI
  'option.--root.desc':
    'Répertoire racine limitant tous les accès fichiers ; obligatoire pour serve.',
  'option.--host.desc':
    'Adresse d’écoute ; par défaut 127.0.0.1 ; une adresse non locale exige --token.',
  'option.--port.desc': 'Port d’écoute ; par défaut 7801.',
  'option.--read-only.desc':
    'Autorise uniquement lecture, listage, requête et rendu ; refuse les écritures.',
  'option.--token.desc': 'Exige Authorization: Bearer <token> sur chaque requête HTTP.',
  'option.--backup.desc': 'Crée une sauvegarde .bak à côté du fichier avant de l’écraser.',
  'option.--lang.desc': 'Langue de réponse par défaut ; par défaut en.',
  'option.--max-events.desc':
    'Nombre maximal d’événements par fichier de sous-titres ; par défaut 20000.',
  'option.--max-file-size.desc':
    'Taille maximale d’un fichier de sous-titres en octets ; par défaut 67108864.',
  'option.--no-script.desc': 'Désactive run_script et le retire de tools/list.',
  'option.--script-timeout-ms.desc':
    'Délai réel maximal d’un script en ms ; par défaut 2000, maximum 10000.',
  'option.--script-memory-mb.desc':
    'Limite mémoire d’un script en MiB ; par défaut 32, maximum 256.',
  'option.--no-render.desc': 'Désactive render_preview et le retire de tools/list.',
  'option.--render-max-width.desc':
    'Largeur maximale d’un aperçu en pixels ; par défaut 1920, maximum 4096.',
  'option.--render-max-height.desc':
    'Hauteur maximale d’un aperçu en pixels ; par défaut 1080, maximum 4096.',
  'option.--render-inline-max-bytes.desc':
    'Limite en octets de l’image originale renvoyée en ligne ; par défaut 2000000.',
  'option.--render-artifact-ttl-minutes.desc':
    'Durée de validité de l’URL signée d’un rendu en minutes ; par défaut 15.',
  'option.--render-timeout-ms.desc':
    'Délai maximal d’un rendu en ms ; par défaut 10000, maximum 60000.',
  'option.--help.desc': 'Affiche l’aide CLI ; équivalent à help overview.',
  'option.--version.desc': 'Affiche la version du serveur.',
  'option.--format.desc': 'Format de sortie de help : text ou json ; par défaut text.',

  // Titres et résumés des sujets d’aide
  'help.topic.overview.title': 'Vue d’ensemble',
  'help.topic.overview.summary':
    'Vue d’ensemble du service, des outils, des options CLI et de l’index d’aide.',
  'help.topic.workflow.title': 'Flux de travail',
  'help.topic.workflow.summary':
    'Parcours courants de lecture, requête, rendu, écriture et script.',
  'help.topic.tools.title': 'Outils',
  'help.topic.tools.summary': 'Liste de tous les outils MCP et de leurs descriptions.',
  'help.topic.options.title': 'Options',
  'help.topic.options.summary': 'Toutes les commandes et options CLI.',
  'help.topic.query.title': 'Syntaxe de requête',
  'help.topic.query.summary': 'Champs, opérateurs, structure AST et exemples de query_events.',
  'help.topic.render.title': 'Rendu',
  'help.topic.render.summary':
    'Arguments de render_preview, arrière-plans, modes de capture et livraison d’image.',
  'help.topic.script.title': 'Scripts en sandbox',
  'help.topic.script.summary': 'Contrat de run_script, API ctx, limites et exemples.',
  'help.topic.encoding.title': 'Encodage',
  'help.topic.encoding.summary':
    'Détection d’encodage, règles BOM, avertissements et valeurs par défaut des nouveaux fichiers.',
  'help.topic.errors.title': 'Erreurs et avertissements',
  'help.topic.errors.summary': 'Codes d’erreur, codes d’avertissement et structure details.help.',
  'help.topic.i18n.title': 'Langues',
  'help.topic.i18n.summary':
    'Langues prises en charge, négociation de langue et conseils pour les agents.',
  'help.topic.concepts.title': 'Modèle de données',
  'help.topic.concepts.summary':
    'Modèle de document, revision, écriture complète et réécriture minimale.',

  // Corps de l’aide
  'help.hint':
    'En cas de doute sur un outil, un argument, un champ, un opérateur de requête, une option de rendu, l’API sandbox ou une erreur, appelez d’abord l’outil help. CLI : subtitle-edit-mcp help ; HTTP : GET /help.',
  'help.overview.intro':
    'subtitle-edit-mcp lit, interroge, rend et écrit des fichiers de sous-titres ASS et SRT locaux via MCP HTTP sans état (protocole 2026-07-28).',
  'help.overview.commandsHeading': 'Commandes',
  'help.overview.toolsHeading': 'Outils',
  'help.overview.optionsHeading': 'Options CLI',
  'help.overview.topicsHeading': 'Sujets d’aide',
  'help.overview.endpointHeading': 'Points de terminaison',
  'help.workflow.steps':
    '1. En cas de doute, appelez d’abord help.\n2. Utilisez list_subtitles pour découvrir les fichiers .ass et .srt sous la racine.\n3. Utilisez read_subtitle pour obtenir le document complet et source.revision.\n4. Facultatif : query_events pour des requêtes ciblées ou run_script pour un traitement personnalisé.\n5. Facultatif : render_preview pour capturer un instant avec un arrière-plan uni, une image ou une vidéo.\n6. Modifiez le document (sémantique de document complet ; les événements et styles omis sont supprimés).\n7. Appelez write_subtitle avec expectedRevision ; en cas de REVISION_CONFLICT, relisez et réessayez.',
  'help.query.intro':
    'query_events n’accepte qu’un AST JSON ; le texte SQL et l’évaluation dynamique sont refusés. La racine est un prédicat ou un nœud logique d’op "and", "or" ou "not".',
  'help.query.fieldsHeading': 'Champs',
  'help.query.operatorsHeading': 'Opérateurs',
  'help.query.operators':
    'Champs numériques : eq, neq, gt, gte, lt, lte, between, in, notIn. Champs texte et énumérés : eq, neq, in, notIn, contains, notContains, startsWith, endsWith, matches. Les comparaisons de chaînes respectent la casse par défaut ; caseSensitive: false l’ignore. matches utilise un moteur linéaire de style RE2, avec les drapeaux i, m, s et un motif de 200 caractères maximum ; les références arrière et les assertions de regard sont refusées.',
  'help.query.limitsHeading': 'Limites',
  'help.query.limits':
    'and/or : 32 entrées maximum ; profondeur 8 ; 64 nœuds ; in/notIn : 100 valeurs ; chaîne : 512 caractères ; orderBy : 3 entrées ; limit : 1 à 500 (50 par défaut). Les dépassements renvoient QUERY_TOO_COMPLEX. Le balayage est limité à 1000 fichiers et 20000 événements ; truncated vaut true uniquement lorsque le plafond de balayage est atteint.',
  'help.query.exampleHeading': 'Exemple',
  'help.render.modesHeading': 'Modes de capture',
  'help.render.modes':
    'full (par défaut) : arrière-plan ou image vidéo avec sous-titres. background : arrière-plan seul, sans analyser les sous-titres. subtitles : sous-titres seuls sur canevas transparent, sans arrière-plan, en png ou webp uniquement.',
  'help.render.backgroundHeading': 'Arrière-plan',
  'help.render.background':
    'type peut être none (transparent ; noir en JPEG), color (#RRGGBB ou #RRGGBBAA), image (PNG, JPEG, WebP) ou video (MP4, WebM, MKV ; positionné à timestampMs avec background.seekMs). fit accepte contain (par défaut), cover ou stretch.',
  'help.render.browserHeading': 'Résolution du navigateur',
  'help.render.browser':
    'Le serveur ne détecte jamais de navigateur au démarrage. Seuls render_preview ou ctx.renderPreview le font : browserPath est validé en priorité, sinon Chrome est détecté automatiquement et le succès est mis en cache. browserPath doit être un chemin absolu vers un exécutable Chrome/Chromium, éventuellement hors de --root. Les échecs ne sont pas mis en cache. --no-render ne sonde jamais de navigateur.',
  'help.render.deliveryHeading': 'Livraison de l’image',
  'help.render.delivery':
    'auto : si les octets encodés ne dépassent pas --render-inline-max-bytes, renvoie une image MCP inline ; sinon renvoie une image inline réduite plus un lien d’artefact signé. inline : toujours en ligne, réduite si nécessaire, sans artefact. file : uniquement un resource_link d’artefact signé. L’URL signée est /renders/{id}?expires=&sig=, valable --render-artifact-ttl-minutes minutes.',
  'help.script.intro':
    'run_script évalue une expression de fonction unique (ctx, args) => result dans un nouveau sous-processus isolé, sans accès au système de fichiers, au réseau, aux processus, aux modules ni aux minuteurs ; eval, Function et WebAssembly sont interdits.',
  'help.script.ctxHeading': 'API ctx',
  'help.script.ctx':
    'Toutes les méthodes ctx sont asynchrones et partagent les schémas des outils : help, listSubtitles, readSubtitle, queryEvents, renderPreview (livraison forcée en file), writeSubtitle. ctx.runScript n’existe pas. Chaque appel revalide arguments, chemins, revision et lecture seule ; les résultats sont copiés en profondeur via JSON.',
  'help.script.limitsHeading': 'Limites et erreurs',
  'help.script.limits':
    'Valeurs par défaut : délai 2000 ms (max 10000), mémoire 32 MiB (max 256), code 64 KiB, entrée et sortie 1 MiB chacune, appels hôte 100 (max 500). limits ne peut que resserrer les limites du serveur. Une erreur métier non interceptée conserve son code ; les autres échecs donnent SCRIPT_ERROR.',
  'help.encoding.body':
    'Tout fichier sans BOM émet ENCODING_NO_BOM et est décodé en UTF-8 ; un échec de décodage donne UNSUPPORTED_ENCODING avec ENCODING_NO_BOM dans details.warnings. Les fichiers avec BOM utilisent UTF-8, UTF-16LE ou UTF-16BE selon le BOM. L’écrasement conserve l’encodage, le BOM et les fins de ligne d’origine ; create: true crée toujours un fichier UTF-8 with BOM en LF.',
  'help.errors.intro':
    'Une erreur d’outil renvoie isError: true avec content[0].text contenant JSON {code, message, details}. code et les clés de details ne sont pas traduits ; message et warnings sont localisés. details.help donne les arguments à passer à help, par exemple {"tool":"help","arguments":{"topic":"tool:write_subtitle"}}.',
  'help.errors.codesHeading': 'Codes d’erreur',
  'help.errors.warningsHeading': 'Codes d’avertissement',
  'help.i18n.intro':
    'Langues intégrées : en (par défaut), zh-Hans-CN, zh-Hant-TW, ja, ko, fr, de, es, pt, ru.',
  'help.i18n.advice':
    'Le serveur ne peut pas déduire fiablement la langue de conversation de l’utilisateur. Passez systématiquement l’argument lang lors de chaque appel d’outil (par exemple fr), sans dépendre de la valeur par défaut.',
  'help.i18n.priorityHeading': 'Priorité des langues',
  'help.i18n.priority':
    'Ordre de résolution : argument lang de l’outil, puis HTTP Accept-Language, enfin --lang du serveur. Un lang explicite l’emporte ; une balise inconnue ou non prise en charge retombe sans erreur sur --lang (en par défaut). La réponse contient Content-Language.',
  'help.i18n.matchingHeading': 'Règles de correspondance',
  'help.i18n.matching':
    'zh, zh-CN, zh-Hans et zh-SG correspondent à zh-Hans-CN ; zh-TW, zh-Hant et zh-HK à zh-Hant-TW ; en-US et en-GB à en ; pt-BR à pt ; ja, ko, fr, de, es et ru correspondent à eux-mêmes.',
  'help.i18n.scopeHeading': 'Portée de la localisation',
  'help.i18n.scope':
    'Éléments localisés : aide, messages CLI, descriptions des outils et arguments, instructions, résumés, avertissements et messages d’erreur. Non traduits : noms d’outils, d’arguments, de champs, options CLI, codes d’erreur et d’avertissement, valeurs d’énumération, champs et opérateurs de requête, méthodes du protocole et clés de details.',
  'help.concepts.body':
    'Le document contient les lignes brutes de scriptInfo, les styles à 23 champs, les events à 10 champs, les attachments et unknownSections en lecture seule, ainsi que warnings. Pour un document SRT, formats vaut null, scriptInfo, styles, attachments et unknownSections sont toujours vides, les événements sont toujours dialogue avec layer à 0, style/name/effect vides, marges à 0, et les textes multilignes joints par des retours à la ligne. source.revision est le sha256 des octets du fichier original. L’écriture suit la sémantique de document complet avec expectedRevision : pour l’ASS, les lignes inchangées gardent leurs octets d’origine, les lignes modifiées sont resérialisées dans leur ordre Format, les nouvelles entités sont ajoutées à leur section ; attachments, unknownSections et lignes ignorées ne sont jamais modifiés ; pour le SRT, les cues inchangés conservent leurs lignes de temps et de texte d’origine et la numérotation est toujours renumérotée de 1 à N dans l’ordre final.',
  'help.options.intro':
    'Utilisation : subtitle-edit-mcp [serve] --root <dir> [options] ; subtitle-edit-mcp help [topic] [--lang <locale>] [--format text|json] ; subtitle-edit-mcp --help ; subtitle-edit-mcp --version.',
  'help.tools.intro':
    'Utilisez help(topic: "tool:<name>") pour la documentation complète des arguments, résultats, erreurs et exemples.',

  // Instructions et résumés
  instructions:
    'Ce serveur lit et écrit des fichiers de sous-titres ASS et SRT locaux et rend des aperçus à un horodatage donné. En cas de doute sur un outil, un argument, un champ, la syntaxe des requêtes, les options de rendu, l’API sandbox ou la gestion des erreurs, appelez d’abord l’outil help ; CLI : subtitle-edit-mcp help ; HTTP : GET /help. Langue : la langue de réponse par défaut est en. Déduisez la langue de conversation de l’utilisateur et transmettez sa balise BCP 47 comme argument lang à chaque appel d’outil (par exemple fr) afin que l’aide, les résumés, les avertissements et les erreurs correspondent. Flux d’édition : list_subtitles -> read_subtitle pour obtenir revision -> modifier le document -> write_subtitle avec expectedRevision. L’écriture est un document complet : les événements et styles omis sont supprimés. Flux d’aperçu : render_preview avec path, timestampMs, viewport et éventuellement un arrière-plan image ou vidéo.',
  'summary.help': 'Aide pour {topic} ({lang})',
  'summary.list': '{count} fichier(s) de sous-titres trouvé(s)',
  'summary.read': '{path} lu : {events} événement(s), revision {revision}',
  'summary.query': '{returned} ligne(s) retournée(s) depuis {files} fichier(s)',
  'summary.write': '{path} écrit (revision {revision})',
  'summary.write.noop': '{path} inchangé, aucune écriture disque',
  'summary.render': '{path} @ {time} rendu, {width}x{height}, {active} événement(s) actif(s)',
  'summary.render.artifact': 'Artefact : {url} (expire le {expiresAt})',
  'summary.render.downscaled': 'Image en ligne réduite à {width}x{height}',
  'summary.script': 'Script terminé en {elapsedMs} ms avec {hostCalls} appel(s) hôte',
  'render.artifact.description':
    'Artefact de rendu original {width}x{height}, valable jusqu’au {expiresAt}',
  'cli.unknownCommand': 'Commande inconnue : {command}',
  'cli.unknownOption': 'Option inconnue : {option}',
  'cli.unexpectedArgument': 'Argument inattendu : {argument}',
  'cli.missingRoot': 'Option obligatoire manquante : --root <dir>',
  'cli.nonLoopbackRequiresToken': 'Une adresse d’écoute non locale exige --token',
  'cli.invalidOption': 'Valeur invalide pour {option}',
  'cli.serverStarted': 'subtitle-edit-mcp écoute sur {url}',
  'cli.usage': 'Utilisation',
  'cli.commands': 'Commandes',
  'cli.helpTopicMissing': 'Sujet d’aide inconnu : {topic}',
  'cli.availableTopics': 'Sujets disponibles',

  // Titres de structure de l’aide
  'help.heading.summary': 'Résumé',
  'help.heading.input': 'Entrée',
  'help.heading.output': 'Sortie',
  'help.heading.errors': 'Erreurs',
  'help.heading.examples': 'Exemples',
  'help.heading.parameters': 'Paramètres',
  'help.heading.outputFields': 'Champs du résultat',
  'help.heading.related': 'Sujets liés',
  'help.heading.fields': 'Champs',
  'help.heading.operators': 'Opérateurs',
  'help.heading.limits': 'Limites',
  'help.heading.modes': 'Modes de capture',
  'help.heading.background': 'Arrière-plan',
  'help.heading.browser': 'Résolution du navigateur',
  'help.heading.delivery': 'Livraison de l’image',
  'help.heading.ctx': 'API ctx',
  'help.heading.priority': 'Priorité des langues',
  'help.heading.matching': 'Règles de correspondance',
  'help.heading.scope': 'Portée de la localisation',
  'help.table.parameter': 'Paramètre',
  'help.table.type': 'Type',
  'help.table.required': 'Obligatoire',
  'help.table.description': 'Description',
  'help.table.option': 'Option',
  'help.table.code': 'Code',
  'help.table.meaning': 'Signification',
  'help.table.default': 'Valeur par défaut',
  'help.table.field': 'Champ',
  'help.table.topic': 'Sujet',
  'help.value.yes': 'oui',
  'help.value.no': 'non',
  'help.value.none': 'Aucun contenu supplémentaire dans cette section.',
  'help.tool.invocation': 'Invocation : tools/call {name} avec les arguments ci-dessous.',

  // Champs de requête
  'help.field.path': 'Chemin relatif du fichier depuis la racine.',
  'help.field.id': 'Identifiant d’événement unique pour la revision actuelle.',
  'help.field.type': 'Type d’événement : dialogue ou comment.',
  'help.field.layer': 'Calque de l’événement ; toujours 0 pour le SRT.',
  'help.field.startMs': 'Heure de début en millisecondes.',
  'help.field.endMs': 'Heure de fin en millisecondes.',
  'help.field.durationMs': 'Durée dérivée en millisecondes (endMs - startMs).',
  'help.field.style': 'Nom du style ; chaîne vide pour le SRT.',
  'help.field.name': 'Champ Name ASS (interlocuteur ou rôle) ; chaîne vide pour le SRT.',
  'help.field.marginL': 'Marge gauche ; toujours 0 pour le SRT.',
  'help.field.marginR': 'Marge droite ; toujours 0 pour le SRT.',
  'help.field.marginV': 'Marge verticale ; toujours 0 pour le SRT.',
  'help.field.effect': 'Texte d’effet ; chaîne vide pour le SRT.',
  'help.field.text':
    'Texte ASS brut avec les balises de remplacement ; pour le SRT, texte brut du cue avec retours à la ligne.',
  'help.field.plainText':
    'Texte brut sans balises : ASS retire les balises de remplacement ; SRT retire aussi <...> et {...}.',
  'help.field.sourceLine':
    'Numéro de ligne de départ de l’événement dans le fichier d’origine ; pour le SRT, ligne de départ du cue (ligne d’index si présente).',
  'help.field.typeValues': 'dialogue | comment',
  'help.field.int': 'entier',
  'help.field.string': 'chaîne',
  'help.query.exampleNote':
    'Chevauchement temporel : startMs < rangeEnd AND endMs > rangeStart ; inclusion complète : startMs >= rangeStart AND endMs <= rangeEnd.',
  'help.render.exampleHeading': 'Exemple',
  'help.script.exampleHeading': 'Exemple',
}
