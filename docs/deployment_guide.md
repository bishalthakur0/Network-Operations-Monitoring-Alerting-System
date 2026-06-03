# AWS EC2 Production Deployment Guide

This document describes how to deploy the Network Operations Monitoring & Alerting System (NOMAS) to a production AWS EC2 Linux server instance.

---

## 1. Prerequisites on EC2
Launch an AWS EC2 instance (e.g. t3.medium running Ubuntu 22.04 LTS) and configure security groups to allow traffic on:
- Port `22` (SSH access)
- Port `80` (HTTP web portal)
- Port `443` (HTTPS web portal, optional)

---

## 2. Docker Cluster Deployment (Recommended)
The simplest way to deploy NOMAS is via Docker Compose:

1. Install Docker and Docker Compose on Ubuntu:
   ```bash
   sudo apt update
   sudo apt install -y docker.io docker-compose
   sudo systemctl enable --now docker
   ```
2. Clone the repository to the EC2 server and navigate to the project root:
   ```bash
   git clone https://github.com/bishalthakur0/Network-Operations-Monitoring-Alerting-System.git
   cd Network-Operations-Monitoring-Alerting-System
   ```
3. Boot the PostgreSQL, backend API, and frontend Nginx servers:
   ```bash
   docker-compose up -d --build
   ```
4. Access NOMAS via the IP Address of your EC2 instance on Port 80: `http://<EC2-PUBLIC-IP>`

---

## 3. Manual Deployment (Host-Level)
If you prefer running services directly on the host rather than containerized:

### A. Database Tier (PostgreSQL)
1. Install PostgreSQL:
   ```bash
   sudo apt install -y postgresql postgresql-contrib
   sudo systemctl start postgresql
   ```
2. Create databases and configure credentials:
   ```bash
   sudo -i -u postgres psql
   # Inside psql prompt:
   CREATE DATABASE nomas_db;
   CREATE USER postgres WITH PASSWORD 'postgrespassword';
   GRANT ALL PRIVILEGES ON DATABASE nomas_db TO postgres;
   \q
   ```
3. Initialize tables using the schema and seed scripts:
   ```bash
   psql -h localhost -U postgres -d nomas_db -f database/schema.sql
   psql -h localhost -U postgres -d nomas_db -f database/seeds.sql
   ```

### B. Service Tier (Spring Boot Backend)
1. Install Java 17:
   ```bash
   sudo apt install -y openjdk-17-jdk
   ```
2. Compile and package the jar file:
   ```bash
   cd backend
   mvn clean package -DskipTests
   ```
3. Configure the PostgreSQL database profile by starting with:
   ```bash
   java -jar target/backend-0.0.1-SNAPSHOT.jar \
     --spring.profiles.active=postgres \
     --spring.datasource.url=jdbc:postgresql://localhost:5432/nomas_db \
     --spring.datasource.username=postgres \
     --spring.datasource.password=postgrespassword
   ```

### C. Client Tier (React Frontend + Nginx Web Server)
1. Install Node.js, npm, and Nginx:
   ```bash
   sudo apt install -y nodejs npm nginx
   ```
2. Compile Vite production assets:
   ```bash
   cd frontend
   npm install
   npm run build
   ```
3. Copy static files (`dist` folder) to Nginx web directory:
   ```bash
   sudo rm -rf /var/www/html/*
   sudo cp -r dist/* /var/www/html/
   ```
4. Configure Nginx reverse proxy by editing `/etc/nginx/sites-available/default`:
   ```nginx
   server {
       listen 80 default_server;
       server_name _;

       root /var/www/html;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       location /api {
           proxy_pass http://localhost:8080;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }

       location /ws {
           proxy_pass http://localhost:8080;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "Upgrade";
           proxy_set_header Host $host;
       }
   }
   ```
5. Test config and reload Nginx:
   ```bash
   sudo nginx -t
   sudo systemctl restart nginx
   ```
