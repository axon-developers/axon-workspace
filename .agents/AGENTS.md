# Axon Project Rules & Architectural Guidelines

## 1. Mandatory Post-Modification Build & Server Restart Rule

> [!CRITICAL]
> **AFTER EVERY CODE CHANGE (Backend Java or Frontend React):**
> 1. **Build Frontend and Backend**: Always run Maven build/compilation (`mvn clean package` or `mvn compile`) to ensure both the React frontend and Java Spring Boot backend compile without errors.
> 2. **Restart Server**: Restart the application server (`java -jar target/axon.jar` or `axon.jar` / `mvn spring-boot:run`) to ensure the latest changes are active and running.

---

## 2. Responsive Design & Multi-Monitor Layout Standards (15", 24", & 48" Ultra-Wide)

1. **Fluid Page Containers**:
   - Outer page container wrappers MUST use `w-full space-y-6 pb-12` instead of restrictive caps like `max-w-7xl` or `max-w-6xl`.
   - The application workspace must stretch across the entire screen width on 24-inch 1080p/4K monitors and 48-inch ultra-wide / super-ultrawide monitors (21:9, 32:9 ratios).

2. **Controlled Card Geometry (No Unnatural Card Stretching)**:
   - Individual cards, credit visual cards, modals, and detail widgets MUST maintain controlled maximum widths so they don't stretch into distorted shapes.
   - `CreditCardVisual`: Fixed aspect ratio with `w-full max-w-[480px] mx-auto`.
   - Dialogs / Modals: `max-w-md` / `max-w-lg` / `max-w-2xl`.

3. **Multi-Column Adaptive Responsive Grids**:
   - Use Tailwind CSS responsive grid break-points that scale gracefully across display sizes:
     - 3D Cards Gallery: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6`
     - Dashboard Stat Row: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 gap-4`
     - Dashboard Main Content Grid: `grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-6`

---

## 3. Project Modules Architecture & Storage

- **Data Persistence**: Uses `StorageService.java` to save and read JSON files under `~/.axon/<module_name>/`.
- **Modules**:
  - `dashboard`: Quick stats and navigation.
  - `todo`: Task management.
  - `cards`: Credit cards & payment records.
  - `stocks`: Stock trades (BUY/SELL), holdings summary, and 30 trades/quarter account quota tracking.
  - `notes`: Markdown notebooks & sticky notes.
  - `worldclock`: Multi-timezone clocks.
  - `kubemate`: Kubernetes pods & logs.
  - `jenx`: Jenkins job runner & sequences.
  - `zowe`: Mainframe dataset & USS files.
  - `lora`: Microservice log viewer.
  - `devutils`: Developer tools.
  - `settings`: Application themes and accent colors.
