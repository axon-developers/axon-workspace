# Axon - Modular Personal Developer & Financial Workspace

Axon is a single-executable personal workspace combining developer utilities, financial tracking, mainframe & cloud integrations, and task management.

---

## Workspace Modules

1. **Stocks Portfolio Tracker (`/api/stocks`)**:
   - Track stock buy/sell transactions.
   - Real-time stock portfolio holdings position and realized P&L calculations.
   - Enforces **30 trade per quarter per account limit** rule (supports multiple accounts).
2. **Cards Tracker (`/api/cards`)**: Credit card balances, due dates, and statement history.
3. **Task Planner (`/api/todo`)**: Task tracking with categories and priority.
4. **Notebook & Stickies (`/api/notes`)**: Notes and desktop stickies.
5. **World Clock (`/api/clock`)**: Timezone management.
6. **KubeMate (`/api/kube`)**: Kubernetes pod inspection and log view.
7. **JenX (`/api/jenx`)**: Jenkins jobs and multi-job sequence orchestrator.
8. **Zowe (`/api/zowe`)**: IBM Mainframe dataset, USS files, and job status.
9. **Lora Logs (`/api/lora`)**: Log tracing and microservice analysis.
10. **Dev Utils (`/api/devutils`)**: Formatter, base64, JSON tools.
11. **Settings (`/api/settings`)**: Theme mode and accent color customizer.

---

## Agent Instructions & Rules

> [!IMPORTANT]
> **Mandatory Rule for AI Agents**:
> Whenever a change is made to any backend Java or frontend React source files:
> 1. **Build**: Execute `mvn clean package` or `mvn compile` (which automatically triggers frontend `npm run build` and embeds assets into Spring Boot).
> 2. **Restart Server**: Restart the server (`java -jar target/axon.jar` or `mvn spring-boot:run`) to apply changes immediately.

---

## Build & Run

### 🚀 1-Click Launchers (Windows)
- **Direct Launch**: Double-click `run.bat` (launches `axon.jar` and opens `http://localhost:8080` in your browser)
- **Rebuild & Launch**: Double-click `build-and-run.bat` (runs `mvn clean package` and starts server)

### 💻 Manual CLI Commands
- **Full Package Build**: `mvn clean package`
- **Run Application**: `java -jar axon.jar`
- **Frontend Dev Server**: `cd frontend && npm run dev`

