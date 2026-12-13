# Domain Pack: Battery & Portable Systems

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Química y configuración:** ¿Li-Ion 1S (3.0–4.2 V), LiFePO4 (2.5–3.65 V) o pack `N`S`M`P con balanceo pasivo/activo?
2. **Modos de almacenamiento y transporte:** ¿Corriente máxima en *ship mode* / almacenamiento prolongado y tiempo mínimo de retención en almacén?
3. **Condiciones térmicas de carga (JEITA):** ¿Temperatura ambiente mínima y máxima permitida para carga rápida vs carga reducida o corte?
4. **Conector e interfaz de carga:** ¿USB-C 5 V, USB-PD, barril DC, solar MPPT o base con pogo-pins?
5. **Telemetría de estado de carga (SoC / SoH):** ¿Basta estimación por tensión o se requiere *fuel gauge* por *coulomb counting* / impedancia?

## 2. Criterios eléctricos y protecciones recomendadas

- **BMS / PCM obligatorio:** Umbrales hardware independientes del MCU para OV, UV, carga/descarga en sobrecorriente (OCP), cortocircuito (SCD) y OT/UT por NTC directo en celda.
- **Presupuesto en modo apagado y *sleep*:** Cuantificar fuga del cargador, reguladores, divisores resistivos de ADC, interruptores de carga y ESD para garantizar que la autodescarga no dañe la celda por debajo del umbral de recuperación.
- **Aislamiento de ruta de carga (*power path*):** Decidir si el sistema debe operar conectado a carga incluso con batería descargada o desconectada.
- **Protección contra inversión y transitorios:** Si el pack es reemplazable o con conector expuesto, exigir protección en entrada contra inversión de polaridad y ESD (IEC 61000-4-2).

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Corriente de reposo / *ship mode* | µA totales en batería | `analysis` + `test` |
| Corte térmico de carga / descarga | °C min/máx según celda NTC | `analysis` + `test` |
| Autonomía por perfil de uso | Horas/días con margen (%) | `analysis` + `test` |
| Certificación y transporte | IEC 62133 / UN 38.3 / UL 2054 | `inspection` + `test` |

## 4. Verificación y mapeo en AutoEDA

- Registra la celda/batería como fuente en Alimentación (`PWR`) con tensión nominal, máxima y mínima de corte, además de `get_power_budget` para autonomía por modos.
- Vincula los requisitos de seguridad de celda y autonomía con los bloques BMS/Charger y `source` mediante `mutate_project` (`"create_relation"`) o `create_proposal`.
