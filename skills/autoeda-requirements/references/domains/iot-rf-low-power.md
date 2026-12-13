# Domain Pack: IoT, RF & Ultra-Low Power

> **Regla de uso:** Guía bajo demanda para entrevistas y revisión técnica. Propón candidatos de requisitos (`REQ`) o decisiones en `system_definition` mediante `create_proposal` (o `mutate_project` solo con permiso explícito `edit`). **Nunca** inyectes ni apruebes requisitos o decisiones sin confirmación humana explícita.

## 1. Preguntas de entrevista prioritarias

1. **Tecnología RF y banda:** ¿BLE, Thread/Zigbee (2.4 GHz), Wi-Fi, Sub-GHz / LoRaWAN (433/868/915 MHz) o celular LTE-M/NB-IoT?
2. **Ciclo de trabajo (*duty cycle*):** ¿Cadencia de adquisición, transmisión, *polling* RX y duración estimada de ventana activa frente a *deep sleep*?
3. **Presupuesto de enlace (*link budget*) y antena:** ¿Alcance objetivo en entorno real (LOS / interior), antena PCB/chip o conector u.FL/SMA externo?
4. **Región regulatoria objetivo:** ¿FCC, CE/RED, ISED, TELEC u otras bandas locales?
5. **Provisionamiento y ciclo de vida:** ¿Se exige OTA firmado, arranque seguro (*secure boot*), credenciales únicas por dispositivo y depuración bloqueada en producción?

## 2. Criterios eléctricos, RF y energía

- **Picos de transmisión vs fuente:** Los módulos celulares o LoRa a alta potencia demandan pulsos de 100 mA a > 1.5 A; dimensionar desacoplo local y resistencia interna de pilas primarias (p. ej. Li-SOCl2 + supercapacitor o LDO de bajísimo `Iq`).
- **Integridad de plano de masa y *keep-out*:** Definir área libre de cobre y planos de retorno continuos para antena integrada, línea controlada de 50 Ω y red de adaptación pi/L reservada.
- **Ruido de conmutación DC-DC en banda RF:** Evaluar PSRR, frecuencia de conmutación y apantallamiento si el buck alimenta directamente el transceptor o reloj de cristal.
- **Osciladores y deriva térmica:** Precisión en ppm del cristal RF / RTC respecto al rango térmico de operación y sincronización de ventanas RX.

## 3. Requisitos candidatos frecuentes

| Área | Magnitud crítica a fijar | Método de verificación habitual |
|---|---|---|
| Presupuesto energético promedio | µA medio ponderado por ciclo | `analysis` + `test` |
| Margen RF / TRP / TIS | dBm TX, sensibilidad RX, SWR | `analysis` + `test` |
| Conformidad radio / EMC | FCC Part 15 / ETSI EN 300 328 / RED | `test` |
| Seguridad firmware y arranque | Secure Boot + OTA firmado | `inspection` + `test` |

## 4. Verificación y mapeo en AutoEDA

- Modela modos explícitos (`deep_sleep`, `sensing`, `rf_tx`) en Alimentación para que `get_power_budget` calcule corriente media y autonomía realista.
- Documenta interfaces RF, antenas e impedancia de 50 Ω en los puertos e ICD del bloque transceptor (`get_architecture_overview`).
