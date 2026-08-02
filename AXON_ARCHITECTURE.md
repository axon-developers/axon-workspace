# Axon — AI Agent & Developer Architecture Specification

> **Target Audience**: AI Agents (Antigravity, GitHub Copilot, Gemini, Claude, GPT-4/ChatGPT, Cursor) and Human Software Developers.
> **Purpose**: Authoritative reference document describing Axon's system architecture, technical design, module directory structure, data persistence engine, API surfaces, and mandatory development protocols.

---

## 1. System Architecture Overview

**Axon** is an all-in-one local developer workstation and operational control center. It integrates DevOps infrastructure tools (Kubernetes, Jenkins, IBM Mainframe, EKS log analytics), API testing & load runner suites, financial trackers, notebook tools, and developer utilities into a unified, high-performance web workstation.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            REACT 18 FRONTEND (Vite)                         │
│  Tailwind CSS • React.lazy Code-Splitting • LocalStorage Caching • Lucide   │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ REST / HTTP (JSON)
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                        JAVA 21 SPRING BOOT BACKEND                          │
│  Tomcat Embedded • SslUtils Bypass • Dynamic ServerPortCustomizer • Jackson │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ File System I/O
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                    LOCAL JSON PERSISTENCE ENGINE (~/.axon/)                  │
│  StorageService.java • ~/.axon/<module>/<file>.json • ZIP Backup System     │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Core Technology Stack

| Tier | Technologies / Libraries | Key Characteristics |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons | Responsive fluid grid (15", 24", 48" ultra-wide), `React.lazy()` code-splitting |
| **Backend** | Java 21, Spring Boot 3.4.2, Embedded Tomcat | Single-JAR compilation, dynamic port customizer, Postman/Insomnia SSL bypass |
| **Persistence** | `StorageService.java` + Jackson ObjectMapper | Schema-less JSON storage under `~/.axon/<module>/`, zero external DB requirements |
| **Build & Deploy** | Maven (`pom.xml`), `frontend-maven-plugin` | Compiles Vite frontend into `target/classes/static/`, builds executable `axon.jar` |

---

## 2. Key Architectural Design Patterns

### A. Local-First & Zero-Database Architecture
- Axon requires **no external database** (no MySQL, PostgreSQL, or MongoDB).
- All workspace state (tasks, cards, stock trades, notes, clocks, service profiles, request sets) is saved to the local file system under `~/.axon/<module>/<filename>.json`.
- Uses `StorageService.java` for synchronized file reading, writing, and backup packaging.

### B. Single-JAR Executable Packaging
- The Maven build uses `com.github.eirslett:frontend-maven-plugin` to build the Vite React application.
- Vite build artifacts (`dist/`) are copied directly into `target/classes/static/`.
- Spring Boot packages everything into a single standalone executable JAR (`axon.jar`), served on `http://localhost:<port>/`.

### C. Zero-Flicker Theme & Accent Resolution (FOUC Prevention)
- Theme (`dark`, `light`, `system`) and accent colors (`purple`, `blue`, `teal`, `rose`, `amber`) are cached in `localStorage` (`axon_theme`, `axon_accent`, `axon_settings`).
- An inline `<script>` in `frontend/index.html` evaluates `localStorage` before React mounts and immediately sets `<html class="dark" data-accent="...">`, preventing any Flash of Unstyled Content (FOUC).
- `App.tsx` uses a dynamic `useEffect` to toggle `document.documentElement.classList` when switching themes.

### D. Route Code-Splitting with `React.lazy()` & `Suspense`
- Heavy modules (`KubeMate`, `JenX`, `Zowe`, `Lora`, `DevUtils`, `mReq`, `Stocks`, `Notes`, `Cards`, `WorldClock`, `Settings`, `Help`) are lazy-loaded.
- Initial JS bundle size is reduced by > 80% (~267 kB main bundle), delivering ultra-fast initial page loads.

### E. Flexible HTTP Server Port Resolution Order
Axon's HTTP server port is resolved dynamically at startup via `ServerPortCustomizer.java` in the following precedence order:
1. **CLI Flag**: `--server.port=9090` or `-Dserver.port=9090`
2. **Environment Variables**: `PORT=9090` or `SERVER_PORT=9090`
3. **Saved User UI Setting**: `serverPort` in `~/.axon/settings/settings.json`
4. **Default Fallback**: `8080`

### F. Postman / Insomnia SSL Certificate Bypass Engine (`SslUtils.java`)
- Handles self-signed SSL certificates, untrusted internal CAs, and hostname mismatches across HTTP clients (`java.net.http.HttpClient`, `HttpsURLConnection`).
- Supports per-request SSL bypass (in `mReq` and `DevUtils`) as well as application-wide global SSL bypass (`disableSslVerification` in Settings).

---

## 3. Directory Structure

```
axon/
├── src/main/java/com/axon/
│   ├── AxonApplication.java          # Spring Boot Main Entry Point
│   ├── config/
│   │   └── ServerPortCustomizer.java # Dynamic HTTP Server Port Resolver
│   ├── controller/                   # REST API Controllers
│   │   ├── CardsController.java
│   │   ├── DevUtilsController.java
│   │   ├── JenxController.java
│   │   ├── KubeMateController.java
│   │   ├── LoraController.java
│   │   ├── MReqController.java
│   │   ├── NotesController.java
│   │   ├── SettingsController.java
│   │   ├── StocksController.java
│   │   ├── TodoController.java
│   │   ├── WorldClockController.java
│   │   └── ZoweController.java
│   ├── model/                        # Data Models & POJOs
│   ├── service/                      # Core Business Logic & External Drivers
│   │   ├── StorageService.java       # Local File Persistence Engine
│   │   ├── KubeMateService.java
│   │   ├── JenxService.java
│   │   ├── ZoweService.java
│   │   └── LoraService.java
│   └── util/
│       └── SslUtils.java             # Central SSL/TLS Exception & Bypass Utility
├── src/main/resources/
│   ├── application.properties        # server.port=${PORT:${SERVER_PORT:8080}}
│   └── static/                       # Compiled React Assets (Generated during build)
├── frontend/
│   ├── index.html                    # Root HTML with Zero-Flicker Inline Theme Script
│   ├── src/
│   │   ├── App.tsx                   # Main Workstation Layout, Sidebar & Router
│   │   ├── main.tsx                  # React Entry Point
│   │   ├── components/               # Shared Components (CommandPalette, NotificationBell)
│   │   ├── lib/                      # API Fetch Wrapper & Context Providers
│   │   └── modules/                  # 13 Application Workstation Modules
│   │       ├── dashboard/
│   │       ├── todo/
│   │       ├── cards/
│   │       ├── stocks/
│   │       ├── notes/
│   │       ├── worldclock/
│   │       ├── kubemate/
│   │       ├── jenx/
│   │       ├── zowe/
│   │       ├── lora/
│   │       ├── devutils/
│   │       ├── mreq/
│   │       ├── help/
│   │       └── settings/
└── pom.xml                           # Single Maven POM for Frontend & Backend
```

---

## 4. Module System Overview

| Module ID | Module Name | Primary Responsibilities | Saved File Path |
| :--- | :--- | :--- | :--- |
| `dashboard` | **Dashboard** | Workspace health cards, quick navigation grid, system notifications, Command Palette (`Ctrl + K`). | `~/.axon/settings/` |
| `mreq` | **mReq Suite** | Parallel request suites, worker concurrency (1-50 threads), OAuth 2.0 injection, CSV batch testing, SSL bypass. | `~/.axon/mreq/` |
| `kubemate` | **KubeMate** | Kubernetes cluster safety mode (Read-Only vs Read-Write guard), resource tree explorer, live streaming pod logs, manifest editor. | `~/.axon/kubemate/` |
| `jenx` | **JenX** | Jenkins build runner, parameter builder, multi-job sequence pipeline orchestrator, live build console streamer. | `~/.axon/jenx/` |
| `zowe` | **Zowe Mainframe** | IBM z/OS dataset explorer (PDS/PS), USS file explorer, JCL job submission & spool log viewer. | `~/.axon/zowe/` |
| `lora` | **Lora Log Analytics** | EKS pod log streamer, regex alert rules editor, distributed trace explorer (`dd.trace-id`), log exporter (.JSON, .CSV, .LOG). | `~/.axon/lora/` |
| `devutils` | **DevUtils** | REST playground proxy, JSON/YAML converter, JWT decoder, SSL cert inspector, cURL converter, code snippet vault. | `~/.axon/devutils/` |
| `todo` | **Task Planner** | Task priority tags (P1-P4), due date tracking, category filtering, bulk task operations. | `~/.axon/todo/tasks.json` |
| `cards` | **Credit Cards** | 3D credit card visualizer, statement due date countdowns, payment logging, card limit tracking. | `~/.axon/cards/cards.json` |
| `stocks` | **Stocks Portfolio** | Buy/Sell trades logging, holdings positions, 30 trades/quarter account quota limit tracking, P&L charts. | `~/.axon/stocks/` |
| `notes` | **Notebook & Stickies** | Markdown notebook editor with live preview, draggable color-coded sticky notes scratchpad. | `~/.axon/notes/` |
| `worldclock` | **World Clock** | Multi-timezone live clocks (IST, EST, PST, GMT, SGT, JST), day/night indicators, time difference offsets. | `~/.axon/worldclock/` |
| `settings` | **Settings & Backup** | Theme mode selector, accent palette, server port input, SSL verification toggle, 1-click ZIP backup export/import. | `~/.axon/settings/settings.json` |
| `help` | **Help & Manual** | Interactive 5-subtab documentation reader for all 13 modules, deep search engine, direct module launcher buttons. | N/A |

---

## 5. StorageService API Usage Reference

When invoking `StorageService.java` from backend Java controllers or services:

```java
// MANDATORY 4-Parameter Signature for Reading Objects:
public <T> T readObject(String moduleName, String fileName, Class<T> clazz, T defaultValue);

// Example Usage in SettingsController:
Settings settings = storageService.readObject("settings", "settings.json", Settings.class, new Settings());

// Writing Objects:
public <T> void writeObject(String moduleName, String fileName, T data);
```

> ⚠️ **CRITICAL FOR AI AGENTS**: Omitting the 4th parameter (`defaultValue`) in `StorageService.readObject(...)` causes a Java generic compilation error. Always pass `new DefaultClass()` as the 4th parameter.

---

## 6. Mandatory AI Agent Rules & Protocols

When contributing code or modifying Axon:

1. **Mandatory Post-Modification Build & Server Restart Rule**:
   - After **ANY** frontend or backend code edit, always run `mvn clean package`.
   - Restart the server: Stop running process on target port, then execute `java -jar axon.jar` (or `java -jar target/axon.jar`).

2. **Responsive Fluid Container Guidelines**:
   - Outer page container wrappers MUST use `w-full space-y-6 pb-12` instead of restrictive width caps like `max-w-7xl`.
   - Layouts must scale gracefully across 15", 24" 1080p/4K, and 48" ultra-wide displays.
   - Individual visual cards (e.g. credit card visualizer) should maintain controlled aspect ratios using `w-full max-w-[480px] mx-auto`.

3. **Error Traceback Diagnostic Guideline**:
   - Never guess or mask errors. Always read raw error logs before diagnosing issues.
