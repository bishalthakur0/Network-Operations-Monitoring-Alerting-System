-- Seeding NOMAS Database (PostgreSQL)

-- 1. Insert Default Users (Passwords encrypted with BCrypt)
-- admin / admin123 -> $2a$10$R9h/lIPzNgaGgp1t4.2gEOmB4a5rN4U7k/T.y3r1W6F6J49c0wFJy (custom hash or default BCrypt)
-- For security configuration, we use standard BCrypt hashes. Let's insert hashes compatible with Spring Security
INSERT INTO users (username, password, role) VALUES 
('admin', '$2a$10$R9h/lIPzNgaGgp1t4.2gEOmB4a5rN4U7k/T.y3r1W6F6J49c0wFJy', 'ROLE_ADMIN'),
('operator', '$2a$10$R9h/lIPzNgaGgp1t4.2gEOmB4a5rN4U7k/T.y3r1W6F6J49c0wFJy', 'ROLE_OPERATOR');

-- 2. Insert Default Hosts
INSERT INTO hosts (name, ip_address, environment, status, check_interval_seconds, monitor_ping, monitor_http, http_path, monitor_ssh, monitor_database, database_port, uptime_minutes, downtime_minutes) VALUES
('Google Public DNS', '8.8.8.8', 'PRODUCTION', 'ONLINE', 15, TRUE, FALSE, NULL, FALSE, FALSE, NULL, 1440, 0),
('Cloudflare DNS', '1.1.1.1', 'PRODUCTION', 'ONLINE', 15, TRUE, FALSE, NULL, FALSE, FALSE, NULL, 1435, 5),
('Corporate Portal (HTTP)', '192.0.2.10', 'PRODUCTION', 'ONLINE', 15, TRUE, TRUE, 'https://httpbin.org/status/200', FALSE, FALSE, NULL, 1410, 30),
('Staging PostgreSQL DB', '192.0.2.11', 'STAGING', 'ONLINE', 15, TRUE, FALSE, NULL, FALSE, TRUE, 5432, 1438, 2),
('Legacy CentOS Server', '192.0.2.12', 'DEVELOPMENT', 'OFFLINE', 15, TRUE, FALSE, NULL, TRUE, FALSE, NULL, 1200, 240);
