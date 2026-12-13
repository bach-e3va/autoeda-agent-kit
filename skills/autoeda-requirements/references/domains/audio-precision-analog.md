# Domain Pack: Audio & Precision Analog Front-End

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Rango dinámico y ancho de banda:** ¿Relación señal-ruido (SNR), THD+N, ENOB efectivo y banda útil (DC, 20 Hz–20 kHz audio, o instrumentación kHz–MHz)?
2. **Niveles y tipo de señal:** ¿Entrada/salida diferencial o *single-ended*, impedancia de fuente/carga, ganancia programable y rechazo en modo común (CMRR)?
3. **Referencia de tensión y reloj:** ¿Precisión inicial, deriva térmica en ppm/°C de `Vref`, y *jitter* máximo admisible del reloj maestro (`MCLK`)?
4. **Topología de alimentación analógica:** ¿Rieles bipolares (±5 V / ±15 V) o unipolar con tierra virtual, y presupuesto de ruido en µVrms?
5. **Sensibilidad mecánica y entorno:** ¿Susceptibilidad a microfonía de condensadores cerámicos MLCC, corrientes de fuga por contaminación o interferencia 50/60 Hz?

## 2. Criterios eléctricos, ruido y trazado

- **Separación de rieles y PSRR:** Alimentar etapas sensibles (`AVDD`, `VREF`) desde LDO de ultra bajo ruido y alto PSRR en banda crítica posterior a conmutadores DC-DC filtrados (ferrita/LC bien amortiguada).
- **Retornos analógicos y acoplamiento:** Evitar cruces de corrientes digitales pulsantes bajo el AFE o referencia; definir estrategia única de plano sólido particionado por zonas funcionales y conexión estrellada donde aplique.
- **Condensadores en ruta de señal:** Preferir C0G/NP0 o película en filtros anti-aliasing y bucles de realimentación para evitar distorsión piezoeléctrica o no linealidad por tensión DC de clase II (X7R/X5R).
- **Buffer de referencia y excitación ADC:** Verificar capacidad de corriente transitoria en cada muestreo SAR/Delta-Sigma y estabilidad de amplificador con carga capacitiva.

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Ruido / Distorsión | SNR (dB), THD+N (%), ruido referido µVrms | `simulation` + `test` |
| Estabilidad térmica y deriva | Offset (µV/°C) y deriva `Vref` (ppm/°C) | `analysis` + `test` |
| Inmunidad a rizado de fuente | Rizado máx en `AVDD` / PSRR acumulado | `analysis` + `test` |
| Protección de entradas externas | ESD + limitación frente a sobretensión | `simulation` + `test` |

## 4. Verificación y mapeo en AutoEDA

- Separa `AVDD`/`AVSS` respecto a `DVDD` como rieles distintos en Alimentación (`PWR`) para evidenciar aislamiento de ruido y caída LDO en `get_power_budget`.
- Especifica ancho de banda, impedancia, referencia e integridad analógica en los puertos ICD de los bloques AFE/ADC (`get_architecture_overview`).
