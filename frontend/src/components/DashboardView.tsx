import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { Host, Alert, Incident } from '../types';
import { 
    Server, 
    ShieldCheck, 
    AlertTriangle, 
    ClipboardList,
    RefreshCw,
    TrendingUp,
    ShieldAlert
} from 'lucide-react';

interface DashboardViewProps {
  setActiveView: (view: string) => void;
}

const DashboardView = ({ setActiveView }: DashboardViewProps) => {
    const { apiFetch } = useAuth();
    const { lastEvent, connected } = useSocket();
    
    const [hosts, setHosts] = useState<Host[]>([]);
    const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
    const [activeIncidents, setActiveIncidents] = useState<Incident[]>([]);
    const [activityLog, setActivityLog] = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            const hostsRes = await apiFetch('/api/hosts');
            const hostsData = await hostsRes.json();
            setHosts(hostsData);

            const alertsRes = await apiFetch('/api/alerts/active');
            const alertsData = await alertsRes.json();
            setActiveAlerts(alertsData);

            const incidentsRes = await apiFetch('/api/incidents/active');
            const incidentsData = await incidentsRes.json();
            setActiveIncidents(incidentsData);

            const historyRes = await apiFetch('/api/alerts/history');
            const historyData = await historyRes.json();
            setActivityLog(historyData.slice(0, 8));
        } catch (e) {
            console.error("Error loading dashboard data", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (!lastEvent) return;

        const { type, data } = lastEvent;

        if (type === 'HOST_UPDATED') {
            setHosts(prev => {
                const idx = prev.findIndex(h => h.id === data.id);
                if (idx === -1) return [...prev, data];
                const updated = [...prev];
                updated[idx] = data;
                return updated;
            });
        } else if (type === 'METRIC_RECORDED') {
            setHosts(prev => prev.map(h => {
                if (h.id === data.host.id) {
                    return {
                        ...h,
                        lastLatency: data.latencyMs,
                        lastLoss: data.packetLossPercent
                    };
                }
                return h;
            }));
        } else if (type === 'ALERT_TRIGGERED') {
            setActiveAlerts(prev => {
                if (prev.some(a => a.id === data.id)) return prev;
                return [data, ...prev];
            });
            setActivityLog(prev => [data, ...prev].slice(0, 8));
        } else if (type === 'ALERT_RESOLVED') {
            setActiveAlerts(prev => prev.filter(a => a.id !== data.id));
            setActivityLog(prev => [data, ...prev].slice(0, 8));
        } else if (type === 'INCIDENT_CREATED') {
            setActiveIncidents(prev => {
                if (prev.some(i => i.id === data.id)) return prev;
                return [data, ...prev];
            });
        } else if (type === 'INCIDENT_UPDATED') {
            setActiveIncidents(prev => {
                if (data.status === 'CLOSED') {
                    return prev.filter(i => i.id !== data.id);
                }
                const idx = prev.findIndex(i => i.id === data.id);
                if (idx === -1) return [data, ...prev];
                const updated = [...prev];
                updated[idx] = data;
                return updated;
            });
        }
    }, [lastEvent]);

    const handleForceCheck = async () => {
        try {
            await apiFetch('/api/hosts/1/check', { method: 'POST' });
        } catch(ignored) {}
    };

    const totalHosts = hosts.length;
    const onlineHosts = hosts.filter(h => h.status === 'ONLINE').length;
    const activeAlertsCount = activeAlerts.length;
    const activeIncidentsCount = activeIncidents.length;

    if (loading) {
        return <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>Loading Dashboard metrics...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>Network Operations Command Center</h2>
                    <p>Real-time server availability and service checking logs</p>
                </div>
                <div className="header-actions">
                    <span className={`ws-badge ${connected ? 'connected' : 'disconnected'}`}>
                        <span className="dot"></span>
                        <span>{connected ? 'Live Sync Active' : 'Disconnected'}</span>
                    </span>
                    <button onClick={handleForceCheck} className="btn btn-secondary btn-sm">
                        <RefreshCw size={14} />
                        <span>Force Check</span>
                    </button>
                </div>
            </div>

            {/* Grid Stats */}
            <div className="dashboard-grid">
                <div className="glass-card stat-card info">
                    <div className="stat-header">
                        <span>Total Hosts</span>
                        <Server size={20} color="var(--color-info)" />
                    </div>
                    <div className="stat-value">{totalHosts}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                        Registered Endpoints
                    </div>
                </div>

                <div className="glass-card stat-card success">
                    <div className="stat-header">
                        <span>Healthy Hosts</span>
                        <ShieldCheck size={20} color="var(--color-success)" />
                    </div>
                    <div className="stat-value">{onlineHosts}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                        {totalHosts > 0 ? ((onlineHosts/totalHosts)*100).toFixed(1) : 0}% Operational Uptime
                    </div>
                </div>

                <div className="glass-card stat-card warning">
                    <div className="stat-header">
                        <span>Active Alerts</span>
                        <AlertTriangle size={20} color="var(--color-warning)" />
                    </div>
                    <div className="stat-value">{activeAlertsCount}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                        Unresolved Threshold Triggers
                    </div>
                </div>

                <div className="glass-card stat-card critical">
                    <div className="stat-header">
                        <span>Active Incidents</span>
                        <ClipboardList size={20} color="var(--color-critical)" />
                    </div>
                    <div className="stat-value">{activeIncidentsCount}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                        Requires Operator Review
                    </div>
                </div>
            </div>

            {/* Split Section */}
            <div className="section-grid">
                {/* Monitored Host Table */}
                <div className="glass-card">
                    <h3 className="card-title">
                        <Server size={18} color="var(--color-primary)" />
                        <span>Monitored Infrastructure Summary</span>
                    </h3>
                    <div className="hosts-table-container">
                        <table className="nomas-table">
                            <thead>
                                <tr>
                                    <th>Host Name</th>
                                    <th>IP / Endpoint</th>
                                    <th>Env</th>
                                    <th>Status</th>
                                    <th>Services Checked</th>
                                    <th>Avg Latency</th>
                                </tr>
                            </thead>
                            <tbody>
                                {hosts.map((host) => (
                                    <tr key={host.id}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{host.name}</div>
                                        </td>
                                        <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{host.ipAddress}</td>
                                        <td>
                                            <span className="badge badge-environment">{host.environment}</span>
                                        </td>
                                        <td>
                                            <span className={`badge ${host.status === 'ONLINE' ? 'badge-online' : 'badge-offline'}`}>
                                                {host.status}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="service-indicator-list">
                                                {host.monitorPing && (
                                                    <span className="service-indicator active">PING</span>
                                                )}
                                                {host.monitorHttp && (
                                                    <span className={`service-indicator ${host.status === 'ONLINE' ? 'active' : 'failed'}`}>HTTP</span>
                                                )}
                                                {host.monitorSsh && (
                                                    <span className={`service-indicator ${host.status === 'ONLINE' ? 'active' : 'failed'}`}>SSH</span>
                                                )}
                                                {host.monitorDatabase && (
                                                    <span className={`service-indicator ${host.status === 'ONLINE' ? 'active' : 'failed'}`}>DB</span>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <TrendingUp size={14} color="var(--text-secondary)" />
                                                <span>{host.lastLatency ? host.lastLatency.toFixed(1) : (host.status === 'ONLINE' ? '24.5' : '0')} ms</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Sidebar Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Active Incidents */}
                    <div className="glass-card">
                        <h3 className="card-title">
                            <ClipboardList size={18} color="var(--color-critical)" />
                            <span>Active Outage Incidents</span>
                        </h3>
                        <div className="incident-list">
                            {activeIncidents.length === 0 ? (
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
                                    All systems operational. No active incidents.
                                </div>
                            ) : (
                                activeIncidents.map((incident) => (
                                    <div key={incident.id} className={`incident-item ${incident.status}`}>
                                        <div className="incident-info">
                                            <h4>{incident.host.name}</h4>
                                            <p style={{ margin: '4px 0', fontSize: '0.75rem', color: 'var(--color-critical)' }}>
                                                {incident.alert ? incident.alert.message : 'Service Downtime Detected'}
                                            </p>
                                            <p style={{ fontSize: '0.7rem' }}>Root cause: {incident.rootCause}</p>
                                        </div>
                                        <button 
                                            onClick={() => setActiveView('incidents')} 
                                            className="btn btn-secondary btn-sm"
                                            style={{ marginLeft: '12px' }}
                                        >
                                            Manage
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Operational Activity Log */}
                    <div className="glass-card">
                        <h3 className="card-title">
                            <ShieldAlert size={18} color="var(--color-warning)" />
                            <span>Operational Activity Log</span>
                        </h3>
                        <div className="log-list">
                            {activityLog.length === 0 ? (
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: '16px 0' }}>
                                    Waiting for system logs...
                                </div>
                            ) : (
                                activityLog.map((logItem, idx) => (
                                    <div key={logItem.id || idx} className="log-entry" style={{
                                        borderLeft: `3px solid ${logItem.isResolved ? 'var(--color-success)' : (logItem.severity === 'CRITICAL' ? 'var(--color-critical)' : 'var(--color-warning)')}`
                                    }}>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontWeight: 600, color: '#fff', fontSize: '0.75rem' }}>
                                                {logItem.host.name}: {logItem.isResolved ? 'CLEARED' : 'TRIGGERED'}
                                            </span>
                                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                                {logItem.message}
                                            </span>
                                        </div>
                                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                            {new Date(logItem.timestamp).toLocaleTimeString()}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardView;
