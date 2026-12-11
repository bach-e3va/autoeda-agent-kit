#!/usr/bin/env node

// dist/cli.js
import { spawn } from "node:child_process";
import crypto6 from "node:crypto";
import fsSync from "node:fs";
import fs5 from "node:fs/promises";
import http2 from "node:http";
import os2 from "node:os";
import path5 from "node:path";

// ../../packages/shared/dist/bridge.js
var BRIDGE_MIN_COMPATIBLE_VERSION = "1.5.1";
var BRIDGE_HEARTBEAT_WINDOW_MS = 3 * 60 * 1e3;
var BRIDGE_DEFAULT_HEARTBEAT_INTERVAL_MS = 60 * 1e3;
var BRIDGE_CREDENTIAL_TTL_MS = 90 * 24 * 60 * 60 * 1e3;
var SEMVER_CORE_RE = /^v?(\d+)\.(\d+)\.(\d+)/;
function parseSemverCore(version) {
  if (!version)
    return null;
  const match = SEMVER_CORE_RE.exec(version.trim());
  if (!match)
    return null;
  return {
    major: Number.parseInt(match[1], 10),
    minor: Number.parseInt(match[2], 10),
    patch: Number.parseInt(match[3], 10)
  };
}
function compareSemverCore(a, b) {
  if (a.major !== b.major)
    return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor)
    return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch)
    return a.patch < b.patch ? -1 : 1;
  return 0;
}
function evaluateBridgeCompatibility(bridgeVersion, serverVersion, minCompatibleVersion = BRIDGE_MIN_COMPATIBLE_VERSION) {
  const cleanBridge = bridgeVersion?.trim() || null;
  if (!cleanBridge) {
    return {
      status: "unknown",
      bridgeVersion: null,
      serverVersion,
      minCompatibleVersion,
      reason: "La estaci\xF3n a\xFAn no ha informado su versi\xF3n de Bridge."
    };
  }
  const parsedBridge = parseSemverCore(cleanBridge);
  const parsedServer = parseSemverCore(serverVersion);
  const parsedMin = parseSemverCore(minCompatibleVersion);
  if (!parsedBridge || !parsedServer || !parsedMin) {
    return {
      status: "incompatible",
      bridgeVersion: cleanBridge,
      serverVersion,
      minCompatibleVersion,
      reason: `Versi\xF3n de Bridge no v\xE1lida (${cleanBridge}).`
    };
  }
  if (parsedBridge.major !== parsedServer.major) {
    return {
      status: "incompatible",
      bridgeVersion: cleanBridge,
      serverVersion,
      minCompatibleVersion,
      reason: `Incompatibilidad mayor: Bridge v${cleanBridge} frente a servidor v${serverVersion}.`
    };
  }
  if (compareSemverCore(parsedBridge, parsedMin) < 0) {
    return {
      status: "incompatible",
      bridgeVersion: cleanBridge,
      serverVersion,
      minCompatibleVersion,
      reason: `Bridge v${cleanBridge} es anterior a la versi\xF3n m\xEDnima compatible v${minCompatibleVersion}. Actualiza desde autoeda-agent-kit.`
    };
  }
  if (parsedBridge.minor > parsedServer.minor) {
    return {
      status: "incompatible",
      bridgeVersion: cleanBridge,
      serverVersion,
      minCompatibleVersion,
      reason: `Bridge v${cleanBridge} requiere una versi\xF3n m\xE1s reciente del servidor (actual v${serverVersion}).`
    };
  }
  return {
    status: "compatible",
    bridgeVersion: cleanBridge,
    serverVersion,
    minCompatibleVersion,
    reason: null
  };
}

// ../../packages/shared/dist/mcp.js
var READ_ONLY_ANNOTATIONS = (title) => ({
  title,
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
});
var WRITE_ANNOTATIONS = (title, options = {}) => ({
  title,
  readOnlyHint: false,
  destructiveHint: options.destructive ?? false,
  idempotentHint: options.idempotent ?? false,
  openWorldHint: false
});
var AUTOEDA_ENGINE_METADATA = {
  reqRulesVersion: "req-rules-1.2.0",
  reqRuleRange: "REQ-Q001..REQ-Q019",
  arcRulesVersion: "arc-rules-1.2.0",
  arcRuleRange: "ARC-001..ARC-016",
  pwrRulesVersion: "pwr-rules-1.1.0",
  pwrRuleRange: "PWR-001..PWR-023",
  pinRulesVersion: "pin-rules-2.3.0",
  pinRuleRange: "PIN-001..PIN-026",
  compRuleRange: "COMP-001..COMP-007, COMP-PKG-MISMATCH, COMP-RATINGS, COMP-PROVENANCE",
  bomModelVersion: "1.2.0",
  bomRuleRange: "BOM-001..BOM-005, BOM-LIBTYPE-UNKNOWN, BOM-MODE-COMPAT",
  cadRulesVersion: "cad-rules-1.2.0",
  cadRuleRange: "CAD-001..CAD-015",
  fwRulesVersion: "fw-rules-1.2.0",
  fwRuleRange: "FW-001..FW-016",
  rskRuleRange: "RSK-001..RSK-004",
  xmodRuleRange: "XMOD-001..XMOD-016, XMOD-PIN-BOM"
};
var MCP_TOOL_CATALOG = {
  list_projects: {
    title: "List Authorized Projects",
    domain: "workspace",
    permission: "authenticated",
    description: "Lista los proyectos activos donde el agente tiene autorizaci\xF3n efectiva (solo lectura).",
    annotations: READ_ONLY_ANNOTATIONS("List Authorized Projects")
  },
  get_project: {
    title: "Get Project Details",
    domain: "workspace",
    permission: "read",
    description: "Devuelve los metadatos generales de un proyecto autorizado (solo lectura).",
    annotations: READ_ONLY_ANNOTATIONS("Get Project Details")
  },
  report_presence: {
    title: "Report Agent Presence",
    domain: "workspace",
    permission: "authenticated",
    description: "Registra actividad autenticada reciente del agente (no depende de conexi\xF3n HTTP persistente).",
    annotations: WRITE_ANNOTATIONS("Report Agent Presence", { idempotent: true })
  },
  agent_permissions: {
    title: "Get Agent Permissions",
    domain: "workspace",
    permission: "authenticated",
    description: "Consulta la identidad del agente y sus permisos efectivos por proyecto (read, propose o edit).",
    annotations: READ_ONLY_ANNOTATIONS("Get Agent Permissions")
  },
  get_server_info: {
    title: "Get Server and Engine Info",
    domain: "workspace",
    permission: "authenticated",
    description: "Devuelve versi\xF3n del servidor, versi\xF3n del protocolo MCP, versiones y rangos de reglas de todos los motores deterministas, cat\xE1logo de herramientas y versiones de Agent Kit / Skills.",
    annotations: READ_ONLY_ANNOTATIONS("Get Server and Engine Info")
  },
  list_entities: {
    title: "List Project Entities",
    domain: "entities",
    permission: "read",
    description: "Lista elementos del proyecto filtrables por tipo, kind, texto o atributos de requisito, con paginaci\xF3n (limit/offset) y resumen compacto por defecto (compact: true).",
    annotations: READ_ONLY_ANNOTATIONS("List Project Entities")
  },
  get_entity: {
    title: "Get Entity Details",
    domain: "entities",
    permission: "read",
    description: "Devuelve un elemento concreto del proyecto con su contenido completo y versi\xF3n.",
    annotations: READ_ONLY_ANNOTATIONS("Get Entity Details")
  },
  list_versions: {
    title: "List Entity Versions",
    domain: "entities",
    permission: "read",
    description: "Lista el historial paginado de versiones de un elemento del proyecto.",
    annotations: READ_ONLY_ANNOTATIONS("List Entity Versions")
  },
  create_entity: {
    title: "Create Entity",
    domain: "entities",
    permission: "edit",
    description: "Crea directamente un elemento de ingenier\xEDa validado contra su schema (requiere permiso edit; si solo tienes propose, usa create_proposal).",
    annotations: WRITE_ANNOTATIONS("Create Entity")
  },
  update_entity: {
    title: "Replace Entity",
    domain: "entities",
    permission: "edit",
    description: "Reemplaza un elemento completo con control de concurrencia optimista (expectedVersion). Prefiere patch_entity o batch_update_* para ediciones parciales.",
    annotations: WRITE_ANNOTATIONS("Replace Entity")
  },
  patch_entity: {
    title: "Patch Entity",
    domain: "entities",
    permission: "edit",
    description: "Fusiona parcialmente dataPatch sobre la entidad existente y valida el resultado completo conservando campos previos (requiere edit y expectedVersion).",
    annotations: WRITE_ANNOTATIONS("Patch Entity")
  },
  batch_update_components: {
    title: "Batch Update Components",
    domain: "entities",
    permission: "edit",
    description: "Actualiza en lote hasta 25 componentes por entityId, mpn o ref \xFAnica aplicando merge parcial seguro (requiere permiso edit).",
    annotations: WRITE_ANNOTATIONS("Batch Update Components")
  },
  batch_update_requirements: {
    title: "Batch Update Requirements",
    domain: "entities",
    permission: "edit",
    description: "Actualiza en lote hasta 25 requisitos por entityId o code (REQ-NNN) aplicando merge parcial seguro (requiere permiso edit).",
    annotations: WRITE_ANNOTATIONS("Batch Update Requirements")
  },
  list_relations: {
    title: "List Traceability Relations",
    domain: "entities",
    permission: "read",
    description: "Lista de forma paginada las relaciones de trazabilidad del proyecto o entidad con resumen de extremos y flag suspect (filtrable por relationType y onlySuspect).",
    annotations: READ_ONLY_ANNOTATIONS("List Traceability Relations")
  },
  create_relation: {
    title: "Create Traceability Relation",
    domain: "entities",
    permission: "edit",
    description: "Crea una relaci\xF3n tipada entre dos elementos del mismo proyecto (requiere edit).",
    annotations: WRITE_ANNOTATIONS("Create Traceability Relation")
  },
  delete_relation: {
    title: "Delete Traceability Relation",
    domain: "entities",
    permission: "edit",
    description: "Elimina una relaci\xF3n de trazabilidad existente del proyecto (requiere edit).",
    annotations: WRITE_ANNOTATIONS("Delete Traceability Relation", {
      destructive: true,
      idempotent: true
    })
  },
  list_comments: {
    title: "List Entity Comments",
    domain: "entities",
    permission: "read",
    description: "Lista de forma paginada los comentarios activos de revisi\xF3n sobre un elemento.",
    annotations: READ_ONLY_ANNOTATIONS("List Entity Comments")
  },
  add_comment: {
    title: "Add Technical Comment",
    domain: "entities",
    permission: "propose",
    description: "Publica un comentario t\xE9cnico auditado sobre un elemento del proyecto (requiere propose o edit).",
    annotations: WRITE_ANNOTATIONS("Add Technical Comment")
  },
  get_architecture_overview: {
    title: "Get Architecture Overview",
    domain: "architecture",
    permission: "read",
    description: `Devuelve el modelo determinista de arquitectura del proyecto (bloques, conexiones, buses, tabla ICD, cobertura y hallazgos ${AUTOEDA_ENGINE_METADATA.arcRuleRange}), con modo summary por defecto o full bajo demanda.`,
    annotations: READ_ONLY_ANNOTATIONS("Get Architecture Overview")
  },
  get_bom: {
    title: "Get Consolidated BOM",
    domain: "bom",
    permission: "read",
    description: `Calcula en vivo el BOM consolidado de componentes seleccionados, stock, MOQ, costes por modalidad (economic/standard) y hallazgos ${AUTOEDA_ENGINE_METADATA.bomRuleRange} (admite detail summary/full, onlyIssues y paginaci\xF3n).`,
    annotations: READ_ONLY_ANNOTATIONS("Get Consolidated BOM")
  },
  search_supplier_parts: {
    title: "Search Supplier Parts (LCSC/JLCPCB)",
    domain: "bom",
    permission: "authenticated",
    description: "Consulta en vivo LCSC/JLCPCB v\xEDa el conector oficial de proveedores de AutoEDA; devuelve stock real, MOQ, priceBreaks, libraryType (Basic/Extended/Preferred), encapsulado, datasheetUrl, queryId y checkedAt.",
    annotations: {
      ...READ_ONLY_ANNOTATIONS("Search Supplier Parts (LCSC/JLCPCB)"),
      openWorldHint: true
    }
  },
  get_supplier_part: {
    title: "Get Supplier Part Detail (LCSC)",
    domain: "bom",
    permission: "authenticated",
    description: "Obtiene el detalle en vivo de un c\xF3digo LCSC (Cxxxxx) combinando metadatos JLCPCB SMT (libraryType Basic/Extended/Preferred y tramos MOQ) con ficha LCSC (stock, par\xE1metros y datasheetUrl), queryId y checkedAt.",
    annotations: {
      ...READ_ONLY_ANNOTATIONS("Get Supplier Part Detail (LCSC)"),
      openWorldHint: true
    }
  },
  get_power_budget: {
    title: "Get Power Budget",
    domain: "power",
    permission: "read",
    description: `Calcula en vivo el \xE1rbol de alimentaci\xF3n, consumos por modo, autonom\xEDa, verificaciones t\xE9rmicas/el\xE9ctricas y hallazgos ${AUTOEDA_ENGINE_METADATA.pwrRuleRange} (admite detail summary/full y onlyFindings).`,
    annotations: READ_ONLY_ANNOTATIONS("Get Power Budget")
  },
  validate_project: {
    title: "Validate Project Engineering",
    domain: "validation",
    permission: "read",
    description: "Ejecuta validaci\xF3n determinista por m\xF3dulo o integral. summary pagina hallazgos y conserva contadores completos; missingDataRequests, suspectRelations y stalePins requieren includeMissingData/includeSuspectRelations/includeStalePins y tienen l\xEDmites/offsets independientes. Un m\xF3dulo seleccionado no ejecuta motores ajenos.",
    annotations: READ_ONLY_ANNOTATIONS("Validate Project Engineering")
  },
  list_missing_data: {
    title: "List Missing Technical Data",
    domain: "validation",
    permission: "read",
    description: "Lista las solicitudes estructuradas de datos t\xE9cnicos faltantes (MissingDataRequest) necesarias para completar la validaci\xF3n determinista, filtrables por m\xF3dulo, prioridad o entidad.",
    annotations: READ_ONLY_ANNOTATIONS("List Missing Technical Data")
  },
  sync_missing_data_tasks: {
    title: "Sync Missing Data Research Tasks",
    domain: "validation",
    permission: "propose",
    description: "Sincroniza tareas de datos faltantes con gobernanza y sin abrir investigaci\xF3n para piezas descartadas/obsoletas. Devuelve contadores; includeRequests habilita una p\xE1gina opcional limit/offset de solicitudes.",
    annotations: WRITE_ANNOTATIONS("Sync Missing Data Research Tasks", { idempotent: true })
  },
  submit_technical_evidence: {
    title: "Submit Technical Evidence",
    domain: "validation",
    permission: "propose",
    description: "Aporta datos t\xE9cnicos faltantes con procedencia verificable sobre component, pin_profile o power (lista blanca estricta de par\xE1metros t\xE9cnicos; aplica directo con edit o crea propuesta con propose, y revalida autom\xE1ticamente).",
    annotations: WRITE_ANNOTATIONS("Submit Technical Evidence")
  },
  get_entity_cascade_impact: {
    title: "Get Entity Cascade Impact",
    domain: "validation",
    permission: "read",
    description: "Calcula impacto dirigido por entidad y pin. compact:true agrupa motivos stale y pagina relaciones/pines; findingsLimit controla la muestra conservando contadores por m\xF3dulo. evaluatedModules distingue alcance de evaluaci\xF3n y m\xF3dulos con hallazgos.",
    annotations: READ_ONLY_ANNOTATIONS("Get Entity Cascade Impact")
  },
  render_design_package: {
    title: "Render Design Package",
    domain: "documentation",
    permission: "read",
    description: "Renderiza markdown/html/json desde estado vivo o snapshot inmutable. Las secciones seleccionan datos y motores antes de evaluar. overview vivo es metadata con validaci\xF3n no evaluada; validation solicita evaluaci\xF3n global. maxXmodFindings acota muestras y conserva totales agrupados.",
    annotations: READ_ONLY_ANNOTATIONS("Render Design Package")
  },
  get_pinout_context: {
    title: "Get Pinout Context",
    domain: "pinout",
    permission: "read",
    description: "Devuelve contexto Pinout paginado por instancia; summary omite tablas de pines y findings por defecto. includeFindings y findingsLimitPerInstance controlan evidencia, sin cambiar contadores ni cobertura. Una instancia inexistente o ajena devuelve NOT_FOUND.",
    annotations: READ_ONLY_ANNOTATIONS("Get Pinout Context")
  },
  evaluate_pin_matrix: {
    title: "Evaluate Pin Matrix",
    domain: "pinout",
    permission: "read",
    description: "Eval\xFAa PIN-001..PIN-026 e invalidaci\xF3n selectiva de una instancia. detail:summary es el predeterminado; filas, findings y tracking interno requieren sus opciones expl\xEDcitas y p\xE1ginas independientes.",
    annotations: READ_ONLY_ANNOTATIONS("Evaluate Pin Matrix")
  },
  propose_pin_assignments: {
    title: "Propose Pin Assignments",
    domain: "pinout",
    permission: "read",
    description: "Propone candidatos deterministas respetando direcci\xF3n, protocolo y recursos. Devuelve solver.statesVisited/stateLimit/termination, evidencia compartida y alternativas acotadas. Un presupuesto agotado no demuestra inviabilidad.",
    annotations: READ_ONLY_ANNOTATIONS("Propose Pin Assignments")
  },
  list_pin_matrix_revisions: {
    title: "List Pin Matrix Revisions",
    domain: "pinout",
    permission: "read",
    description: "Lista revisiones humanas inmutables con limit/offset y metadatos por defecto. includeSnapshots habilita snapshots y evidencia completa. fromRevisionId/toRevisionId solicitan el diff determinista sin duplicar revisiones.",
    annotations: READ_ONLY_ANNOTATIONS("List Pin Matrix Revisions")
  },
  export_cad_pinout: {
    title: "Export CAD Pinout",
    domain: "pinout",
    permission: "read|propose",
    description: "Exporta Pinout con outputMode summary (defecto), exchange, artifact o both. includeExtensionScript:false y recordSyncState:false por defecto. Requiere revisi\xF3n aprobada salvo allowDraft; un componente descartado/retirado/obsolete/EOL no se exporta. Registrar sincronizaci\xF3n requiere propose.",
    annotations: READ_ONLY_ANNOTATIONS("Export CAD Pinout")
  },
  get_cad_sync_status: {
    title: "Get CAD Sync Status",
    domain: "pinout",
    permission: "read",
    description: "Consulta el estado de sincronizaci\xF3n bidireccional 3-v\xEDas (KiCad / EasyEDA) de una instancia f\xEDsica.",
    annotations: READ_ONLY_ANNOTATIONS("Get CAD Sync Status")
  },
  import_cad_pinout_diff: {
    title: "Import CAD Pinout Diff",
    domain: "pinout",
    permission: "propose",
    description: "Importa un netlist KiCad/EasyEDA/AutoedaCadExchangeV1, ejecuta diff 3-v\xEDas + auditor\xEDa de pasivos CAD-PASSIVE-001..004 + revalidaci\xF3n y crea una propuesta pendiente si hay cambios.",
    annotations: WRITE_ANNOTATIONS("Import CAD Pinout Diff")
  },
  import_vendor_pin_profile: {
    title: "Import Vendor Pin Profile",
    domain: "pinout",
    permission: "read|propose",
    description: "Convierte un archivo STM32CubeMX XML o Zephyr *-pinctrl.dtsi en un perfil t\xE9cnico pin_profile (vista previa con read o propuesta humana con createProposal: true).",
    annotations: WRITE_ANNOTATIONS("Import Vendor Pin Profile")
  },
  list_pin_profile_library: {
    title: "List Pin Profile Library",
    domain: "pinout",
    permission: "authenticated",
    description: "Lista la uni\xF3n deduplicada de perfiles p\xFAblicos, referencias incorporadas y proyectos autorizados. compact:true omite tablas; limit/offset/total/hasMore permiten recorrer todo. SHA-256 real por perfil; las referencias incorporadas requieren verificaci\xF3n humana de pins/pads.",
    annotations: READ_ONLY_ANNOTATIONS("List Pin Profile Library")
  },
  preview_component_replacement_impact: {
    title: "Preview Component Replacement Impact",
    domain: "pinout",
    permission: "read",
    description: "Simula el delta de reemplazo conservando contexto f\xEDsico y errores previos. compact:true pagina instancias y omite pinImpacts/afterFindings salvo includePins/includeFindings. Conserva compatibilidad, contadores y systemImpact; autorreemplazo tiene delta cero.",
    annotations: READ_ONLY_ANNOTATIONS("Preview Component Replacement Impact")
  },
  get_cad_context: {
    title: "Get CAD Workspace Context",
    domain: "cad",
    permission: "read",
    description: `Devuelve el espacio de trabajo CAD del proyecto (integraciones KiCad/EasyEDA, hojas esquem\xE1ticas, s\xEDmbolos, redes, PCB, hallazgos ERC/DRC externos y checks deterministas ${AUTOEDA_ENGINE_METADATA.cadRuleRange}).`,
    annotations: READ_ONLY_ANNOTATIONS("Get CAD Workspace Context")
  },
  export_project_cad: {
    title: "Export Project CAD Artifact",
    domain: "cad",
    permission: "read|propose",
    description: "Exporta el modelo CAD can\xF3nico o su artefacto con outputMode summary (defecto), exchange, artifact o both. No genera artefactos ni extensionScript si no se solicitan. includeUnassignedSignals controla tambi\xE9n las redes renderizadas y su hash.",
    annotations: READ_ONLY_ANNOTATIONS("Export Project CAD Artifact")
  },
  import_project_cad_diff: {
    title: "Import Project CAD Diff",
    domain: "cad",
    permission: "propose",
    description: "Compara determin\xEDsticamente un netlist KiCad/EasyEDA/AutoEDA frente a Pinout/Components y, opcionalmente, crea una propuesta humana con los artefactos CAD nuevos o discrepantes.",
    annotations: WRITE_ANNOTATIONS("Import Project CAD Diff")
  },
  import_cad_validation_report: {
    title: "Import CAD ERC/DRC Validation Report",
    domain: "cad",
    permission: "propose",
    description: "Importa hallazgos externos de ERC o DRC desde KiCad o EasyEDA como external_validation_findings auditables sin ejecutar validaciones inventadas ni aprobar exenciones waived.",
    annotations: WRITE_ANNOTATIONS("Import CAD ERC/DRC Validation Report")
  },
  request_cad_revalidation: {
    title: "Request CAD Revalidation",
    domain: "cad",
    permission: "propose",
    description: "Marca una integraci\xF3n o artefacto CAD para revalidaci\xF3n humana/herramienta externa cuando han cambiado requisitos, Pinout o BOM.",
    annotations: WRITE_ANNOTATIONS("Request CAD Revalidation")
  },
  list_sync_diffs: {
    title: "List External Sync Diff Sets",
    domain: "cad",
    permission: "read",
    description: "Lista los lotes de diferencias CAD/Firmware detectados frente al baseline de AutoEDA y su estado de decisi\xF3n humana (solo lectura; los agentes no aprueban diffs).",
    annotations: READ_ONLY_ANNOTATIONS("List External Sync Diff Sets")
  },
  get_sync_diff_detail: {
    title: "Get Sync Diff Set Detail",
    domain: "cad",
    permission: "read",
    description: "Devuelve los elementos individuales, UIDs e impacto t\xE9cnico de un lote de diferencias de sincronizaci\xF3n.",
    annotations: READ_ONLY_ANNOTATIONS("Get Sync Diff Set Detail")
  },
  get_firmware_context: {
    title: "Get Firmware Workspace Context",
    domain: "firmware",
    permission: "read",
    description: `Devuelve el espacio de trabajo de Firmware del proyecto (integraciones ESP-IDF, componentes SW, drivers vinculados a Pinout, interfaces, tareas/ISR, FSM, pruebas fw_test_case, build runs y checks ${AUTOEDA_ENGINE_METADATA.fwRuleRange}).`,
    annotations: READ_ONLY_ANNOTATIONS("Get Firmware Workspace Context")
  },
  export_firmware_contract: {
    title: "Export Firmware Hardware Contract",
    domain: "firmware",
    permission: "read",
    description: "Exporta contrato HW-FW estructurado con scope:mcu_active, includeArtifacts:false e includeJsonText:false por defecto. Baseline global independiente del filtro/fecha. Generar artefactos con varios MCUs requiere targetInstanceId; no genera GPIO a partir del nombre de una se\xF1al.",
    annotations: READ_ONLY_ANNOTATIONS("Export Firmware Hardware Contract")
  },
  import_espidf_artifact: {
    title: "Import ESP-IDF Artifact",
    domain: "firmware",
    permission: "read|propose",
    description: "Analiza determin\xEDsticamente un archivo ESP-IDF (CMakeLists.txt, idf_component.yml o sdkconfig) en modo vista previa o generando una propuesta pendiente si createProposal: true.",
    annotations: WRITE_ANNOTATIONS("Import ESP-IDF Artifact")
  },
  record_firmware_build_run: {
    title: "Record Firmware Build/Test Run",
    domain: "firmware",
    permission: "propose",
    description: "Registra un resultado externo auditable de compilaci\xF3n/pruebas (idf.py build / pytest / ctest) como evidencia sin atribuirlo a AutoEDA ni autoaprobar fw_test_case.",
    annotations: WRITE_ANNOTATIONS("Record Firmware Build/Test Run")
  },
  request_firmware_revalidation: {
    title: "Request Firmware Revalidation",
    domain: "firmware",
    permission: "propose",
    description: "Marca una integraci\xF3n de Firmware y sus requisitos vinculados para revalidaci\xF3n cuando han cambiado asignaciones de Pinout, modos de alimentaci\xF3n o arquitectura.",
    annotations: WRITE_ANNOTATIONS("Request Firmware Revalidation")
  },
  get_fsd_context: {
    title: "Get FSD Engineering Context",
    domain: "fsd",
    permission: "read",
    description: "Recupera de forma acotada System Definition, conteos y slice paginado de requisitos, relaciones, dudas abiertas, \xFAltima baseline FSD aprobada y diff.",
    annotations: READ_ONLY_ANNOTATIONS("Get FSD Engineering Context")
  },
  check_fsd_readiness: {
    title: "Check FSD Quality & Readiness",
    domain: "fsd",
    permission: "read",
    description: `Ejecuta los controles deterministas de calidad ${AUTOEDA_ENGINE_METADATA.reqRuleRange} y calcula el readiness de ingenier\xEDa, revisiones sem\xE1nticas, validaciones y cobertura (soporta compact: true por defecto y unlinkedLimit).`,
    annotations: READ_ONLY_ANNOTATIONS("Check FSD Quality & Readiness")
  },
  render_fsd: {
    title: "Render Functional Specification Document",
    domain: "fsd",
    permission: "read",
    description: "Genera el FSD/SyRS/StRS por perfil documental en el formato solicitado (markdown por defecto, html, json, sheets o all) a partir del borrador actual o de una baseline aprobada.",
    annotations: READ_ONLY_ANNOTATIONS("Render Functional Specification Document")
  },
  list_requirement_reviews: {
    title: "List Semantic Requirement Reviews",
    domain: "fsd",
    permission: "read",
    description: "Lista las revisiones sem\xE1nticas registradas sobre los requisitos del proyecto e indica si est\xE1n vigentes respecto a la versi\xF3n actual.",
    annotations: READ_ONLY_ANNOTATIONS("List Semantic Requirement Reviews")
  },
  record_semantic_review: {
    title: "Record Agent Semantic Review",
    domain: "fsd",
    permission: "propose",
    description: "Registra una revisi\xF3n sem\xE1ntica de agente (draft_observation o needs_human_revision) evaluando caracter\xEDsticas ISO/IEC/IEEE 29148; nunca autoaprueba.",
    annotations: WRITE_ANNOTATIONS("Record Agent Semantic Review")
  },
  list_stakeholder_validations: {
    title: "List Stakeholder Validations",
    domain: "fsd",
    permission: "read",
    description: "Lista los registros de validaci\xF3n con stakeholders (necesidades, criterios de aceptaci\xF3n y estado de decisi\xF3n humana).",
    annotations: READ_ONLY_ANNOTATIONS("List Stakeholder Validations")
  },
  list_requirement_verifications: {
    title: "List Requirement Verifications",
    domain: "fsd",
    permission: "read",
    description: "Lista las evidencias y registros formales de verificaci\xF3n t\xE9cnica de requisitos (procedimiento, l\xEDmites, valor medido y resultado).",
    annotations: READ_ONLY_ANNOTATIONS("List Requirement Verifications")
  },
  get_requirements_traceability: {
    title: "Get Requirements Traceability & Coverage",
    domain: "fsd",
    permission: "read",
    description: "Devuelve cobertura y enlaces externos con p\xE1ginas independientes limit/offset y totales exactos. Los contadores globales permanecen en coverage, sin duplicaci\xF3n en la ra\xEDz; compact controla auxiliares de cobertura.",
    annotations: READ_ONLY_ANNOTATIONS("Get Requirements Traceability & Coverage")
  },
  get_cad_firmware_requirements_context: {
    title: "Get CAD & Firmware Requirements Context",
    domain: "fsd",
    permission: "read",
    description: "Devuelve requisitos activos de CAD/firmware paginados. compact:true normaliza enlaces anidados sin repetir campos del requisito padre; conserva referencias, versiones, estado y metadata opaca.",
    annotations: READ_ONLY_ANNOTATIONS("Get CAD & Firmware Requirements Context")
  },
  link_external_requirement_artifact: {
    title: "Link External CAD/Firmware Artifact",
    domain: "fsd",
    permission: "edit",
    description: "Registra o actualiza un v\xEDnculo entre un requisito y un artefacto externo CAD o Firmware (esquem\xE1tico, PCB, archivo/s\xEDmbolo/prueba FW).",
    annotations: WRITE_ANNOTATIONS("Link External CAD/Firmware Artifact")
  },
  delete_external_requirement_artifact: {
    title: "Delete External Requirement Artifact",
    domain: "fsd",
    permission: "edit",
    description: "Elimina un v\xEDnculo externo del proyecto autorizado y registra auditor\xEDa.",
    annotations: WRITE_ANNOTATIONS("Delete External Requirement Artifact", {
      destructive: true,
      idempotent: true
    })
  },
  notify_external_artifact_change: {
    title: "Notify External CAD/Firmware Change",
    domain: "fsd",
    permission: "propose",
    description: "Notifica un cambio en un artefacto externo CAD/Firmware y marca los requisitos afectados como pendientes de revalidaci\xF3n sin sobrescribir requisitos.",
    annotations: WRITE_ANNOTATIONS("Notify External CAD/Firmware Change")
  },
  create_proposal: {
    title: "Create Change Proposal",
    domain: "proposals",
    permission: "propose",
    description: "Env\xEDa una propuesta de cambios (create con tempId/$tempId, update con dataPatch/data, delete, create_relation, delete_relation) para revisi\xF3n y aprobaci\xF3n humana.",
    annotations: WRITE_ANNOTATIONS("Create Change Proposal")
  },
  list_proposals: {
    title: "List Change Proposals",
    domain: "proposals",
    permission: "read",
    description: "Lista de forma paginada las propuestas del proyecto (filtrables por estado pending, approved o rejected).",
    annotations: READ_ONLY_ANNOTATIONS("List Change Proposals")
  },
  get_proposal: {
    title: "Get Proposal Details",
    domain: "proposals",
    permission: "read",
    description: "Devuelve el detalle completo de una propuesta con todos sus cambios.",
    annotations: READ_ONLY_ANNOTATIONS("Get Proposal Details")
  },
  list_tasks: {
    title: "List Project Tasks",
    domain: "tasks",
    permission: "read",
    description: "Lista de forma paginada las tareas del proyecto (filtrables por status y onlyMine).",
    annotations: READ_ONLY_ANNOTATIONS("List Project Tasks")
  },
  get_task: {
    title: "Get Task Details",
    domain: "tasks",
    permission: "read",
    description: "Devuelve el detalle de una tarea del proyecto y su historial de estados.",
    annotations: READ_ONLY_ANNOTATIONS("Get Task Details")
  },
  suggest_task: {
    title: "Suggest Task for Human Review",
    domain: "tasks",
    permission: "propose",
    description: "Sugiere una nueva tarea pendiente de aprobaci\xF3n y asignaci\xF3n humana (el agente nunca se autoasigna tareas).",
    annotations: WRITE_ANNOTATIONS("Suggest Task for Human Review")
  },
  update_task_status: {
    title: "Update Assigned Task Status",
    domain: "tasks",
    permission: "propose",
    description: "Actualiza el estado de una tarea previamente asignada al agente por un humano.",
    annotations: WRITE_ANNOTATIONS("Update Assigned Task Status", { idempotent: true })
  }
};
var MCP_TOOL_NAMES = Object.keys(MCP_TOOL_CATALOG);
var MCP_TOOL_LIST = MCP_TOOL_NAMES.map((name) => ({
  name,
  ...MCP_TOOL_CATALOG[name]
}));

// ../../packages/shared/dist/index.js
var APP_VERSION = "2.0.0";
var API_PREFIX = "/api/v1";

// dist/adapters/espidf.js
import fs3 from "node:fs/promises";
import path3 from "node:path";

// ../../packages/engineering/dist/firmware/espidf.js
function parseEspIdfProjectDescription(rawJson) {
  const parsed = JSON.parse(rawJson);
  const buildComponents = Array.isArray(parsed.build_components) ? parsed.build_components.filter((c) => typeof c === "string") : [];
  return {
    projectName: typeof parsed.project_name === "string" ? parsed.project_name : null,
    targetMcu: typeof parsed.target === "string" ? parsed.target : null,
    idfVersion: typeof parsed.idf_ver === "string" ? parsed.idf_ver : null,
    appBin: typeof parsed.app_bin === "string" ? parsed.app_bin : null,
    buildComponents,
    projectDir: typeof parsed.project_path === "string" ? parsed.project_path : null,
    buildDir: typeof parsed.build_dir === "string" ? parsed.build_dir : null
  };
}
function parseEspIdfCompileCommands(rawJson, projectDir) {
  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error("compile_commands.json debe ser un arreglo JSON");
  }
  const files = /* @__PURE__ */ new Set();
  const normProj = projectDir ? projectDir.replace(/\\/g, "/").replace(/\/+$/, "") : null;
  for (const item of parsed) {
    if (!item || typeof item !== "object" || typeof item.file !== "string") {
      continue;
    }
    const rawFile = (item.file || "").replace(/\\/g, "/");
    const isIdfCore = rawFile.includes("/esp-idf/components/") || rawFile.includes("/managed_components/") || rawFile.includes("/build/");
    if (isIdfCore)
      continue;
    if (normProj && !rawFile.startsWith(normProj) && !rawFile.startsWith("main/")) {
      continue;
    }
    files.add(rawFile);
  }
  return { totalUnits: parsed.length, projectSourceFiles: [...files] };
}

// dist/link-store.js
import crypto2 from "node:crypto";
import fs2 from "node:fs/promises";
import os from "node:os";
import path2 from "node:path";

// dist/security.js
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
var LocalDirtyConflictError = class extends Error {
  status = 409;
  code = "LOCAL_DIRTY";
  dirtyFiles;
  constructor(dirtyFiles) {
    super(`Archivos locales modificados manualmente (${dirtyFiles.join(", ")}). Usa --force/overwrite para sobrescribir.`);
    this.dirtyFiles = dirtyFiles;
  }
};
var PathTraversalError = class extends Error {
  status = 400;
  code = "INVALID_PATH";
};
function sha256Hex2(content) {
  return crypto.createHash("sha256").update(content).digest("hex");
}
function safeResolveUnder(rootDir, unsafeRelPath) {
  if (!unsafeRelPath || unsafeRelPath.includes("\0") || path.isAbsolute(unsafeRelPath)) {
    throw new PathTraversalError(`Ruta inv\xE1lida o absoluta no permitida: ${unsafeRelPath}`);
  }
  const normalizedRoot = path.resolve(rootDir);
  const candidate = path.resolve(normalizedRoot, unsafeRelPath);
  const rel = path.relative(normalizedRoot, candidate);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new PathTraversalError(`Intento de path traversal rechazado: ${unsafeRelPath}`);
  }
  return candidate;
}
async function detectDirtyTrackedFiles(rootDir, targetRelPaths, trackedHashes) {
  const dirty = [];
  for (const rel of targetRelPaths) {
    const abs = safeResolveUnder(rootDir, rel);
    const expectedHash = trackedHashes[rel];
    try {
      const buf = await fs.readFile(abs);
      const currentHash = sha256Hex2(buf);
      if (!expectedHash || currentHash !== expectedHash) {
        dirty.push(rel);
      }
    } catch (err) {
      if (err.code === "ENOENT") {
        continue;
      }
      throw err;
    }
  }
  return dirty;
}
async function assertCleanOrForce(rootDir, targetRelPaths, trackedHashes, force) {
  if (force)
    return;
  const dirty = await detectDirtyTrackedFiles(rootDir, targetRelPaths, trackedHashes);
  if (dirty.length > 0) {
    throw new LocalDirtyConflictError(dirty);
  }
}
var DEFAULT_ALLOWED_ORIGINS = /* @__PURE__ */ new Set([
  "https://autoeda-web.pages.dev",
  "https://autoeda-api.bachencode2.workers.dev"
]);
function isAllowedBridgeOrigin(originHeader) {
  if (!originHeader)
    return true;
  try {
    const parsed = new URL(originHeader);
    if ((parsed.protocol === "http:" || parsed.protocol === "https:") && (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")) {
      return true;
    }
    return DEFAULT_ALLOWED_ORIGINS.has(parsed.origin);
  } catch {
    return false;
  }
}

// dist/link-store.js
var LINK_REL_PATH = ".autoeda/link.json";
function computeDeviceFingerprintHash(extraSeed = "") {
  const userInfo = (() => {
    try {
      return os.userInfo().username;
    } catch {
      return "";
    }
  })();
  const material = [os.hostname(), os.platform(), os.arch(), userInfo, extraSeed].filter(Boolean).join("|");
  return crypto2.createHash("sha256").update(material).digest("hex");
}
async function readProjectLink(rootDir) {
  const linkPath = safeResolveUnder(rootDir, LINK_REL_PATH);
  try {
    const raw = await fs2.readFile(linkPath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      ...parsed,
      trackedFiles: parsed.trackedFiles ?? {}
    };
  } catch (err) {
    if (err.code === "ENOENT") {
      return null;
    }
    throw err;
  }
}
async function writeProjectLink(rootDir, link) {
  const linkPath = safeResolveUnder(rootDir, LINK_REL_PATH);
  await fs2.mkdir(path2.dirname(linkPath), { recursive: true });
  await fs2.writeFile(linkPath, `${JSON.stringify(link, null, 2)}
`, "utf8");
}
async function removeProjectLink(rootDir) {
  const linkPath = safeResolveUnder(rootDir, LINK_REL_PATH);
  try {
    await fs2.unlink(linkPath);
    return true;
  } catch (err) {
    if (err.code === "ENOENT") {
      return false;
    }
    throw err;
  }
}
async function readAuthState(authFilePath) {
  try {
    const raw = await fs2.readFile(authFilePath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") {
      return null;
    }
    throw err;
  }
}
async function writeAuthState(authFilePath, auth) {
  await fs2.mkdir(path2.dirname(authFilePath), { recursive: true });
  await fs2.writeFile(authFilePath, `${JSON.stringify(auth, null, 2)}
`, {
    encoding: "utf8",
    mode: 384
  });
}

// dist/adapters/espidf.js
async function readOptionalUtf8(absPath) {
  try {
    return await fs3.readFile(absPath, "utf8");
  } catch (err) {
    if (err.code === "ENOENT")
      return void 0;
    throw err;
  }
}
async function writeEspIdfHardwareContract(params) {
  const existingLink = await readProjectLink(params.projectDir);
  const trackedHashes = existingLink?.trackedFiles ?? {};
  const { artifacts, ...contractPayload } = params.contract;
  const contractJson = artifacts.jsonText ?? JSON.stringify(contractPayload, null, 2);
  const outputs = [
    { path: "autoeda-hw-contract.v1.json", content: contractJson },
    {
      path: params.contract.artifacts.headerFilename,
      content: params.contract.artifacts.boardPinsHeaderC
    },
    { path: ".autoeda/Kconfig.projbuild", content: params.contract.artifacts.kconfigProjbuild },
    { path: ".autoeda/sdkconfig.defaults", content: params.contract.artifacts.sdkconfigDefaults }
  ];
  await assertCleanOrForce(params.projectDir, outputs.map((o) => o.path), trackedHashes, Boolean(params.force));
  const nextTracked = { ...trackedHashes };
  const writtenPaths = [];
  for (const out of outputs) {
    const abs = safeResolveUnder(params.projectDir, out.path);
    await fs3.mkdir(path3.dirname(abs), { recursive: true });
    await fs3.writeFile(abs, out.content, "utf8");
    nextTracked[out.path] = sha256Hex2(out.content);
    writtenPaths.push(out.path);
  }
  await writeProjectLink(params.projectDir, {
    schemaVersion: 1,
    projectId: params.projectId,
    projectName: existingLink?.projectName,
    apiBaseUrl: params.apiBaseUrl,
    integrationId: params.integrationId ?? existingLink?.integrationId,
    domain: "firmware",
    tool: "esp_idf",
    lastSyncedHash: params.contract.baselineHash,
    lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
    trackedFiles: nextTracked
  });
  return { writtenPaths, baselineHash: params.contract.baselineHash };
}
async function collectEspIdfWorkspaceSnapshot(params) {
  const projDescJson = await readOptionalUtf8(safeResolveUnder(params.projectDir, "build/project_description.json"));
  const compileCommandsJson = await readOptionalUtf8(safeResolveUnder(params.projectDir, "build/compile_commands.json"));
  const manifestJson = await readOptionalUtf8(safeResolveUnder(params.projectDir, "autoeda_hw_manifest.json"));
  const sdkconfig = await readOptionalUtf8(safeResolveUnder(params.projectDir, "sdkconfig"));
  const idfComponentYml = await readOptionalUtf8(safeResolveUnder(params.projectDir, "main/idf_component.yml")) ?? await readOptionalUtf8(safeResolveUnder(params.projectDir, "idf_component.yml"));
  const dependenciesLockYaml = await readOptionalUtf8(safeResolveUnder(params.projectDir, "dependencies.lock"));
  const contractJson = await readOptionalUtf8(safeResolveUnder(params.projectDir, "autoeda-hw-contract.v1.json"));
  let reportedBaselineHash;
  if (contractJson) {
    try {
      const parsedContract = JSON.parse(contractJson);
      if (typeof parsedContract.baselineHash === "string") {
        reportedBaselineHash = parsedContract.baselineHash;
      }
    } catch {
    }
  }
  const candidateFiles = /* @__PURE__ */ new Set();
  const projDesc = projDescJson ? parseEspIdfProjectDescription(projDescJson) : null;
  if (compileCommandsJson) {
    const parsedCmds = parseEspIdfCompileCommands(compileCommandsJson, projDesc?.projectDir);
    for (const file of parsedCmds.projectSourceFiles) {
      candidateFiles.add(file);
    }
  }
  if (candidateFiles.size === 0) {
    try {
      const mainAbs = safeResolveUnder(params.projectDir, "main");
      const entries = await fs3.readdir(mainAbs);
      for (const name of entries) {
        if (/\.(c|cpp|h|hpp)$/i.test(name)) {
          candidateFiles.add(`main/${name}`);
        }
      }
    } catch {
    }
  }
  const sources = [];
  const normRoot = path3.resolve(params.projectDir);
  for (const fileRef of [...candidateFiles].slice(0, 60)) {
    const resolvedAbs = path3.isAbsolute(fileRef) ? path3.resolve(fileRef) : safeResolveUnder(params.projectDir, fileRef);
    const rel = path3.relative(normRoot, resolvedAbs).replace(/\\/g, "/");
    if (rel.startsWith("..") || path3.isAbsolute(rel))
      continue;
    const content = await readOptionalUtf8(resolvedAbs);
    if (content !== void 0) {
      sources.push({ file: rel, content: content.slice(0, 39e4) });
    }
  }
  return {
    ...params.integrationId ? { integrationId: params.integrationId } : {},
    ...projDescJson ? { projectDescriptionJson: projDescJson } : {},
    ...compileCommandsJson ? { compileCommandsJson } : {},
    ...manifestJson ? { manifestJson } : {},
    ...sdkconfig ? { sdkconfig } : {},
    ...idfComponentYml ? { idfComponentYml } : {},
    ...dependenciesLockYaml ? { dependenciesLockYaml } : {},
    ...sources.length > 0 ? { sources } : {},
    ...reportedBaselineHash ? { reportedBaselineHash } : {},
    createDiffSet: true
  };
}

// dist/adapters/kicad.js
import { execFile } from "node:child_process";
import fs4 from "node:fs/promises";
import path4 from "node:path";
import { promisify } from "node:util";
var execFileAsync = promisify(execFile);
var defaultExec = async (cmd, args, cwd) => {
  const res = await execFileAsync(cmd, args, { cwd, windowsHide: true, timeout: 3e4 });
  return { stdout: res.stdout, stderr: res.stderr };
};
async function probeKicadCli(execFn = defaultExec, cwd = process.cwd()) {
  try {
    const { stdout } = await execFn("kicad-cli", ["version"], cwd);
    const version = stdout.trim() || null;
    return { available: Boolean(version), version };
  } catch (err) {
    return {
      available: false,
      version: null,
      reason: err instanceof Error ? err.message : "kicad-cli no disponible en PATH"
    };
  }
}
async function materializeKicadBundle(params) {
  const existingLink = await readProjectLink(params.targetDir);
  const trackedHashes = existingLink?.trackedFiles ?? {};
  const targetPaths = params.bundle.files.map((f) => f.path);
  await assertCleanOrForce(params.targetDir, targetPaths, trackedHashes, Boolean(params.force));
  const nextTracked = { ...trackedHashes };
  const writtenPaths = [];
  for (const file of params.bundle.files) {
    const abs = safeResolveUnder(params.targetDir, file.path);
    await fs4.mkdir(path4.dirname(abs), { recursive: true });
    await fs4.writeFile(abs, file.content, "utf8");
    nextTracked[file.path] = sha256Hex2(file.content);
    writtenPaths.push(file.path);
  }
  await writeProjectLink(params.targetDir, {
    schemaVersion: 1,
    projectId: params.projectId,
    projectName: existingLink?.projectName,
    apiBaseUrl: params.apiBaseUrl,
    integrationId: params.integrationId ?? existingLink?.integrationId,
    domain: "cad",
    tool: "kicad",
    lastSyncedHash: params.bundle.canonicalHash,
    lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString(),
    trackedFiles: nextTracked
  });
  return { writtenPaths, canonicalHash: params.bundle.canonicalHash };
}
async function extractKicadSnapshot(params) {
  const execFn = params.execFn ?? defaultExec;
  const schAbs = safeResolveUnder(params.projectDir, params.schematicRelPath);
  const outNetRel = ".autoeda/tmp-export.net";
  const outErcRel = ".autoeda/tmp-erc.json";
  const outNetAbs = safeResolveUnder(params.projectDir, outNetRel);
  const outErcAbs = safeResolveUnder(params.projectDir, outErcRel);
  await fs4.mkdir(path4.dirname(outNetAbs), { recursive: true });
  await execFn("kicad-cli", ["sch", "export", "netlist", "--format", "kicadsexpr", "--output", outNetAbs, schAbs], params.projectDir);
  const netlistSexpr = await fs4.readFile(outNetAbs, "utf8");
  let ercReportJson;
  try {
    await execFn("kicad-cli", ["sch", "erc", "--format", "json", "--output", outErcAbs, schAbs], params.projectDir);
    ercReportJson = await fs4.readFile(outErcAbs, "utf8");
  } catch {
    try {
      ercReportJson = await fs4.readFile(outErcAbs, "utf8");
    } catch {
      ercReportJson = void 0;
    }
  }
  let drcReportJson;
  if (params.pcbRelPath) {
    const pcbAbs = safeResolveUnder(params.projectDir, params.pcbRelPath);
    const outDrcAbs = safeResolveUnder(params.projectDir, ".autoeda/tmp-drc.json");
    try {
      await execFn("kicad-cli", ["pcb", "drc", "--format", "json", "--output", outDrcAbs, pcbAbs], params.projectDir);
      drcReportJson = await fs4.readFile(outDrcAbs, "utf8");
    } catch {
      try {
        drcReportJson = await fs4.readFile(outDrcAbs, "utf8");
      } catch {
        drcReportJson = void 0;
      }
    }
  }
  return { netlistSexpr, ercReportJson, drcReportJson };
}

// dist/client.js
import crypto3 from "node:crypto";
var AutoedaClientError = class extends Error {
  status;
  body;
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
};
var AutoedaApiClient = class {
  baseUrl;
  accessToken;
  constructor(baseUrl, accessToken) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.accessToken = accessToken;
  }
  async request(method, path6, body) {
    const correlationId = crypto3.randomUUID();
    const res = await fetch(`${this.baseUrl}${path6}`, {
      method,
      headers: {
        ...this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {},
        "User-Agent": `autoeda-bridge/${APP_VERSION}`,
        "X-AutoEDA-Bridge-Version": APP_VERSION,
        "X-AutoEDA-Correlation-Id": correlationId,
        ...body !== void 0 ? { "Content-Type": "application/json" } : {}
      },
      body: body !== void 0 ? JSON.stringify(body) : void 0
    });
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : {};
    if (!res.ok) {
      const msg = typeof parsed === "object" && parsed && "error" in parsed ? String(parsed.error?.message ?? res.statusText) : res.statusText;
      throw new AutoedaClientError(msg, res.status, parsed);
    }
    return parsed;
  }
  async getHealth() {
    return this.request("GET", `${API_PREFIX}/health`);
  }
  async getStationProfile() {
    return this.request("GET", `${API_PREFIX}/bridge/me`);
  }
  async sendHeartbeat(payload = {}) {
    return this.request("POST", `${API_PREFIX}/bridge/heartbeat`, {
      bridgeVersion: payload.bridgeVersion ?? APP_VERSION,
      ...payload.platform ? { platform: payload.platform } : {}
    });
  }
  async rotateCredential() {
    return this.request("POST", `${API_PREFIX}/bridge/rotate`, {});
  }
  async linkWorkspace(payload) {
    return this.request("POST", `${API_PREFIX}/bridge/workspaces/link`, payload);
  }
  async unlinkWorkspace(payload) {
    return this.request("POST", `${API_PREFIX}/bridge/workspaces/unlink`, payload);
  }
  async exportKicadBundle(projectId, params = {}) {
    return this.request("POST", `${API_PREFIX}/projects/${projectId}/cad/export-bundle`, {
      cadTool: "kicad",
      allowDraft: !params.baselineOnly,
      baselineOnly: Boolean(params.baselineOnly),
      ...params.integrationId ? { integrationId: params.integrationId } : {},
      ...params.projectSlug ? { projectSlug: params.projectSlug } : {}
    });
  }
  async importCadSnapshot(projectId, payload) {
    return this.request("POST", `${API_PREFIX}/projects/${projectId}/cad/import`, payload);
  }
  async importCadValidationFindings(projectId, payload) {
    return this.request("POST", `${API_PREFIX}/projects/${projectId}/cad/validations/import`, payload);
  }
  async getFirmwareHardwareContract(projectId) {
    return this.request("GET", `${API_PREFIX}/projects/${projectId}/firmware/hardware-contract`);
  }
  async importFirmwareSnapshot(projectId, payload) {
    return this.request("POST", `${API_PREFIX}/projects/${projectId}/firmware/snapshots`, payload);
  }
  async recordFirmwareBuildRun(projectId, payload) {
    return this.request("POST", `${API_PREFIX}/projects/${projectId}/firmware/builds`, payload);
  }
};

// dist/server.js
import http, {} from "node:http";
import crypto5 from "node:crypto";

// dist/adapters/easyeda.js
import crypto4 from "node:crypto";
function computeWebSocketAcceptKey(clientKey) {
  return crypto4.createHash("sha1").update(`${clientKey.trim()}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
}
function encodeWebSocketTextFrame(text) {
  const payload = Buffer.from(text, "utf8");
  const len = payload.length;
  if (len < 126) {
    return Buffer.concat([Buffer.from([129, len]), payload]);
  }
  if (len < 65536) {
    const header2 = Buffer.alloc(4);
    header2[0] = 129;
    header2[1] = 126;
    header2.writeUInt16BE(len, 2);
    return Buffer.concat([header2, payload]);
  }
  const header = Buffer.alloc(10);
  header[0] = 129;
  header[1] = 127;
  header.writeBigUInt64BE(BigInt(len), 2);
  return Buffer.concat([header, payload]);
}
function decodeWebSocketTextFrame(buf) {
  if (buf.length < 2)
    return null;
  const opcode = buf[0] & 15;
  const masked = (buf[1] & 128) !== 0;
  let payloadLen = buf[1] & 127;
  let offset = 2;
  if (payloadLen === 126) {
    if (buf.length < 4)
      return null;
    payloadLen = buf.readUInt16BE(2);
    offset = 4;
  } else if (payloadLen === 127) {
    if (buf.length < 10)
      return null;
    payloadLen = Number(buf.readBigUInt64BE(2));
    offset = 10;
  }
  if (masked && buf.length < offset + 4 + payloadLen)
    return null;
  if (!masked && buf.length < offset + payloadLen)
    return null;
  const maskKey = masked ? buf.subarray(offset, offset + 4) : null;
  if (masked)
    offset += 4;
  const data = Buffer.from(buf.subarray(offset, offset + payloadLen));
  if (maskKey) {
    for (let i = 0; i < data.length; i += 1) {
      data[i] = data[i] ^ maskKey[i % 4];
    }
  }
  return { opcode, text: data.toString("utf8") };
}
function parseEasyedaWsSnapshotPayload(raw) {
  const parsed = JSON.parse(raw);
  if (parsed.type !== "easyeda_snapshot" || typeof parsed.projectId !== "string" || typeof parsed.netlistText !== "string") {
    throw new Error("Mensaje WebSocket EasyEDA inv\xE1lido: se requiere type=easyeda_snapshot, projectId y netlistText");
  }
  return {
    type: "easyeda_snapshot",
    projectId: parsed.projectId,
    integrationId: typeof parsed.integrationId === "string" ? parsed.integrationId : void 0,
    netlistText: parsed.netlistText,
    schDrcPassed: typeof parsed.schDrcPassed === "boolean" ? parsed.schDrcPassed : null,
    pcbDrcPassed: typeof parsed.pcbDrcPassed === "boolean" ? parsed.pcbDrcPassed : null,
    externalProjectUuid: typeof parsed.externalProjectUuid === "string" ? parsed.externalProjectUuid : null
  };
}

// dist/server.js
async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text)
    return {};
  return JSON.parse(text);
}
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}
async function startBridgeDaemon(options) {
  const bridgeToken = options.bridgeToken || crypto5.randomBytes(24).toString("hex");
  const makeClient = options.clientFactory ?? ((base, token) => new AutoedaApiClient(base, token));
  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (!isAllowedBridgeOrigin(origin)) {
      sendJson(res, 403, { error: "ORIGIN_NOT_ALLOWED" });
      return;
    }
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-AutoEDA-Bridge-Token");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    if (req.method === "GET" && reqUrl.pathname === "/health") {
      sendJson(res, 200, {
        status: "ok",
        service: "autoeda-bridge",
        version: APP_VERSION
      });
      return;
    }
    const tokenHeader = req.headers["x-autoeda-bridge-token"];
    if (tokenHeader !== bridgeToken) {
      sendJson(res, 401, { error: "BRIDGE_UNAUTHORIZED" });
      return;
    }
    try {
      if (req.method === "GET" && reqUrl.pathname === "/status") {
        const [link, kicadProbe] = await Promise.all([
          readProjectLink(options.workspaceDir),
          probeKicadCli()
        ]);
        sendJson(res, 200, {
          version: APP_VERSION,
          workspaceDir: options.workspaceDir,
          link,
          kicadCli: kicadProbe
        });
        return;
      }
      if (req.method === "POST" && reqUrl.pathname === "/cad/export") {
        if (!options.accessToken) {
          sendJson(res, 401, { error: "AUTOEDA_TOKEN_REQUIRED" });
          return;
        }
        const body = await readJsonBody(req);
        const link = await readProjectLink(options.workspaceDir);
        const projectId = typeof body.projectId === "string" ? body.projectId : link?.projectId;
        if (!projectId) {
          sendJson(res, 400, { error: "PROJECT_ID_REQUIRED" });
          return;
        }
        const client = makeClient(options.apiBaseUrl, options.accessToken);
        const exported = await client.exportKicadBundle(projectId, {
          integrationId: typeof body.integrationId === "string" ? body.integrationId : link?.integrationId,
          baselineOnly: body.baselineOnly === true
        });
        const materialized = await materializeKicadBundle({
          targetDir: options.workspaceDir,
          bundle: exported.bundle,
          projectId,
          apiBaseUrl: options.apiBaseUrl,
          integrationId: typeof body.integrationId === "string" ? body.integrationId : link?.integrationId,
          force: body.force === true
        });
        sendJson(res, 200, materialized);
        return;
      }
      if (req.method === "POST" && reqUrl.pathname === "/cad/sync") {
        if (!options.accessToken) {
          sendJson(res, 401, { error: "AUTOEDA_TOKEN_REQUIRED" });
          return;
        }
        const body = await readJsonBody(req);
        const link = await readProjectLink(options.workspaceDir);
        const projectId = typeof body.projectId === "string" ? body.projectId : link?.projectId;
        const schematicRelPath = typeof body.schematicPath === "string" ? body.schematicPath : void 0;
        if (!projectId || !schematicRelPath) {
          sendJson(res, 400, { error: "PROJECT_AND_SCHEMATIC_REQUIRED" });
          return;
        }
        const snapshot = await extractKicadSnapshot({
          projectDir: options.workspaceDir,
          schematicRelPath,
          pcbRelPath: typeof body.pcbPath === "string" ? body.pcbPath : void 0
        });
        const client = makeClient(options.apiBaseUrl, options.accessToken);
        const imported = await client.importCadSnapshot(projectId, {
          integrationId: typeof body.integrationId === "string" ? body.integrationId : link?.integrationId,
          cadTool: "kicad",
          format: "kicad_sexpr",
          content: snapshot.netlistSexpr,
          ercReportJson: snapshot.ercReportJson,
          createDiffSet: true
        });
        sendJson(res, 200, imported);
        return;
      }
      if (req.method === "POST" && reqUrl.pathname === "/firmware/export") {
        if (!options.accessToken) {
          sendJson(res, 401, { error: "AUTOEDA_TOKEN_REQUIRED" });
          return;
        }
        const body = await readJsonBody(req);
        const link = await readProjectLink(options.workspaceDir);
        const projectId = typeof body.projectId === "string" ? body.projectId : link?.projectId;
        if (!projectId) {
          sendJson(res, 400, { error: "PROJECT_ID_REQUIRED" });
          return;
        }
        const client = makeClient(options.apiBaseUrl, options.accessToken);
        const { hardwareContract } = await client.getFirmwareHardwareContract(projectId);
        const written = await writeEspIdfHardwareContract({
          projectDir: options.workspaceDir,
          contract: hardwareContract,
          projectId,
          apiBaseUrl: options.apiBaseUrl,
          integrationId: typeof body.integrationId === "string" ? body.integrationId : link?.integrationId,
          force: body.force === true
        });
        sendJson(res, 200, written);
        return;
      }
      if (req.method === "POST" && reqUrl.pathname === "/firmware/sync") {
        if (!options.accessToken) {
          sendJson(res, 401, { error: "AUTOEDA_TOKEN_REQUIRED" });
          return;
        }
        const body = await readJsonBody(req);
        const link = await readProjectLink(options.workspaceDir);
        const projectId = typeof body.projectId === "string" ? body.projectId : link?.projectId;
        if (!projectId) {
          sendJson(res, 400, { error: "PROJECT_ID_REQUIRED" });
          return;
        }
        const snap = await collectEspIdfWorkspaceSnapshot({
          projectDir: options.workspaceDir,
          integrationId: typeof body.integrationId === "string" ? body.integrationId : link?.integrationId
        });
        const client = makeClient(options.apiBaseUrl, options.accessToken);
        const imported = await client.importFirmwareSnapshot(projectId, snap);
        sendJson(res, 200, imported);
        return;
      }
      sendJson(res, 404, { error: "NOT_FOUND" });
    } catch (err) {
      if (err instanceof LocalDirtyConflictError) {
        sendJson(res, 409, { error: err.code, dirtyFiles: err.dirtyFiles, message: err.message });
        return;
      }
      if (err instanceof PathTraversalError) {
        sendJson(res, 400, { error: err.code, message: err.message });
        return;
      }
      sendJson(res, 500, {
        error: "BRIDGE_INTERNAL_ERROR",
        message: err instanceof Error ? err.message : "Error interno del Bridge"
      });
    }
  });
  server.on("upgrade", (req, socket) => {
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    const wsKey = req.headers["sec-websocket-key"];
    const tokenParam = reqUrl.searchParams.get("token");
    if (reqUrl.pathname !== "/ws/easyeda" || typeof wsKey !== "string" || tokenParam !== bridgeToken) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    const accept = computeWebSocketAcceptKey(wsKey);
    socket.write([
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${accept}`,
      "\r\n"
    ].join("\r\n"));
    socket.on("data", async (chunk) => {
      const decoded = decodeWebSocketTextFrame(chunk);
      if (!decoded || decoded.opcode === 8) {
        socket.end();
        return;
      }
      if (decoded.opcode !== 1)
        return;
      try {
        const msg = parseEasyedaWsSnapshotPayload(decoded.text);
        options.onEasyedaSnapshot?.(msg);
        if (options.accessToken) {
          const client = makeClient(options.apiBaseUrl, options.accessToken);
          const result = await client.importCadSnapshot(msg.projectId, {
            integrationId: msg.integrationId,
            cadTool: "easyeda",
            format: "easyeda_json",
            content: msg.netlistText,
            createDiffSet: true
          });
          const validationResults = [];
          let validationError = null;
          if (msg.schDrcPassed !== null || msg.pcbDrcPassed !== null) {
            try {
              if (msg.schDrcPassed !== null) {
                const schVal = await client.importCadValidationFindings(msg.projectId, {
                  integrationId: msg.integrationId,
                  tool: "easyeda",
                  validationKind: "erc",
                  format: "normalized_json",
                  content: JSON.stringify({
                    findings: [
                      {
                        ruleCode: "EASYEDA-SCH-ERC",
                        severity: msg.schDrcPassed ? "info" : "error",
                        message: msg.schDrcPassed ? "ERC esquem\xE1tico EasyEDA Pro reportado sin errores v\xEDa Bridge." : "ERC esquem\xE1tico EasyEDA Pro report\xF3 fallos v\xEDa Bridge.",
                        evidence: msg.externalProjectUuid ?? void 0
                      }
                    ]
                  })
                });
                validationResults.push({ validationKind: "erc", findingIds: schVal.findingIds });
              }
              if (msg.pcbDrcPassed !== null) {
                const pcbVal = await client.importCadValidationFindings(msg.projectId, {
                  integrationId: msg.integrationId,
                  tool: "easyeda",
                  validationKind: "drc",
                  format: "normalized_json",
                  content: JSON.stringify({
                    findings: [
                      {
                        ruleCode: "EASYEDA-PCB-DRC",
                        severity: msg.pcbDrcPassed ? "info" : "error",
                        message: msg.pcbDrcPassed ? "DRC de PCB EasyEDA Pro reportado sin errores v\xEDa Bridge." : "DRC de PCB EasyEDA Pro report\xF3 fallos v\xEDa Bridge.",
                        evidence: msg.externalProjectUuid ?? void 0
                      }
                    ]
                  })
                });
                validationResults.push({ validationKind: "drc", findingIds: pcbVal.findingIds });
              }
            } catch (valErr) {
              validationError = valErr instanceof Error ? valErr.message : "No se pudo enviar validaci\xF3n DRC/ERC EasyEDA";
            }
          }
          socket.write(encodeWebSocketTextFrame(JSON.stringify({
            ok: true,
            type: "sync_ack",
            result,
            ...validationResults.length > 0 ? { validationResults } : {},
            ...validationError ? { validationError } : {}
          })));
        } else {
          socket.write(encodeWebSocketTextFrame(JSON.stringify({ ok: true, type: "queued_offline", projectId: msg.projectId })));
        }
      } catch (err) {
        socket.write(encodeWebSocketTextFrame(JSON.stringify({
          ok: false,
          error: err instanceof Error ? err.message : "Invalid payload"
        })));
      }
    });
  });
  await new Promise((resolve) => {
    server.listen(options.port ?? 0, "127.0.0.1", () => resolve());
  });
  let heartbeatTimer = null;
  if (options.accessToken && options.heartbeatIntervalMs && options.heartbeatIntervalMs > 0) {
    const hbClient = makeClient(options.apiBaseUrl, options.accessToken);
    const sendHb = () => {
      hbClient.sendHeartbeat({ bridgeVersion: APP_VERSION, platform: process.platform }).catch(() => {
      });
    };
    sendHb();
    heartbeatTimer = setInterval(sendHb, options.heartbeatIntervalMs);
    heartbeatTimer.unref?.();
  }
  const addr = server.address();
  return {
    port: addr.port,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    wsUrl: `ws://127.0.0.1:${addr.port}/ws/easyeda`,
    bridgeToken,
    close: () => new Promise((resolve, reject) => {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      server.close((err) => err ? reject(err) : resolve());
    })
  };
}

// dist/cli.js
var DEFAULT_API_URL = "https://autoeda-api.bachencode2.workers.dev";
var DEFAULT_APP_URL = "https://autoeda.pages.dev";
function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    } else if (a === "-h") {
      flags.help = true;
    } else {
      positional.push(a);
    }
  }
  return { flags, positional };
}
function tryOpenBrowser(url) {
  try {
    if (process.platform === "win32") {
      const child = spawn("cmd", ["/c", "start", "", url], {
        detached: true,
        stdio: "ignore",
        windowsHide: true
      });
      child.unref();
    } else if (process.platform === "darwin") {
      const child = spawn("open", [url], { detached: true, stdio: "ignore" });
      child.unref();
    } else {
      const child = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
      child.unref();
    }
  } catch {
  }
}
async function findPrimaryKicadFiles(workspaceDir, explicitSch) {
  if (explicitSch) {
    return { schematicRelPath: explicitSch };
  }
  const entries = await fs5.readdir(workspaceDir);
  const sch = entries.find((f) => f.endsWith(".kicad_sch"));
  if (!sch)
    return null;
  const pcb = entries.find((f) => f.endsWith(".kicad_pcb"));
  return { schematicRelPath: sch, ...pcb ? { pcbRelPath: pcb } : {} };
}
async function waitForBrowserBridgeRegistration(params) {
  const state = crypto6.randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      server.close();
      reject(new Error("Tiempo agotado esperando autorizaci\xF3n en el navegador (5 min)."));
    }, params.timeoutMs ?? 5 * 6e4);
    const server = http2.createServer(async (req, res) => {
      const origin = req.headers.origin;
      if (!isAllowedBridgeOrigin(origin)) {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "ORIGIN_NOT_ALLOWED" }));
        return;
      }
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      }
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }
      const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
      if (req.method === "POST" && reqUrl.pathname === "/callback") {
        try {
          const chunks = [];
          for await (const ch of req) {
            chunks.push(Buffer.isBuffer(ch) ? ch : Buffer.from(ch));
          }
          const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          if (payload.state !== state || !payload.token) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "INVALID_STATE_OR_TOKEN" }));
            return;
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true }));
          clearTimeout(timeout);
          server.close(() => resolve({
            token: payload.token,
            stationId: payload.stationId,
            displayName: payload.displayName,
            credentialPrefix: payload.credentialPrefix,
            expiresAt: payload.expiresAt
          }));
          return;
        } catch {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "INVALID_JSON" }));
          return;
        }
      }
      res.writeHead(404);
      res.end();
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      const search = new URLSearchParams({
        port: String(port),
        state,
        api: params.apiUrl,
        name: params.stationName,
        platform: params.platform,
        version: APP_VERSION,
        fp: params.deviceFingerprintHash
      });
      const authUrl = `${params.appUrl.replace(/\/+$/, "")}/bridge?${search.toString()}`;
      console.log(`Abre esta URL en tu navegador para autorizar AutoEDA Integration Bridge:
  ${authUrl}
`);
      tryOpenBrowser(authUrl);
    });
  });
}
async function performSync(params) {
  const client = new AutoedaApiClient(params.apiUrl, params.token);
  if (params.domain === "firmware") {
    const snap = await collectEspIdfWorkspaceSnapshot({
      projectDir: params.workspaceDir,
      integrationId: params.integrationId
    });
    return client.importFirmwareSnapshot(params.projectId, snap);
  }
  const files = await findPrimaryKicadFiles(params.workspaceDir, params.schematicPath);
  if (!files) {
    throw new Error(`No se encontr\xF3 archivo .kicad_sch en ${params.workspaceDir}. Usa --schematic <archivo.kicad_sch> o daemon WebSocket para EasyEDA Pro.`);
  }
  const snapshot = await extractKicadSnapshot({
    projectDir: params.workspaceDir,
    schematicRelPath: files.schematicRelPath,
    pcbRelPath: files.pcbRelPath
  });
  const imported = await client.importCadSnapshot(params.projectId, {
    integrationId: params.integrationId,
    cadTool: "kicad",
    format: "kicad_sexpr",
    content: snapshot.netlistSexpr,
    ercReportJson: snapshot.ercReportJson,
    createDiffSet: true
  });
  if (snapshot.drcReportJson) {
    await client.importCadValidationFindings(params.projectId, {
      integrationId: params.integrationId,
      tool: "kicad",
      validationKind: "drc",
      format: "kicad_drc_json",
      content: snapshot.drcReportJson
    });
  }
  return imported;
}
function printHelp() {
  console.log(`AutoEDA Integration Bridge v${APP_VERSION}

Uso:
  autoeda-bridge <comando> [opciones]

Comandos:
  login | register [--name <estaci\xF3n>] [--app <url>] [--api <url>] [--token <token>]
        Registra esta estaci\xF3n en Centro de Conexiones v\xEDa navegador (/bridge) o guarda credencial expl\xEDcita.
  rotate
        Rota la credencial t\xE9cnica activa e invalida inmediatamente la anterior.
  link --project <id> [--domain cad|firmware] [--tool kicad|easyeda|esp_idf] [--integration <id>] [--dir <ruta>] [--local-only]
        Asocia este espacio de trabajo local con el proyecto e integraci\xF3n en AutoEDA y crea .autoeda/link.json.
  unlink [--project <id>] [--dir <ruta>] [--local-only]
        Desvincula el espacio de trabajo local sin borrar archivos CAD o Firmware.
  export [--project <id>] [--domain cad|firmware] [--baseline-only] [--force] [--dir <ruta>]
        Materializa bundle inicial KiCad (.kicad_pro/.kicad_sch) o contrato ESP-IDF (autoeda_board_pins.h).
  sync [--project <id>] [--domain cad|firmware] [--schematic <ruta.kicad_sch>] [--dir <ruta>]
        Extrae snapshot local (kicad-cli o ESP-IDF build/fuentes C) y lo compara contra AutoEDA.
  watch [--dir <ruta>]
        Observa cambios en el directorio enlazado y ejecuta sync con debounce (1.2s).
  daemon [--port 48210] [--dir <ruta>]
        Inicia el servidor local 127.0.0.1 HTTP + WebSocket (/ws/easyeda) y heartbeat peri\xF3dico.
  status [--dir <ruta>]
        Muestra estado de la estaci\xF3n, compatibilidad, enlace activo (.autoeda/link.json) y kicad-cli.
  update-check [--api <url>]
        Compara versi\xF3n local del Bridge contra /api/v1/health.`);
}
async function runBridgeCli(argv) {
  const [command = "status", ...rest] = argv;
  const { flags } = parseFlags(rest);
  if (flags.help || command === "help" || command === "--help") {
    printHelp();
    return 0;
  }
  const workspaceDir = path5.resolve(typeof flags.dir === "string" ? flags.dir : process.cwd());
  const authPath = typeof flags["auth-file"] === "string" ? path5.resolve(flags["auth-file"]) : path5.join(os2.homedir(), ".autoeda", "bridge-auth.json");
  const apiUrl = typeof flags.api === "string" ? flags.api : DEFAULT_API_URL;
  const appUrl = typeof flags.app === "string" ? flags.app : DEFAULT_APP_URL;
  const platform = `${process.platform}-${process.arch}`;
  if (command === "login" || command === "register") {
    const stationName = typeof flags.name === "string" && flags.name.trim() ? flags.name.trim() : `${os2.hostname()} (${process.platform})`;
    const deviceFingerprintHash = computeDeviceFingerprintHash();
    const registration = typeof flags.token === "string" ? { token: flags.token.trim() } : await waitForBrowserBridgeRegistration({
      appUrl,
      apiUrl,
      stationName,
      platform,
      deviceFingerprintHash
    });
    let stationId = registration.stationId;
    let displayName = registration.displayName ?? stationName;
    let credentialPrefix = registration.credentialPrefix;
    let expiresAt = registration.expiresAt;
    if (!stationId && registration.token) {
      try {
        const profile = await new AutoedaApiClient(apiUrl, registration.token).getStationProfile();
        stationId = profile.station.id;
        displayName = profile.station.displayName;
        credentialPrefix = profile.station.credentialPrefix;
        expiresAt = profile.station.credentialExpiresAt;
      } catch {
      }
    }
    await writeAuthState(authPath, {
      schemaVersion: 2,
      apiBaseUrl: apiUrl,
      accessToken: registration.token,
      stationId,
      displayName,
      deviceFingerprintHash,
      credentialPrefix,
      platform,
      expiresAt
    });
    console.log(`Estaci\xF3n Bridge registrada (${displayName}${stationId ? ` \xB7 ${stationId}` : ""}). Credencial guardada en ${authPath}`);
    return 0;
  }
  if (command === "rotate") {
    const auth = await readAuthState(authPath);
    if (!auth?.accessToken) {
      console.error("No existe una credencial Bridge local. Ejecuta `autoeda-bridge login` primero.");
      return 1;
    }
    const client = new AutoedaApiClient(auth.apiBaseUrl ?? apiUrl, auth.accessToken);
    const rotated = await client.rotateCredential();
    await writeAuthState(authPath, {
      ...auth,
      schemaVersion: 2,
      accessToken: rotated.token,
      stationId: rotated.station.id,
      displayName: rotated.station.displayName,
      credentialPrefix: rotated.station.credentialPrefix,
      expiresAt: rotated.expiresAt
    });
    console.log(`Credencial rotada (${rotated.station.credentialPrefix}\u2026 \xB7 expira ${rotated.expiresAt}).`);
    return 0;
  }
  if (command === "status") {
    const [link, auth, kicad] = await Promise.all([
      readProjectLink(workspaceDir),
      readAuthState(authPath),
      probeKicadCli()
    ]);
    let remoteStation = null;
    let remoteError = null;
    let compatibility = null;
    if (auth?.accessToken) {
      try {
        const profile = await new AutoedaApiClient(auth.apiBaseUrl ?? apiUrl, auth.accessToken).getStationProfile();
        remoteStation = profile.station;
        compatibility = profile.compatibility;
      } catch (err) {
        remoteError = err instanceof Error ? err.message : "No se pudo consultar la estaci\xF3n";
      }
    }
    console.log(JSON.stringify({
      version: APP_VERSION,
      platform,
      workspaceDir,
      authPath,
      authenticated: Boolean(auth?.accessToken),
      stationId: remoteStation?.id ?? auth?.stationId ?? null,
      displayName: remoteStation?.displayName ?? auth?.displayName ?? null,
      credentialPrefix: remoteStation?.credentialPrefix ?? auth?.credentialPrefix ?? null,
      credentialExpiresAt: remoteStation?.credentialExpiresAt ?? auth?.expiresAt ?? null,
      remoteStatus: remoteStation?.operationalStatus ?? null,
      compatibility,
      remoteError,
      link,
      kicadCli: kicad
    }, null, 2));
    return 0;
  }
  if (command === "link") {
    const projectId = typeof flags.project === "string" ? flags.project : "";
    const domain = flags.domain === "firmware" ? "firmware" : "cad";
    const tool = flags.tool === "easyeda" ? "easyeda" : flags.tool === "esp_idf" ? "esp_idf" : "kicad";
    if (!projectId) {
      console.error("Uso: autoeda-bridge link --project <id> [--domain cad|firmware] [--tool kicad|easyeda|esp_idf]");
      return 1;
    }
    const auth = await readAuthState(authPath);
    const existing = await readProjectLink(workspaceDir);
    const requestedIntegrationId = typeof flags.integration === "string" ? flags.integration : existing?.integrationId;
    const effectiveApi = auth?.apiBaseUrl ?? apiUrl;
    let workspaceId = existing?.workspaceId;
    let resolvedIntegrationId = requestedIntegrationId;
    const stationId = auth?.stationId;
    if (auth?.accessToken && flags["local-only"] !== true) {
      const client = new AutoedaApiClient(effectiveApi, auth.accessToken);
      const linked = await client.linkWorkspace({
        projectId,
        integrationId: requestedIntegrationId,
        domain,
        tool,
        displayName: path5.basename(workspaceDir) || projectId
      });
      workspaceId = linked.workspace.id;
      if (linked.workspace.integrationId) {
        resolvedIntegrationId = linked.workspace.integrationId;
      }
    }
    await writeProjectLink(workspaceDir, {
      schemaVersion: 1,
      projectId,
      apiBaseUrl: effectiveApi,
      integrationId: resolvedIntegrationId,
      workspaceId,
      stationId,
      domain,
      tool,
      trackedFiles: existing?.trackedFiles ?? {}
    });
    console.log(`Enlazado workspace ${workspaceDir} con proyecto ${projectId} (${domain}/${tool})`);
    return 0;
  }
  if (command === "unlink") {
    const [auth, link] = await Promise.all([
      readAuthState(authPath),
      readProjectLink(workspaceDir)
    ]);
    const projectId = typeof flags.project === "string" ? flags.project : link?.projectId;
    if (auth?.accessToken && flags["local-only"] !== true && (link?.workspaceId || projectId)) {
      const client = new AutoedaApiClient(link?.apiBaseUrl ?? auth.apiBaseUrl ?? apiUrl, auth.accessToken);
      try {
        await client.unlinkWorkspace({
          workspaceId: link?.workspaceId,
          projectId,
          domain: link?.domain,
          tool: link?.tool
        });
      } catch (err) {
        if (!(err instanceof Error && "status" in err && err.status === 404)) {
          throw err;
        }
      }
    }
    const removed = await removeProjectLink(workspaceDir);
    console.log(removed ? `Espacio de trabajo desvinculado en ${workspaceDir} (archivos locales conservados).` : "No hab\xEDa enlace local activo (.autoeda/link.json); archivos locales conservados.");
    return 0;
  }
  if (command === "update-check") {
    const client = new AutoedaApiClient(apiUrl, "");
    const health = await client.getHealth();
    const compat = evaluateBridgeCompatibility(APP_VERSION, health.version ?? APP_VERSION);
    console.log(JSON.stringify({
      bridgeVersion: APP_VERSION,
      serverVersion: health.version ?? "unknown",
      compatible: compat.status !== "incompatible",
      compatibility: compat
    }, null, 2));
    return 0;
  }
  if (command === "export") {
    const auth = await readAuthState(authPath);
    const link = await readProjectLink(workspaceDir);
    const token = typeof flags.token === "string" ? flags.token : auth?.accessToken;
    const projectId = typeof flags.project === "string" ? flags.project : link?.projectId;
    const effectiveApi = link?.apiBaseUrl ?? auth?.apiBaseUrl ?? apiUrl;
    if (!token || !projectId) {
      console.error("Se requiere sesi\xF3n autenticada (`autoeda-bridge login`) y proyecto enlazado (`autoeda-bridge link --project <id>`).");
      return 1;
    }
    const client = new AutoedaApiClient(effectiveApi, token);
    const domain = flags.domain === "firmware" ? "firmware" : flags.domain === "cad" ? "cad" : link?.domain ?? "cad";
    if (domain === "firmware") {
      const { hardwareContract } = await client.getFirmwareHardwareContract(projectId);
      const out2 = await writeEspIdfHardwareContract({
        projectDir: workspaceDir,
        contract: hardwareContract,
        projectId,
        apiBaseUrl: effectiveApi,
        integrationId: link?.integrationId,
        force: flags.force === true
      });
      console.log(JSON.stringify(out2, null, 2));
      return 0;
    }
    const { bundle } = await client.exportKicadBundle(projectId, {
      integrationId: link?.integrationId,
      baselineOnly: flags["baseline-only"] === true
    });
    const out = await materializeKicadBundle({
      targetDir: workspaceDir,
      bundle,
      projectId,
      apiBaseUrl: effectiveApi,
      integrationId: link?.integrationId,
      force: flags.force === true
    });
    console.log(JSON.stringify(out, null, 2));
    return 0;
  }
  if (command === "sync") {
    const auth = await readAuthState(authPath);
    const link = await readProjectLink(workspaceDir);
    const token = typeof flags.token === "string" ? flags.token : auth?.accessToken;
    const projectId = typeof flags.project === "string" ? flags.project : link?.projectId;
    const effectiveApi = link?.apiBaseUrl ?? auth?.apiBaseUrl ?? apiUrl;
    if (!token || !projectId) {
      console.error("Se requiere sesi\xF3n autenticada y proyecto enlazado.");
      return 1;
    }
    const domain = flags.domain === "firmware" ? "firmware" : flags.domain === "cad" ? "cad" : link?.domain ?? "cad";
    const result = await performSync({
      workspaceDir,
      apiUrl: effectiveApi,
      token,
      projectId,
      integrationId: link?.integrationId,
      domain,
      schematicPath: typeof flags.schematic === "string" ? flags.schematic : void 0
    });
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }
  if (command === "watch") {
    const auth = await readAuthState(authPath);
    const link = await readProjectLink(workspaceDir);
    const token = typeof flags.token === "string" ? flags.token : auth?.accessToken;
    const projectId = typeof flags.project === "string" ? flags.project : link?.projectId;
    const effectiveApi = link?.apiBaseUrl ?? auth?.apiBaseUrl ?? apiUrl;
    if (!token || !projectId || !link) {
      console.error("Se requiere autenticaci\xF3n y `.autoeda/link.json` antes de ejecutar watch.");
      return 1;
    }
    let timer = null;
    const watcher = fsSync.watch(workspaceDir, { recursive: true }, (_ev, filename) => {
      if (!filename)
        return;
      const norm = filename.replace(/\\/g, "/");
      if (norm.startsWith(".autoeda/") || norm.startsWith(".git/") || norm.startsWith("node_modules/")) {
        return;
      }
      if (timer)
        clearTimeout(timer);
      timer = setTimeout(() => {
        performSync({
          workspaceDir,
          apiUrl: effectiveApi,
          token,
          projectId,
          integrationId: link.integrationId,
          domain: link.domain
        }).then((r) => console.log("[watch sync]", JSON.stringify(r))).catch((e) => console.error("[watch error]", e instanceof Error ? e.message : e));
      }, 1200);
    });
    console.log(`Observando cambios en ${workspaceDir} (${link.domain}/${link.tool})\u2026 Ctrl+C para salir.`);
    await new Promise((resolve) => {
      process.once("SIGINT", () => {
        watcher.close();
        resolve();
      });
      process.once("SIGTERM", () => {
        watcher.close();
        resolve();
      });
    });
    return 0;
  }
  if (command === "daemon") {
    const auth = await readAuthState(authPath);
    const accessToken = typeof flags.token === "string" ? flags.token : auth?.accessToken;
    const handle = await startBridgeDaemon({
      workspaceDir,
      apiBaseUrl: auth?.apiBaseUrl ?? apiUrl,
      accessToken,
      port: typeof flags.port === "string" ? Number(flags.port) : 48210,
      heartbeatIntervalMs: accessToken ? BRIDGE_DEFAULT_HEARTBEAT_INTERVAL_MS : 0
    });
    console.log(JSON.stringify({
      listening: handle.baseUrl,
      wsUrl: handle.wsUrl,
      bridgeToken: handle.bridgeToken
    }));
    await new Promise((resolve) => {
      process.once("SIGINT", () => {
        handle.close().finally(resolve);
      });
      process.once("SIGTERM", () => {
        handle.close().finally(resolve);
      });
    });
    return 0;
  }
  console.error(`Comando desconocido: ${command}. Ejecuta --help para ver ayuda.`);
  return 1;
}
var invokedPath = process.argv[1] ? path5.resolve(process.argv[1]) : "";
if (invokedPath && (invokedPath.endsWith(`${path5.sep}cli.js`) || invokedPath.endsWith(`${path5.sep}autoeda-bridge.mjs`))) {
  runBridgeCli(process.argv.slice(2)).then((code) => {
    if (code !== 0)
      process.exitCode = code;
  });
}
export {
  runBridgeCli,
  safeResolveUnder
};
