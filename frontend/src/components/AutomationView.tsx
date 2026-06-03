import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { AutomationLog, Host } from '../types';
import { Cpu, Play, CheckCircle2, XCircle, Clock, Terminal } from 'lucide-react';

const AutomationView = () => {
    const { apiFetch } = useAuth();
    const { lastEvent } = useSocket();

    const [logs, setLogs] = useState<AutomationLog[]>([]);
    const [hosts, setHosts] = useState<Host[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Manual Trigger Form
    const [selectedHostId, setSelectedHostId] = useState('');
    const [selectedScript, setSelectedScript] = useState('restart-nginx');
    const [triggering, setTriggering] = useState(false);

    // Expanded log details tracker
    const [expandedLogId, setExpandedLogId] = useState<number | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const logsRes = await apiFetch('/api/automation/logs');
            const logsData = await logsRes.json();
            setLogs(logsData);

            const hostsRes = await apiFetch('/api/hosts');
            const hostsData = await hostsRes.json();
            setHosts(hostsData);
            if (hostsData.length > 0) {
                setSelectedHostId(hostsData[0].id.toString());
            }
        } catch (e) {
            console.error("Failed to load automation engine metrics", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Listen to WebSocket broadcasts
    useEffect(() => {
        if (!lastEvent) return;

        const { type, data } = lastEvent;

        if (type === 'AUTOMATION_LOGGED') {
            setLogs(prev => {
                const idx = prev.findIndex(l => l.id === data.id);
                if (idx === -1) return [data, ...prev];
                const updated = [...prev];
                updated[idx] = data;
                return updated;
            });
        }
    }, [lastEvent]);

    const handleTrigger = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedHostId) return;

        setTriggering(true);
        try {
            const res = await apiFetch(`/api/automation/trigger?hostId=${selectedHostId}&scriptName=${selectedScript}`, {
                method: 'POST'
            });
            if (res.ok) {
                const data = await res.json();
                setLogs(prev => [data, ...prev]);
                setExpandedLogId(data.id); // auto-expand active trigger
            }
        } catch (e) {
            console.error("Manual automation fire failed", e);
        } finally {
            setTriggering(false);
        }
    };

    const toggleExpand = (id: number) => {
        setExpandedLogId(prev => prev === id ? null : id);
    };

    const totalScripts = logs.length;
    const successfulScripts = logs.filter(l => l.status === 'SUCCESS').length;
    const failedScripts = logs.filter(l => l.status === 'FAILED').length;
    const runningScripts = totalScripts - successfulScripts - failedScripts;

    if (loading) {
        return <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>Loading automation catalog...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>Auto-Remediation & Automation Engine</h2>
                    <p>Audit trail of self-healing scripts triggered by critical service outages</p>
                </div>
            </div>

            {/* Quick Metrics */}
            <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                <div className="glass-card stat-card info" style={{ padding: '16px' }}>
                    <div className="stat-header" style={{ fontSize: '0.75rem' }}>Total Runs</div>
                    <div className="stat-value" style={{ fontSize: '1.5rem' }}>{totalScripts}</div>
                </div>
                <div className="glass-card stat-card success" style={{ padding: '16px' }}>
                    <div className="stat-header" style={{ fontSize: '0.75rem' }}>Successful</div>
                    <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--color-success)' }}>{successfulScripts}</div>
                </div>
                <div className="glass-card stat-card critical" style={{ padding: '16px' }}>
                    <div className="stat-header" style={{ fontSize: '0.75rem' }}>Failed</div>
                    <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--color-critical)' }}>{failedScripts}</div>
                </div>
                <div className="glass-card stat-card warning" style={{ padding: '16px' }}>
                    <div className="stat-header" style={{ fontSize: '0.75rem' }}>Active Triggers</div>
                    <div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--color-warning)' }}>{runningScripts}</div>
                </div>
            </div>

            <div className="section-grid">
                {/* Audit Trail List */}
                <div className="glass-card">
                    <h3 className="card-title">
                        <Clock size={18} color="var(--color-primary)" />
                        <span>Execution Logs</span>
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {logs.length === 0 ? (
                            <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '24px' }}>
                                No script executions recorded.
                            </div>
                        ) : (
                            logs.map((logItem) => (
                                <div key={logItem.id} style={{ 
                                    border: '1px solid var(--border-light)', 
                                    borderRadius: '10px',
                                    background: 'rgba(255, 255, 255, 0.01)',
                                    overflow: 'hidden'
                                }}>
                                    {/* Summary Bar */}
                                    <div 
                                        onClick={() => toggleExpand(logItem.id)}
                                        style={{ 
                                            padding: '16px', 
                                            display: 'flex', 
                                            justifyContent: 'space-between', 
                                            alignItems: 'center',
                                            cursor: 'pointer',
                                            transition: 'var(--transition-smooth)'
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            {logItem.status === 'SUCCESS' ? (
                                                <CheckCircle2 size={18} color="var(--color-success)" />
                                            ) : logItem.status === 'FAILED' ? (
                                                <XCircle size={18} color="var(--color-critical)" />
                                            ) : (
                                                <Cpu size={18} color="var(--color-warning)" className="animate-spin" />
                                            )}
                                            <div>
                                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{logItem.actionTaken}.sh</span>
                                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginLeft: '12px' }}>
                                                    Host: {logItem.host.name}
                                                </span>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                {new Date(logItem.timestamp).toLocaleString()}
                                            </span>
                                            <span className={`badge ${
                                                logItem.status === 'SUCCESS' ? 'badge-online' :
                                                logItem.status === 'FAILED' ? 'badge-offline' :
                                                'badge-warning'
                                            }`} style={{ fontSize: '0.65rem' }}>
                                                {logItem.status}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Collapsible output console */}
                                    {expandedLogId === logItem.id && (
                                        <div style={{ 
                                            background: '#020617', 
                                            borderTop: '1px solid var(--border-light)',
                                            padding: '16px', 
                                            fontFamily: 'monospace', 
                                            fontSize: '0.8rem', 
                                            color: '#e2e8f0',
                                            maxHeight: '240px',
                                            overflowY: 'auto',
                                            whiteSpace: 'pre-wrap'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-success)', marginBottom: '8px', fontSize: '0.75rem' }}>
                                                <Terminal size={12} />
                                                <span>standard-output-logs</span>
                                            </div>
                                            {logItem.output}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Manual Launcher Side Panel */}
                <div className="glass-card" style={{ height: 'fit-content' }}>
                    <h3 className="card-title">
                        <Cpu size={18} color="var(--color-primary)" />
                        <span>Manual Script Launcher</span>
                    </h3>
                    <form onSubmit={handleTrigger}>
                        <div className="form-group">
                            <label>Target Host</label>
                            <select 
                                className="form-control"
                                value={selectedHostId}
                                onChange={(e) => setSelectedHostId(e.target.value)}
                                disabled={triggering}
                            >
                                {hosts.map(h => (
                                    <option key={h.id} value={h.id}>{h.name} ({h.ipAddress})</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Remediation Workflow Script</label>
                            <select 
                                className="form-control"
                                value={selectedScript}
                                onChange={(e) => setSelectedScript(e.target.value)}
                                disabled={triggering}
                            >
                                <option value="restart-nginx">restart-nginx.sh</option>
                                <option value="restart-postgresql">restart-postgresql.sh</option>
                                <option value="clear-temp-files">clear-temp-files.sh</option>
                            </select>
                        </div>

                        <button 
                            type="submit" 
                            className="btn btn-primary" 
                            style={{ width: '100%', marginTop: '16px' }}
                            disabled={triggering || !selectedHostId}
                        >
                            <Play size={14} />
                            <span>{triggering ? 'Triggering...' : 'Trigger Script'}</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AutomationView;
