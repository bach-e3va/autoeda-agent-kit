# Domain Pack: Motor Drive & Robotics

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Tipo de actuador y topología:** ¿BLDC/PMSM FOC, paso a paso (*stepper*), DC escobillas (puente H) o servo integrado?
2. **Corriente continua vs pico/rotor bloqueado:** ¿Tensión nominal de bus, corriente RMS continua, corriente pico transitoria y duración del pico?
3. **Frenado regenerativo:** ¿La carga puede devolver energía al bus DC (inercia mecánica o descenso) si alimenta una fuente no bidireccional?
4. **Seguridad funcional y parada:** ¿Requiere E-Stop hardware independiente o STO (*Safe Torque Off*) sin depender del firmware del MCU?
5. **Realimentación:** ¿Sensores Hall, encoder cuadratura/absoluto SPI/BiSS o control *sensorless* por corriente de fase?

## 2. Criterios eléctricos, potencia y EMI

- **Bombeo de bus regenerativo:** Prever circuito *brake chopper* o TVS/clamp de absorción si el bus sube por encima del límite de condensadores/MOSFETs durante deceleración brusca.
- **Tensión de transistores y *dead-time*:** Margen mínimo de `Vds` considerando inductancia parásita de pistas (`L * di/dt`), amortiguamiento (*snubber* / resistencia de gate) y tiempo muerto hardware contra *shoot-through*.
- **Sensado de corriente de fase / bus:** Pistas Kelvin en resistencias *shunt*, rechazo en modo común en conmutación PWM rápida y tiempo de establecimiento antes de muestreo ADC.
- **Separación de tierras de potencia y lógica:** Retornos de alta corriente separados de referencia analógica de sensores y comunicaciones (CAN/RS-485 aisladas si existen largos tramos de cable).

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Capacidad térmica de etapa | Corriente RMS a `Tamb` máx sin derating | `analysis` + `test` |
| Protección de sobrecorriente y fallo | Tiempo de respuesta corte hardware (µs) | `simulation` + `test` |
| Parada segura (E-Stop / STO) | Corte de excitación independiente de SW | `inspection` + `test` |
| Robustez EMI conducida/radiada | Límites de transitorios en bus/cables | `test` |

## 4. Verificación y mapeo en AutoEDA

- Separa claramente cargas lógicas continuas de actuadores pico en Alimentación (`PWR`) para validar fuentes y cableado mediante `get_power_budget`.
- Modela conexiones de gate/potencia, señales encoder y enlaces de fallo hardware como conexiones explícitas en Arquitectura (`get_architecture_overview`).
