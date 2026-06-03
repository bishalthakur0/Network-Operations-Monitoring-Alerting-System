# Network Operations Monitoring & Alerting System (NOMAS)

NOMAS is an enterprise-grade centralized infrastructure monitoring, observability, and auto-remediation platform designed for Network Operations Centers (NOC), Site Reliability Engineers (SRE), and Infrastructure Engineers. 

Inspired by industry standards like Google Cloud Monitoring, Datadog, and Grafana, NOMAS delivers real-time health tracking, automated incident alerts, and self-healing automation in a modern, high-fidelity NOC Console.

---

## 📸 Console Screenshots Gallery

Here is a visual walk-through of the NOMAS operations console (located in the `/screenshots` directory):

### 1. Live NOC Dashboard
*Datadog-style real-time status grids, active incident listings, and high-level system indicators.*
![Live NOC Dashboard](./screenshots/dashboard.png)

### 2. Infrastructure Registry & Host Status
*Environment tracking (Production, Staging, Dev), active agent metrics, and detailed probe stats.*
![Infrastructure Registry](./screenshots/hosts.png)

### 3. Active Incident Response Center
*SRE incident response tracking. Assign operators, modify statuses (INVESTIGATING, MITIGATED, RESOLVED), and append post-mortem logs.*
![Active Incident Response](./screenshots/incidents.png)

### 4. Self-Healing Automation Engine
*Audit logs of triggered self-healing scripts (e.g. `restart-nginx.sh`) alongside interactive manual execution shells.*
![Self-Healing Engine](./screenshots/diagnostics.png)

### 5. On-Demand Diagnostics Console
*Integrated shell tool to execute ICMP Ping sweeps, DNS record lookups, TCP Port scans, and routing Traceroute simulations directly from server nodes.*
![Diagnostics Terminal](./screenshots/alerts.png)

### 6. Time-Series Metrics Analytics
*Observable historical charts visualizing network latency (ms) and packet loss (%) over variable monitoring windows.*
![Metrics Analytics](./screenshots/analytics.png)

---

## 🏗️ Repository Directory Structure

The project is structured into modular components:

```
├── .github/workflows/      # CI/CD Workflows
│   └── ci-cd.yml          # GitHub Actions pipeline (builds backend/frontend, runs tests)
├── backend/                # Spring Boot 3 & Spring Security (JWT) Service
│   ├── src/main/java/     # Source Code (com.nomas)
│   │   ├── controller/    # REST Endpoints (Auth, Hosts, Incidents, Diagnostics, Automation)
│   │   ├── model/         # Database Entities (Host, Metric, Incident, AutomationLog)
│   │   ├── repository/    # Spring Data JPA Repository interfaces
│   │   ├── security/      # JWT filter, UserDetailsService, SecurityConfig
│   │   ├── service/       # Business Logic (Diagnostics, Automation, Monitoring Engine)
│   │   └── websocket/     # Spring WebSocket configuration & Event Broadcast broker
│   └── src/test/java/     # JUnit 5 & Mockito Unit/Integration Test Suites
├── database/               # PostgreSQL Database Scripts
│   ├── schema.sql         # SQL DDL representing relational schemas
│   └── seeds.sql          # Preloaded SRE metrics, hosts, and incident history
├── docs/                   # Architectural Documentation
│   ├── architecture.md    # Mermaid ER diagrams, Sequence diagrams, Systems architecture
│   └── deployment_guide.md# Manual deployment guidelines (systemd, system sizing, configs)
├── frontend/               # Vite + React + TypeScript + Vanilla CSS Frontend
│   ├── src/
│   │   ├── components/    # Reusable dashboard, incident, alerts, and diagnostics views
│   │   ├── context/       # Auth & WebSocket subscription state providers
│   │   └── types/         # Strict TypeScript definitions for NOMAS data models
├── docker-compose.yml      # Production stack orchestration file (Nginx, PostgreSQL, Spring Boot)
└── README.md               # Unified platform documentation
```

---

## ⚡ Key Technical Features

1. **ICMP Network & Port Probing Engine**: An automated backend scheduler executing periodic ICMP ping sweeps (monitoring latency/packet loss) and TCP socket connection scans (checking ports like SSH `22`, DB `5432`, Nginx `80`).
2. **On-Demand Diagnostics Shell**: Live operators can trigger server-side shell diagnostics (DNS resolution, Port Scanning, Ping sweeps, and Traceroute) and stream stdout output directly to the UI.
3. **Self-Healing Automation Core**: Integrates a rules engine that monitors critical outages. If a service goes offline, NOMAS automatically fires pre-configured remediation scripts (e.g. `restart-nginx.sh`, `clear-temp-files.sh`) and saves the shell standard output logs.
4. **Active SRE Incident Response**: Promotes alerts into incidents with status lifecycle tracking (`OPEN` ➡️ `INVESTIGATING` ➡️ `MITIGATED` ➡️ `RESOLVED`), owner assignments, and markdown-compatible post-mortem notes.
5. **Real-time Event Synchronization**: WebSockets broadcast metric updates, alerts, and incident actions globally across active operator dashboards instantly.
6. **JWT Security & Role-Based Access Control**:
   - `ROLE_ADMIN`: Full registry CRUD operations (registering, modifying, deleting hosts).
   - `ROLE_OPERATOR`: Incident status adjustments, note logging, and manual diagnostics/remediation triggers.

---

## 🛠️ Tech Stack & Requirements

- **Backend**: Java 17, Spring Boot 3.x, Spring Data JPA, Spring Security, Spring WebSocket.
- **Frontend**: React 18, Vite, TypeScript, Lucide Icons, Recharts (Responsive charts).
- **Database**: H2 (In-memory development mode out-of-the-box), PostgreSQL (Production target).
- **CI/CD & DevOps**: GitHub Actions, Docker, Docker Compose, Nginx.

---

## 🚀 Local Development Setup

### Prerequisites
* **Java Development Kit (JDK) 17** (or newer)
* **Maven** (3.8+)
* **Node.js** (v18+) and **npm**

### Step 1: Run the Backend Server (Default Dev H2 Profile)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Build and launch the Spring Boot server:
   ```bash
   mvn spring-boot:run
   ```
3. The server starts on **[http://localhost:8080](http://localhost:8080)**.
4. The database console (H2) is accessible at **[http://localhost:8080/h2-console](http://localhost:8080/h2-console)**:
   - **JDBC URL**: `jdbc:h2:file:./data/nomas_db`
   - **Username**: `sa`
   - **Password**: `password`

### Step 2: Launch the Frontend Development Server
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
4. Access the platform at **[http://localhost:5173](http://localhost:5173)**.

---

## 🔐 Portal Access Credentials

Log in to the dashboard using these seeded user credentials:

| Username | Password | Assigned Role | Permissions |
| :--- | :--- | :--- | :--- |
| **`admin`** | **`admin123`** | **Administrator** | Register hosts, edit parameters, execute sweeps, trigger automation, delete resources |
| **`operator`** | **`operator123`** | **Operator** | Monitor systems, assign incidents, add resolution logs, execute diagnostic console |

---

## 🐳 Docker Production Deployment

To launch the complete enterprise-grade system (PostgreSQL Database, Spring Boot API, and Vite React Frontend served via Nginx reverse proxy) in a single command, run the following at the root directory:

```bash
docker-compose up --build
```

- **Operations Dashboard**: [http://localhost:80](http://localhost:80)
- **Backend Swagger / Health Check**: [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)
- **PostgreSQL Database Engine**: Runs on port `5432` with preloaded SQL seed data.

---

## 🧪 Testing Suites

Run unit and mock integration tests across backend modules to verify system business logic:
```bash
cd backend
mvn test
```
All monitoring probes, self-healing automation sequences, and alerting thresholds are verified under JUnit 5 / Mockito suites.
