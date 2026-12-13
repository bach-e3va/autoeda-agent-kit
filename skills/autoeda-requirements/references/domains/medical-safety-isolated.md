# Domain Pack: Medical & Safety-Isolated Electronics

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Clasificación de equipo y parte aplicada:** ¿Contacto con paciente (Tipo B, BF o CF — cardíaco directo)? ¿Uso domiciliario o hospitalario profesional?
2. **Medios de protección requeridos (IEC 60601-1):** ¿`2x MOPP` hacia paciente y/o `2x MOOP` hacia operador, y tensión de trabajo de red o secundaria aplicable?
3. **Condición de primer fallo (*Single Fault Condition*):** ¿Qué ocurre ante fallo único de un aislador, regulador o sensor sin superar límites de corriente de fuga o temperatura de superficie accesible?
4. **Exposición a desfibrilador o electrobisturí:** ¿La entrada analógica o sensores deben resistir pulsos de desfibrilación (5 kV) y recuperación rápida?
5. **Normativa EMC médica y gestión de riesgos:** ¿IEC 60601-1-2 Ed. 4.1 (inmunidad extendida, campos magnéticos de proximidad), ISO 14971 e IEC 62304 (si incorpora firmware médico)?

## 2. Criterios eléctricos, aislamiento y trazabilidad

- **Creepage y clearance estrictos:** Dimensionar distancias de fuga y aislamiento en PCB (ranuras fresadas cuando sea necesario, grado de contaminación 2 y grupo de material CTI) acorde a tensión pico de trabajo y altitud máxima declarada (p. ej. 3000 m / 5000 m).
- **Corriente de fuga a paciente (*patient leakage*):** Sumar capacidad parásita de todos los transformadores DC-DC aislados, optoacopladores/aisladores digitales y condensadores `Y` entre primario/tierra y parte aplicada BF/CF (en CF los límites en µA son extremadamente estrictos).
- **Protección térmica en parte aplicada:** Limitar temperatura accesible en piel por debajo de umbrales normativos bajo operación normal y condición de fallo único.
- **Trazabilidad documental:** Todo requisito de seguridad debe vincularse al control de riesgo correspondiente y tener verificación objetiva (`inspection`, `analysis`, `test`) antes de congelar baseline FSD.

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Barrera MOPP / MOOP | Creepage/clearance (mm) y ensayo hipot (kV) | `inspection` + `test` |
| Corrientes de fuga (NC / SFC) | µA máx según clasificación B / BF / CF | `analysis` + `test` |
| Temperatura accesible | °C máx en carcasa/parte aplicada (NC/SFC) | `test` |
| Trazabilidad riesgo -> control | Relación explícita con bloques y test | `review` + `inspection` |

## 4. Verificación y mapeo en AutoEDA

- Modela cada dominio aislado (`Mains/Adapter`, `Logic`, `Patient Applied Part BF/CF`) como bloques/dominios diferenciados en Arquitectura (`get_architecture_overview`).
- Utiliza `mutate_project` (`"create_relation"`) o `create_proposal` para enlazar requisitos críticos de seguridad con cada barrera de aislamiento, bloque limitador y componentes certificados (transformador médico, aislador digital).
