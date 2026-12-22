# AutoEDA Integration Bridge (`@autoeda/bridge`)

Conector **local** para la estación de trabajo del ingeniero (Windows / macOS / Linux, Node.js ≥ 22) que sincroniza archivos de **KiCad**, la extensión WebSocket de **EasyEDA Pro** y proyectos locales de **ESP-IDF** con **AutoEDA** usando una identidad técnica independiente por estación.

> AutoEDA Integration Bridge nunca inventa reglas ni sobrescribe archivos locales modificados manualmente (`409 LOCAL_DIRTY` vía SHA-256).

---

## Instalación rápida (desde Agent Kit, sin dependencias externas)

1. Clona o actualiza [`autoeda-agent-kit`](https://github.com/bach-e3va/autoeda-agent-kit) en tu equipo:
   ```bash
   git clone https://github.com/bach-e3va/autoeda-agent-kit.git
   ```
2. Ejecuta el ejecutable autocontenido incluido (`bridge/autoeda-bridge.mjs`) con **Node.js ≥ 22**:
   ```bash
   node bridge/autoeda-bridge.mjs --help
   ```
   *(Desde el monorepo fuente `AutoEda-StudioV2` puedes compilarlo con `pnpm --filter @autoeda/bridge build:standalone`.)*

---

## Vincular durante la instalación

Para cálculo basta el permiso del agente. Desde el Agent Kit ejecuta `node scripts/install.mjs install --client codex`. La opción `--unified` migra una conexión remota. Cuando haga falta, abre el enlace, escanea el QR o introduce el código en Conexiones. Comprueba la referencia de la PC antes de aceptar. También puedes indicar `--email` para recibir el aviso en AutoEDA.

Si necesitas archivos de un proyecto KiCad, por ejemplo, añade `--tools kicad --dir ./hardware --operations export`. Admite `easyeda` y `esp_idf` y la operación `sync`. El cliente reconoce proyectos dentro de la carpeta indicada o del directorio de trabajo. Con `--search-dir` puede explorar otra ubicación cuando se solicite desde la revisión. Se proponen alias, herramientas y operaciones, sin enviar rutas absolutas. Elige una integración por carpeta. Las credenciales de los vínculos quedan separadas en el perfil del usuario. El proceso de vinculación admite reintentos dentro de los diez minutos originales.

## Registro manual de integraciones existentes

### 1. Registrar y autenticar tu estación de trabajo
```bash
node bridge/autoeda-bridge.mjs login --name "Mi estación CAD"
# Alternativa sin navegador:
node bridge/autoeda-bridge.mjs register --token "abridge_..."
```
Abre `https://autoeda.pages.dev/bridge` en tu navegador. Emite una credencial técnica exclusiva (`abridge_...`, independiente de sesiones web y agentes MCP, cuyo hash se guarda en D1) dentro de `~/.autoeda/bridge-auth.json` (`0600`, esquema v2). Puedes rotarla con `rotate`, comprobar estado con `status` / `update-check` o administrarla desde `/connections?tab=bridge`.

> **Mínimo privilegio por defecto:** al registrar o crear una autorización inicial para un proyecto, la estación recibe únicamente `read_contracts`, `export_cad` y `export_firmware`. Para ejecutar `sync` o `watch` hacia AutoEDA (subir diffs, validaciones ERC/DRC o builds), habilita explícitamente `import_cad_diff`, `import_validation`, `import_firmware_diff` o `record_builds` en `/connections?tab=bridge`.

### 2. Enlazar o desvincular una carpeta local (requiere autorización explícita del proyecto)
```bash
# Para KiCad
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain cad --tool kicad --dir ./hardware

# Para EasyEDA Pro
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain cad --tool easyeda --dir ./hardware

# Para ESP-IDF (firmware)
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain firmware --tool esp_idf --dir ./firmware

# Desvincular sin eliminar archivos locales ni la integración en AutoEDA (acepta --local-only)
node bridge/autoeda-bridge.mjs unlink --dir ./hardware
```
Crea `.autoeda/link.json` dentro del directorio destino (sin credenciales) y registra el workspace en la nube sin enviar rutas absolutas locales. Si hay múltiples integraciones de la misma herramienta en el proyecto, indica `--integration <INTEGRATION_ID>`.

### 3. Materializar baseline inicial desde AutoEDA (`export`)
```bash
# KiCad: escribe .kicad_pro, .kicad_sch por bloque, .net y .autoeda/pinout-lock.json
node bridge/autoeda-bridge.mjs export --dir ./hardware

# Exigir revisión de Pinout aprobada antes de exportar
node bridge/autoeda-bridge.mjs export --baseline-only --dir ./hardware

# ESP-IDF: escribe autoeda-hw-contract.v2.json (contrato canónico v2), include/autoeda_board_pins.h, include/autoeda_bus_config.h si aplica, .autoeda/Kconfig.projbuild y .autoeda/sdkconfig.defaults. Un archivo v1 preexistente se rechaza explícitamente, sin fallback ni borrado.
node bridge/autoeda-bridge.mjs export --dir ./firmware
```

### 4. Sincronizar cambios y daemon con heartbeat (`sync`, `watch`, `daemon`, `status`, `rotate`, `update-check`)
```bash
# KiCad (usa kicad-cli sch export netlist + sch erc + pcb drc si hay .kicad_pcb)
node bridge/autoeda-bridge.mjs sync --dir ./hardware [--schematic ./placa.kicad_sch]

# ESP-IDF (lee build/project_description.json, build/compile_commands.json, autoeda_hw_manifest.json, sdkconfig y fuentes C/C++)
node bridge/autoeda-bridge.mjs sync --dir ./firmware

# Observador continuo debounced (1.2 s) sobre la carpeta enlazada
node bridge/autoeda-bridge.mjs watch --dir ./hardware

# Daemon loopback 127.0.0.1 HTTP + WebSocket (/ws/easyeda) con heartbeat periódico
node bridge/autoeda-bridge.mjs daemon --port 48210 --dir ./hardware

# Consultar estado local/remoto, compatibilidad y disponibilidad de kicad-cli
node bridge/autoeda-bridge.mjs status --dir ./hardware

# Rotar credencial activa y comprobar compatibilidad contra /api/v1/health
node bridge/autoeda-bridge.mjs rotate
node bridge/autoeda-bridge.mjs update-check

# Puente MCP local opcional sobre stdio (ejecuta @autoeda/engineering localmente, 0 ms CPU en Cloudflare)
node bridge/autoeda-bridge.mjs mcp-local
```

### 5. Modo unificado `mcp-local` (`stdio` para escritorio/IDE)

`autoeda-bridge mcp-local` (o binario `autoeda-mcp-local`) reutiliza **la misma autorización OAuth 2.1 del MCP remoto** (misma ventana `/connections?request=...`, `autoeda-bridge mcp-login` o login automático en el primer arranque → `~/.autoeda/mcp-oauth.json`), sin requerir permiso Bridge adicional:

- Expone un **único catálogo MCP** (sin duplicar herramientas `local_*`), ejecuta cómputos pesados exploratorios (`validate_project`, `preview_cad_diff`, `render_document` preview, `compute_pinout` propose) en Node.js local (`0 ms` CPU en Cloudflare) y reenvía lecturas, escrituras y certificaciones al MCP remoto (con respaldo local automático ante `503`/`1102`).
- Las credenciales técnicas `abridge_*` siguen reservadas para enlazar y sincronizar carpetas locales de **KiCad / EasyEDA Pro / ESP-IDF** (`link`, `export`, `sync`, `watch`, `daemon`), o como compatibilidad heredada si se proporciona `--token abridge_...` o `--auth-file`.
- Todas las respuestas locales incluyen `executionMode: "mcp_local"`, `authoritative: false`, `engineVersion` y `fingerprint`: los hitos certificados (baselines FSD, aprobaciones humanas, snapshots autoritativos) siguen residiendo en el servidor y la UI.

---

## Límites conocidos por adaptador

- **KiCad:** requiere `kicad-cli` en `PATH` para `sync`; las hojas `.kicad_sch` generadas incluyen definiciones básicas en `(lib_symbols)` derivadas de Pinout/redes (pudiendo enriquecerse o sustituirse con símbolos gráficos oficiales en KiCad); **no** implementa `kicad-python` IPC.
- **EasyEDA Pro:** el daemon soporta el canal WebSocket `/ws/easyeda` para recibir `easyeda_snapshot` (reenviando `netlistText` a `/cad/import` y `schDrcPassed`/`pcbDrcPassed` a `/cad/validations/import`) y `buildEasyedaExtensionTemplate` genera plantilla de extensión SDK v2; **no** incluye paquete `.eext` precompilado. `export`/`sync`/`watch` CLI operan sobre archivos KiCad o ESP-IDF locales.
- **ESP-IDF:** no invoca `idf.py build` ni `pytest`; `sync` lee artefactos de compilación existentes y hasta 60 fuentes propias (con fallback a `main/` si falta `compile_commands.json`), y no reporta automáticamente `POST /firmware/builds`.

---

## Seguridad y gobernanza

- **Aislamiento de credenciales y proyectos:** las credenciales Bridge (`abridge_...`) tienen alcance limitado a los proyectos, capacidades e integraciones autorizadas en `bridge_project_authorizations`; no otorgan acceso general, MCP ni sesión web.
- **Anti-sobrescritura:** si editaste un archivo generado localmente, `export` falla con `409 LOCAL_DIRTY` (pasa `--force` únicamente si deseas sobrescribirlo).
- **Cola humana obligatoria:** `sync` nunca muta silenciosamente tu Pinout ni tus requisitos en AutoEDA; registra cada discrepancia en `sync_diff_sets` (identificada con `X-AutoEDA-Correlation-Id`) para que el ingeniero la revise en `/projects/:id/cad` o `/projects/:id/firmware`.
- **Loopback estricto:** el daemon HTTP/WebSocket solo enlaza `127.0.0.1`, exige token `X-AutoEDA-Bridge-Token` (o `?token=` en WS) y rechaza cabeceras `Origin` ajenas a `localhost`/`127.0.0.1` o AutoEDA.
