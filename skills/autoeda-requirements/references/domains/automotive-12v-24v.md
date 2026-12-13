# Domain Pack: Automotive 12 V / 24 V Systems

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Sistema de vehículo:** ¿Arquitectura 12 V (turismo/ligero, hasta ~24 V arranque con pinzas) o 24 V (vehículo pesado/maquinaria, hasta ~36 V+)?
2. **Transitorios normativos (ISO 7637-2 / ISO 16750-2):** ¿El vehículo tiene *load dump* centralizado (supreso ~35–40 V en 12 V) o sin supresor central (impulsos > 80–100 V)?
3. **Arranque en frío (*cold crank*) y *warm start*:** ¿El equipo debe permanecer operativo sin reinicio durante caída hasta ~4.5–6 V en arranque o puede pasar a estado seguro?
4. **Alimentación permanente (`KL30`) vs ignición (`KL15`):** ¿Consume corriente en reposo directo de batería de vehículo (presupuesto típico decenas de µA) y cómo detecta despertar?
5. **Calificación y entorno térmico:** ¿Ubicación en cabina (-40..+85 °C) o vano motor (-40..+125/+150 °C), y exigencia de grado AEC-Q100 / AEC-Q200 / CISPR 25?

## 2. Criterios eléctricos y de supervivencia de bus

- **Protección integral en entrada `KL30`/`KL15`:** Inversión de batería (-14 V / -28 V continuo), sobrevoltaje sostenido (*jump start* 24 V en sistema 12 V), pulsos rápidos positivos/negativos ISO 7637-2 (pulsos 1, 2a, 2b, 3a/3b) y *load dump* (pulso 5a/5b).
- **Rango de entrada de etapa primaria:** Conversor con rango amplio (p. ej. 4–42 V o controlador buck-boost / pre-regulador + *surge stopper*) si la aplicación exige continuidad durante *cold crank*.
- **Buses automotrices (CAN-FD / LIN):** Transceptores con soporte de fallo a batería (±40 V / ±58 V según familia), ESD ISO 10605 y choque en modo común (*common-mode choke*) compatible con emisión CISPR 25.
- **Derating a temperatura ambiente extrema:** Seleccionar MLCC/electrolíticos y semiconductores con temperatura de trabajo certificada superior al ambiente más autocalentamiento.

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Supervivencia eléctrica | ISO 16750-2 / ISO 7637-2 (criterio A/B/C) | `simulation` + `test` |
| Consumo dormido en `KL30` | µA máx a `13.5 V` / `27 V` con vehículo apagado | `analysis` + `test` |
| Caída *cold crank* y arranque | Perfil Vmin/ms sin reset o reinicio controlado | `simulation` + `test` |
| Emisiones EMC vehículo | CISPR 25 clase objetivo | `test` |

## 4. Verificación y mapeo en AutoEDA

- Declara en Alimentación (`PWR`) tres condiciones explícitas para el bus vehicular: mínima de *cranking*, nominal (`13.8 V`/`27.6 V`) y máxima continua de *jump start*, además de modo `standby_kl30`.
- Registra los interfaces `CAN`/`LIN`/entradas de ignición en Arquitectura (`get_architecture_overview`) especificando tolerancia de fallo a batería y ESD.
