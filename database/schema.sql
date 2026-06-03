-- NOMAS Database Schema (PostgreSQL)

-- Drop tables if they exist
DROP TABLE IF EXISTS automation_logs CASCADE;
DROP TABLE IF EXISTS incidents CASCADE;
DROP TABLE IF EXISTS alerts CASCADE;
DROP TABLE IF EXISTS service_checks CASCADE;
DROP TABLE IF EXISTS network_metrics CASCADE;
DROP TABLE IF EXISTS hosts CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL
);

-- 2. Hosts Table
CREATE TABLE hosts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    ip_address VARCHAR(100) NOT NULL,
    environment VARCHAR(50) NOT NULL, -- PRODUCTION, STAGING, DEVELOPMENT
    status VARCHAR(50) NOT NULL, -- ONLINE, OFFLINE
    check_interval_seconds INTEGER DEFAULT 15,
    monitor_ping BOOLEAN DEFAULT TRUE,
    monitor_http BOOLEAN DEFAULT FALSE,
    http_path VARCHAR(255),
    monitor_ssh BOOLEAN DEFAULT FALSE,
    monitor_database BOOLEAN DEFAULT FALSE,
    database_port INTEGER DEFAULT 5432,
    uptime_minutes BIGINT DEFAULT 0,
    downtime_minutes BIGINT DEFAULT 0
);

-- 3. Network Metrics Table (Latency / Packet Loss)
CREATE TABLE network_metrics (
    id SERIAL PRIMARY KEY,
    host_id INTEGER NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
    timestamp TIMESTAMP NOT NULL,
    latency_ms DOUBLE PRECISION NOT NULL,
    packet_loss_percent DOUBLE PRECISION NOT NULL
);

CREATE INDEX idx_metrics_host_time ON network_metrics(host_id, timestamp);

-- 4. Service Checks Table
CREATE TABLE service_checks (
    id SERIAL PRIMARY KEY,
    host_id INTEGER NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
    service_name VARCHAR(50) NOT NULL, -- HTTP, SSH, DATABASE, TCP
    is_up BOOLEAN NOT NULL,
    response_time_ms DOUBLE PRECISION NOT NULL,
    timestamp TIMESTAMP NOT NULL
);

CREATE INDEX idx_checks_host_time ON service_checks(host_id, timestamp);

-- 5. Alerts Table
CREATE TABLE alerts (
    id SERIAL PRIMARY KEY,
    host_id INTEGER NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
    severity VARCHAR(50) NOT NULL, -- INFO, WARNING, CRITICAL
    message VARCHAR(255) NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP
);

CREATE INDEX idx_alerts_resolved ON alerts(is_resolved);

-- 6. Incidents Table
CREATE TABLE incidents (
    id SERIAL PRIMARY KEY,
    host_id INTEGER NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
    alert_id INTEGER REFERENCES alerts(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL, -- OPEN, INVESTIGATING, RESOLVED, CLOSED
    root_cause VARCHAR(255),
    resolution_notes TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- 7. Automation & Remediation Logs Table
CREATE TABLE automation_logs (
    id SERIAL PRIMARY KEY,
    host_id INTEGER NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
    action_taken VARCHAR(255) NOT NULL, -- Restart Service, Clear Cache, etc.
    status VARCHAR(50) NOT NULL, -- TRIGGERED, SUCCESS, FAILED
    output TEXT,
    timestamp TIMESTAMP NOT NULL
);
