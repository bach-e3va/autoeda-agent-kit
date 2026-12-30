# Hardware Block Partitioning Standard (IEC 81346 / IEC 61082-1)

> Use this standard to partition any electronic system into repeatable, auditable hardware blocks (`type: "architecture"`, `data.kind: "block"`) so different engineers and agents converge on equivalent architectures.

## 1. Normative Basis

- **IEC 81346-1 / IEC 81346-2 (Reference Designation System):** Separate functional aspect (`=` what the subsystem does), product aspect (`-` physical ICs/parts), and location aspect (`+` board/isolated zone). Blocks represent hardware **functional subsystems**, never software layers (`L0/L1/L2`).
- **IEC 61082-1 (Electrotechnical Documentation):** Maintain a **1:1 correspondence** between architecture blocks and hierarchical schematic sheets, following signal/power flow (input/power -> conditioning -> processing -> actuation/output).
- **ISO/IEC/IEEE 42010 & 15288 (Architecture & ICD):** Create a block boundary where a verifiable electrical interface (ICD) and requirement allocation (`REQ-*`) exist.

## 2. Standard Block Taxonomy -> AutoEDA Schema Mapping

Always use the official `data.category` presets and `data.blockType` (`functional` | `physical` | `external`) defined in `@autoeda/schemas`:

| Functional Class (IEC 81346-2) | AutoEDA `data.category` | Typical `data.blockType` | Scope & Examples |
| :--- | :--- | :--- | :--- |
| Power entry, protection, conversion, battery | `Alimentación` | `functional` | Input surge/reverse-polarity, DC-DC buck/boost, LDOs, PMIC, charger/BMS |
| Computation, control, timing | `Procesamiento` | `functional` | MCU, SoC, FPGA, clock tree, supervisor/reset |
| Sensing & analog front-end | `Sensores` | `functional` | Sensors, ADC/AFE, instrumentation amplifiers, bridges |
| Power switching & actuation | `Actuadores` | `functional` | Motor drivers, H-bridges, relays, solenoid/heater/LED power stages |
| Wired & wireless transceivers | `Comunicaciones` | `functional` | CAN/CAN-FD, RS-485, Ethernet PHY, RF/BLE/Wi-Fi/LoRa, USB transceiver |
| Galvanic isolation, external connectors, HMI/debug | `Interfaces` | `functional` or `external` | Digital/analog isolators, external connectors + boundary ESD/EMI, SWD/JTAG, buttons/status LEDs |
| Audio codecs / amplifiers | `Audio` | `functional` | I²S/TDM codec, mic preamp, class-D speaker amp |
| Displays & touch controllers | `Display` | `functional` | TFT/OLED/e-paper controller, backlight driver |
| Non-volatile / external memory | `Almacenamiento` | `functional` | QSPI/OSPI NOR flash, eMMC, SD card, EEPROM/FRAM |
| Mechanical / auxiliary only when none above fits | `Otros` | `physical` or `external` | Shielding, thermal/mechanical assembly, test fixture |

Use `blockType: "external"` for off-board entities (external power supply, field bus, external load/sensor, host PC) so boundary interfaces and ESD/isolation crossings remain explicit.

## 3. Mandatory Block-Split Rules (Objective Cut Criteria)

Split into **separate blocks** whenever ANY of the following holds:

1. **Galvanic isolation boundary:** Never merge primary/non-isolated circuitry and isolated secondary circuitry in the same block. Model the isolator explicitly (or separate isolated domain blocks with distinct `groundDomain` values).
2. **Voltage-domain conversion stage:** Power regulation/conversion stages (`Alimentación`) are separate from the load subsystems they feed, linked by explicit `power_out` -> `power_in` connections with `railId`.
3. **Noise/sensitivity domain boundary:** Keep low-level precision analog or RF front-ends (`Sensores` / RF `Comunicaciones`) separate from noisy switching power (`Alimentación`) or high-current switching loads (`Actuadores`).
4. **Independent safety or certification boundary:** Subsystems carrying distinct safety/compliance requirements (e.g., functional safety watchdog, medical patient-applied part, mains input) must be isolated in their own block.

## 4. Grouping & Granularity Rules (Prevent Over- and Under-Splitting)

- **Do NOT create micro-blocks:** Never create standalone blocks for single passive components (pull-up resistors, decoupling caps, single TVS diode, single indicator LED). Attach passives/conditioning to the owning block or connection `conditioning[]`.
- **Do NOT create mega-blocks:** Never merge distinct functional classes (e.g., MCU + Buck converter + RS-485 transceiver) into a single "Main Board" block.
- **When to merge peers of the same class:** Multiple simple devices of the same `category` sharing the same voltage domain, ground domain, and bus (e.g., two 3.3 V I²C environmental sensors on the same board) may share one block (`Sensores I2C`), unless they require separate schematic sheets, separate isolation, or independent replacement/lifecycle tracking.
- **Traceability rule:** Every non-external block must link to at least one active requirement (`allocates` / `implements`) or justify an explicit enabling support role (power distribution, ESD/EMI protection, or debug/programming).
