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

## Uso paso a paso

### 1. Registrar y autenticar tu estación de trabajo
```bash
node bridge/autoeda-bridge.mjs login --name "Mi estación CAD"
```
Abre `https://autoeda.pages.dev/bridge` en tu navegador. Emite una credencial técnica exclusiva (`abridge_...`, independiente de sesiones web y agentes MCP, cuyo hash se guarda en D1) dentro de `~/.autoeda/bridge-auth.json` (`0600`). Puedes rotarla con `rotate` o administrarla desde `/connections?tab=bridge`.

### 2. Enlazar o desvincular una carpeta local (requiere autorización explícita del proyecto)
```bash
# Para KiCad
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain cad --tool kicad --dir ./hardware

# Para EasyEDA Pro
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain cad --tool easyeda --dir ./hardware

# Para ESP-IDF (firmware)
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain firmware --tool esp_idf --dir ./firmware

# Desvincular sin eliminar archivos locales ni la integración en AutoEDA
node bridge/autoeda-bridge.mjs unlink --dir ./hardware
```
Crea `.autoeda/link.json` dentro del directorio destino (sin credenciales) y registra el workspace en la nube sin enviar rutas absolutas locales.

### 3. Materializar baseline inicial desde AutoEDA (`export`)
```bash
# KiCad: escribe .kicad_pro, .kicad_sch por bloque, .net y .autoeda/pinout-lock.json
node bridge/autoeda-bridge.mjs export --dir ./hardware

# Exigir revisión de Pinout aprobada antes de exportar
node bridge/autoeda-bridge.mjs export --baseline-only --dir ./hardware

# ESP-IDF: escribe autoeda-hw-contract.v1.json, include/autoeda_board_pins.h y fragmentos Kconfig
node bridge/autoeda-bridge.mjs export --dir ./firmware
```

### 4. Sincronizar cambios y daemon con heartbeat (`sync`, `watch`, `daemon`, `status`)
```bash
# KiCad (usa kicad-cli sch export netlist + erc + drc locales)
node bridge/autoeda-bridge.mjs sync --dir ./hardware

# ESP-IDF (lee build/project_description.json, compile_commands.json, sdkconfig y fuentes .c)
node bridge/autoeda-bridge.mjs sync --dir ./firmware

# Observador continuo debounced
node bridge/autoeda-bridge.mjs watch --dir ./hardware

# Daemon loopback 127.0.0.1 HTTP + WebSocket (/ws/easyeda) con heartbeat periódico
node bridge/autoeda-bridge.mjs daemon --port 48210 --dir ./hardware

# Consultar estado local/remoto y compatibilidad (sin exponer tokens)
node bridge/autoeda-bridge.mjs status --dir ./hardware
```

---

## Seguridad y gobernanza

- **Aislamiento de credenciales y proyectos:** las credenciales Bridge (`abridge_...`) tienen alcance limitado a los proyectos e integraciones autorizadas en `bridge_project_authorizations`; no otorgan acceso general ni sesión web.
- **Anti-sobrescritura:** si editaste un archivo generado localmente, `export` falla con `409 LOCAL_DIRTY` (pasa `--force` únicamente si deseas sobrescribirlo).
- **Cola humana obligatoria:** `sync` nunca muta silenciosamente tu Pinout ni tus requisitos en AutoEDA; registra cada discrepancia en `sync_diff_sets` (identificada con `X-AutoEDA-Correlation-Id`) para que el ingeniero la revise en `/projects/:id/cad` o `/projects/:id/firmware`.
- **Loopback estricto:** el daemon WebSocket solo enlaza `127.0.0.1`, exige token `X-AutoEDA-Bridge-Token` y rechaza cabeceras `Origin` ajenas a `localhost`/`127.0.0.1` o AutoEDA.
