# Domain Pack: Industrial 24 V & PLC

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Rango de alimentación nominal y tolerancia:** ¿24 Vdc nominal (p. ej. 18–30 V o 9–36 V) con microcortes definidos según IEC 61131-2?
2. **Aislamiento galvánico:** ¿Qué dominios deben estar aislados entre sí (entrada 24 V vs lógica MCU, canales DI/DO, analógicas 4–20 mA/0–10 V, RS-485/CAN/Ethernet)?
3. **Nivel de inmunidad EMC / Surge:** ¿Entorno industrial ligero o pesado (ESD IEC 61000-4-2, EFT/Burst 61000-4-4, Surge 61000-4-5, RF conducida)?
4. **Tipo de salidas e I/O:** ¿Salidas digitales *high-side* hacia cargas inductivas (relés/solenoides), corrientes de cortocircuito y diagnóstico de carga abierta?
5. **Envolvente mecánica y térmica:** ¿Carril DIN en armario cerrado sin ventilación forzada (`Tamb` hasta +55 °C / +70 °C) y vida útil objetivo?

## 2. Criterios eléctricos y de robustez

- **Protección de entrada 24 V:** Inversión de polaridad (ideal diode / P-MOSFET o diodo Schottky según pérdida), TVS unidireccional/bidireccional dimensionado para energía de *surge* y fusible rearmable o rápido.
- **Lógica DI según IEC 61131-2:** Definir Tipo 1/2/3, umbrales de encendido/apagado, corriente mínima de humectación y disipación térmica del limitador de corriente en entradas múltiples activas simultáneamente.
- **Buses de campo (RS-485 / CAN):** Terminación seleccionable, *fail-safe biasing*, supresores TVS de baja capacidad parásita y aislamiento de señal + DC-DC aislado dedicado.
- **Salidas inductivas:** Diodo/clamp de desmagnetización rápida y limitación de corriente térmica en drivers *high-side*.

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Aislamiento dieléctrico | kVrms / Vpeak entre dominios y barrera | `inspection` + `test` |
| Inmunidad ESD / EFT / Surge | Niveles IEC 61000-4-2/-4/-5 (criterio A/B) | `test` |
| Regímenes DI / Salidas | IEC 61131-2 e corriente máx por canal | `analysis` + `test` |
| Derating térmico en armario | Temperatura de unión máxima a `Tamb` máx | `analysis` + `test` |

## 4. Verificación y mapeo en AutoEDA

- Define dominios de tierra y barreras de aislamiento en la vista de Arquitectura mediante puertos diferenciados y notas de aislamiento en conexiones (`create_proposal`).
- Evalúa la disipación combinada de entradas digitales activas y reguladores primarios en Alimentación (`get_power_budget`).
