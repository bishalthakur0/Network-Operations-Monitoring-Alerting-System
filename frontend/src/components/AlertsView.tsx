import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { Alert } from '../types';
import { CheckCircle } from 'lucide-react';

const AlertsView = () => {
    const { apiFetch } = useAuth();
    const { lastEvent } = useSocket();
    
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Filters
    const [severityFilter, setSeverityFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, ACTIVE, RESOLVED

    const fetchAlerts = async () => {
        setLoading(true);
        try {
            const res = await apiFetch('/api/alerts/history');
            const data = await res.json();
            setAlerts(data);
        } catch (e) {
            console.error("Failed to fetch alerts log", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    // WebSocket updates
    useEffect(() => {
        if (!lastEvent) return;

        const { type, data } = lastEvent;

        if (type === 'ALERT_TRIGGERED') {
            setAlerts(prev => {
                if (prev.some(a => a.id === data.id)) return prev;
                return [data, ...prev];
            });
        } else if (type === 'ALERT_RESOLVED') {
            setAlerts(prev => prev.map(a => a.id === data.id ? data : a));
        }
    }, [lastEvent]);

    const handleResolve = async (id: number) => {
        try {
            const res = await apiFetch(`/api/alerts/${id}/resolve`, { method: 'POST' });
            if (res.ok) {
                setAlerts(prev => prev.map(a => {
                    if (a.id === id) {
                        return { ...a, isResolved: true, resolvedAt: new Date().toISOString() };
                    }
                    return a;
                }));
            }
        } catch (e) {
            console.error("Failed to resolve alert", e);
        }
    };

    const filteredAlerts = alerts.filter(alert => {
        const matchesSeverity = severityFilter === 'ALL' || alert.severity === severityFilter;
        
        let matchesStatus = true;
        if (statusFilter === 'ACTIVE') matchesStatus = !alert.isResolved;
        if (statusFilter === 'RESOLVED') matchesStatus = alert.isResolved;
        
        return matchesSeverity && matchesStatus;
    });

    const getSeverityBadge = (severity: string) => {
        if (severity === 'CRITICAL') return <span className="badge badge-offline">CRITICAL</span>;
        if (severity === 'WARNING') return <span className="badge badge-warning">WARNING</span>;
        return <span className="badge badge-info">INFO</span>;
    };

    if (loading) {
        return <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>Loading system logs...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>System Alert Log Timeline</h2>
                    <p>Audit trail of all warnings, critical service failures, and resolution timestamps</p>
                </div>
            </div>

            {/* Filter Section */}
            <div className="glass-card" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Severity:</span>
                    <select 
                        className="form-control" 
                        style={{ width: '130px', padding: '6px 12px' }}
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                    >
                        <option value="ALL">ALL</option>
                        <option value="CRITICAL">CRITICAL</option>
                        <option value="WARNING">WARNING</option>
                        <option value="INFO">INFO</option>
                    </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Status:</span>
                    <select 
                        className="form-control" 
                        style={{ width: '130px', padding: '6px 12px' }}
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">ALL</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="RESOLVED">RESOLVED</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="glass-card">
                <div className="hosts-table-container">
                    <table className="nomas-table">
                        <thead>
                            <tr>
                                <th>Host Name</th>
                                <th>Severity</th>
                                <th>Alert Message</th>
                                <th>Triggered At</th>
                                <th>Status</th>
                                <th>Resolved At</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAlerts.length === 0 ? (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>
                                        No alerts found matching current filter scope.
                                    </td>
                                </tr>
                            ) : (
                                filteredAlerts.map((alert) => (
                                    <tr key={alert.id}>
                                        <td style={{ fontWeight: 600 }}>{alert.host.name}</td>
                                        <td>{getSeverityBadge(alert.severity)}</td>
                                        <td style={{ color: alert.isResolved ? 'var(--text-secondary)' : '#fff' }}>{alert.message}</td>
                                        <td style={{ fontSize: '0.8rem' }}>{new Date(alert.timestamp).toLocaleString()}</td>
                                        <td>
                                            <span className={`badge ${alert.isResolved ? 'badge-online' : 'badge-offline'}`}>
                                                {alert.isResolved ? 'RESOLVED' : 'ACTIVE'}
                                            </span>
                                        </td>
                                        <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                            {alert.resolvedAt ? new Date(alert.resolvedAt).toLocaleString() : '-'}
                                        </td>
                                        <td>
                                            {!alert.isResolved ? (
                                                <button 
                                                    onClick={() => handleResolve(alert.id)}
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ color: 'var(--color-success)', borderColor: 'var(--color-success-glow)' }}
                                                >
                                                    <CheckCircle size={12} style={{ marginRight: '4px' }} />
                                                    <span>Clear</span>
                                                </button>
                                            ) : (
                                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Cleared</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AlertsView;
