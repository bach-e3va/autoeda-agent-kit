# Modelos del Sistema para Ingeniería Electrónica

Los modelos del sistema traducen entrevistas de producto en **fronteras eléctricas, físicas, energéticas y de interfaz verificables** dentro de AutoEDA (`system_definition`, `architecture`, `power`), sin imponer capas de software/firmware (`L0`/`L1`/`L2`) sobre circuitos analógicos, de potencia o PCB.

## 1. Contexto y frontera eléctrica/física (`system_definition`)

- **Actores y sistemas externos:** usuarios finales, mantenedores, buses de planta, cargadores externos o instrumentos de prueba.
- **Interfaces externas (`externalInterfaces`):** cada puerto que cruza la envolvente (alimentación DC/AC, USB-C, antena RF, sensores remotos, conectores mecánicos) con tensión nominal/mín/máx, corriente pico, protocolo y protección esperada (TVS, polaridad inversa, fusible, aislamiento galvánico).
- **Envolvente ambiental (`environment`):** temperatura ambiente mínima/máxima (operación y almacenamiento), humedad/IP, altitud, vibración, normativa EMC/ESD (por ejemplo, IEC 61000-4-2).

## 2. Estados y modos de funcionamiento (`operatingModes` / `power_mode`)

- Define modos discretos medibles (p. ej. `Sleep`, `Idle`, `Measure`, `TX Burst`, `Charge`, `Fault`).
- Vincula transiciones claras (eventos de despertar, umbrales UVLO/OVLO, corte térmico) y porcentajes de ciclo de trabajo para alimentar el árbol de potencia (`get_power_budget`).

## 3. Bloques funcionales vs PCB física (`architecture`)

- Usa bloques `block` y agrupaciones `subsystem` solo por **responsabilidad de hardware** (Entrada y Protección, Regulación DC-DC, Procesamiento MCU, Etapa RF, Acondicionamiento Analógico, Driver de Potencia, Interfaz Usuario).
- Modela conexiones punto a punto (`connection`) con dirección, protocolo, velocidad (`speedHz`), rango de tensión (`voltageRange`) y corriente máxima (`maxCurrentMa`), o `bus` para canales compartidos.

## 4. Restricciones y decisiones abiertas

- Registra coste BOM objetivo, tamaño PCB máximo, capas permitidas, ensamblaje (SMT una cara vs doble cara) o certificación en `system_definition.constraints`.
- Mantén toda incógnita eléctrica o mecánica explícita en `system_definition.openQuestions` (`blocking: true` si impide cerrar el FSD o la arquitectura).
