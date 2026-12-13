# Domain Pack: USB-C & USB Power Delivery (USB-PD)

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Rol USB-C / PD:** ¿*Sink* únicamente, *Source* únicamente o *Dual-Role Power* (DRP / *Fast Role Swap*)? ¿Con datos USB 2.0/3.x o *DisplayPort Alt Mode*?
2. **Perfiles de potencia (PDO / EPR):** ¿USB PD 3.0 hasta 20 V / 5 A (100 W) o USB PD 3.1 EPR hasta 28/36/48 V (240 W), y requiere PPS (*Programmable Power Supply*)?
3. **Comportamiento sin negociación (legacy 5 V):** ¿Qué corriente máxima puede tomar el sistema mientras el controlador PD negocia o frente a cargadores BC1.2/5 V sin PD?
4. **Arquitectura tras VBUS:** ¿Alimentación directa desde controlador *buck-boost* bidireccional, cargador *NVDC* hacia batería o alimentación directa al sistema?
5. **Cumplimiento y seguridad de puerto:** ¿Requiere certificación USB-IF, protección por cortocircuito `VBUS`-a-`CC`/`SBU` (especialmente a ≥ 20 V) y descarga rápida de VBUS al desconectar?

## 2. Criterios eléctricos y protecciones recomendadas

- **Protección de pines `CC1`/`CC2` y `SBU`:** A 20 V (y más aún en EPR 28–48 V), tolerancia frente a cortocircuito mecánico con `VBUS` adyacente en el receptáculo USB-C mediante TCPC/protector dedicado.
- **Control de *inrush* y FETs *back-to-back*:** Bloqueo de retorno hacia `VBUS`, descarga controlada (`bleed`) dentro de ventanas USB-PD y límite capacitivo de entrada en conector (capacidad efectiva vista por el *source*).
- **Detección de cable eMark / 5 A:** No solicitar ni entregar > 3 A sin validación eMarker por controlador PD certificado.
- **ESD en receptáculo expuesto:** Diodos ESD dedicados para `D+/D-`, `SS*`, `CC1/CC2` y `VBUS` acordes a tensión máxima negociable (cuidado con *standoff* de TVS en VBUS cuando llega a 20 V o 48 V).

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Perfiles PDO / EPR soportados | Tensiones (V) y corrientes (A) por PDO | `inspection` + `test` |
| Protección de puerto `CC`/`VBUS` | Tensión máxima tolerada + descarga VBUS | `analysis` + `test` |
| Consumo antes de contrato PD | ≤ corriente USB sin enumeración / legado | `analysis` + `test` |
| Eficiencia térmica a potencia máx | Temperatura de conector/buck-boost a W máx | `analysis` + `test` |

## 4. Verificación y mapeo en AutoEDA

- Configura la fuente `VBUS` en Alimentación (`PWR`) diferenciando perfil nominal, peor caso mínimo (5 V *fallback*) y potencia pico negociada.
- Modela el puerto USB-C en Arquitectura distinguiendo claramente líneas `VBUS`, `CC1/CC2`, `D+/D-` y su tensión máxima de fallo en los nodos ICD.
