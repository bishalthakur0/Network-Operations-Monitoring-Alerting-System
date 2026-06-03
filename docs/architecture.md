# NOMAS Architecture & Design Patterns

This document details the architectural layout, entity relations, and sequence transactions powering the Network Operations Monitoring & Alerting System (NOMAS).

---

## 1. System Components Diagram

The system follows a three-tier architecture:

```mermaid
graph TD
    subgraph Client Tier [Client Tier - React TS]
        UI[NOC Dashboard App]
        WS_Client[WebSocket Listener]
    end

    subgraph Service Tier [Service Tier - Spring Boot 3]
        Auth[Security & JWT Filter]
        Monitor[Monitoring Scheduler]
        AlertEng[Threshold & Alert Engine]
        IncidentEng[Incident Tracker]
        AutoEng[Auto Remediation Engine]
        Diag[Network Diagnostics console]
        WS_Handler[WebSocket Broker]
    end

    subgraph Database Tier [Database Tier - PostgreSQL]
        DB[(PostgreSQL Store)]
    end

    UI -->|REST Request| Auth
    Auth --> Diag
    Auth --> IncidentEng
    Auth --> AutoEng
    
    Monitor -->|ICMP/Socket Checks| AlertEng
    AlertEng -->|Create Alert| DB
    AlertEng -->|Auto Trigger| IncidentEng
    AlertEng -->|Auto Script| AutoEng
    
    AlertEng -.->|Push Update| WS_Handler
    IncidentEng -.->|Push Update| WS_Handler
    AutoEng -.->|Push Update| WS_Handler
    
    WS_Handler -.->|WebSocket Frames| WS_Client
    
    IncidentEng --> DB
    AutoEng --> DB
    Monitor -->|Write Metrics| DB
```

---

## 2. Entity Relationship Diagram (ERD)

Database tables are stored in PostgreSQL:

```mermaid
erDiagram
    hosts {
        int id PK
        varchar name
        varchar ip_address
        varchar environment
        varchar status
        int check_interval_seconds
        boolean monitor_ping
        boolean monitor_http
        varchar http_path
        boolean monitor_ssh
        boolean monitor_database
        int database_port
        bigint uptime_minutes
        bigint downtime_minutes
    }

    network_metrics {
        int id PK
        int host_id FK
        timestamp timestamp
        double latency_ms
        double packet_loss_percent
    }

    service_checks {
        int id PK
        int host_id FK
        varchar service_name
        boolean is_up
        double response_time_ms
        timestamp timestamp
    }

    alerts {
        int id PK
        int host_id FK
        varchar severity
        varchar message
        timestamp timestamp
        boolean is_resolved
        timestamp resolved_at
    }

    incidents {
        int id PK
        int host_id FK
        int alert_id FK
        varchar status
        varchar root_cause
        text resolution_notes
        timestamp created_at
        timestamp updated_at
    }

    automation_logs {
        int id PK
        int host_id FK
        varchar action_taken
        varchar status
        text output
        timestamp timestamp
    }

    users {
        int id PK
        varchar username
        varchar password
        varchar role
    }

    hosts ||--o{ network_metrics : "records"
    hosts ||--o{ service_checks : "probes"
    hosts ||--o{ alerts : "triggers"
    hosts ||--o{ incidents : "affects"
    hosts ||--o{ automation_logs : "remediates"
    alerts ||--o| incidents : "escalates"
```

---

## 3. Operations Alerting Sequence Diagram

This diagram displays the lifecycle of an outage event: from scheduled ping detection, alert triggering, auto-remediation, incident escalation, and real-time dashboard updates.

```mermaid
sequenceDiagram
    autonumber
    participant Target as Target Endpoint
    participant Engine as Monitoring Scheduler
    participant Alerts as Alert Engine
    participant Auto as Automation Engine
    participant Incidents as Incident Tracker
    participant WS as WebSocket Broker
    participant Web as Dashboard Client

    Note over Engine,Target: Every 15 seconds
    Engine->>Target: Probe host (ICMP Ping / Socket Test)
    Target-->>Engine: Timeout / Packet Loss detected
    Engine->>Alerts: triggerAlert(Host, "CRITICAL", Message)
    
    activate Alerts
    Note over Alerts: Prevent duplicates
    Alerts->>Alerts: Create Alert row
    
    Alerts->>Incidents: createIncident(Host, Alert)
    Incidents->>Incidents: Create Incident row (OPEN)
    Incidents-->>Alerts: Incident instance
    
    Alerts->>Auto: triggerRemediation(Host, Script)
    activate Auto
    Auto->>Auto: Log task (TRIGGERED)
    Auto-->>Alerts: Logs
    deactivate Auto

    Alerts->>WS: Broadcast ALERT & INCIDENT updates
    WS-->>Web: Push JSON frame updates (Reactive UI)
    deactivate Alerts

    Note over Auto: Async script executor
    Auto->>Target: Execute remediation action (SSH systemctl restart)
    Target-->>Auto: Command stdout logs
    Auto->>Auto: Log status (SUCCESS)
    Auto->>WS: Broadcast AUTOMATION status
    WS-->>Web: Live logs tail update
```
