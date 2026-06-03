import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Host } from '../types';
import { Server, Plus, Trash2, Edit2, Play, ShieldAlert } from 'lucide-react';

const HostsView = () => {
    const { apiFetch, user } = useAuth();
    const [hosts, setHosts] = useState<Host[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    
    // Form state
    const [name, setName] = useState('');
    const [ipAddress, setIpAddress] = useState('');
    const [environment, setEnvironment] = useState<'PRODUCTION' | 'STAGING' | 'DEVELOPMENT'>('PRODUCTION');
    const [monitorPing, setMonitorPing] = useState(true);
    const [monitorHttp, setMonitorHttp] = useState(false);
    const [httpPath, setHttpPath] = useState('');
    const [monitorSsh, setMonitorSsh] = useState(false);
    const [monitorDatabase, setMonitorDatabase] = useState(false);
    const [databasePort, setDatabasePort] = useState(5432);
    const [checkInterval, setCheckInterval] = useState(15);
    
    const [editingHostId, setEditingHostId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const isAdmin = user?.role === 'ROLE_ADMIN';

    const fetchHosts = async () => {
        setLoading(true);
        try {
            const res = await apiFetch('/api/hosts');
            const data = await res.json();
            setHosts(data);
        } catch (e) {
            console.error("Failed to load hosts", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHosts();
    }, []);

    const resetForm = () => {
        setName('');
        setIpAddress('');
        setEnvironment('PRODUCTION');
        setMonitorPing(true);
        setMonitorHttp(false);
        setHttpPath('');
        setMonitorSsh(false);
        setMonitorDatabase(false);
        setDatabasePort(5432);
        setCheckInterval(15);
        setEditingHostId(null);
        setShowForm(false);
        setError(null);
    };

    const handleAddOrUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const payload = {
            name,
            ipAddress,
            environment,
            monitorPing,
            monitorHttp,
            httpPath: monitorHttp ? httpPath : '',
            monitorSsh,
            monitorDatabase,
            databasePort: monitorDatabase ? Number(databasePort) : null,
            checkIntervalSeconds: Number(checkInterval)
        };

        try {
            let res;
            if (editingHostId) {
                res = await apiFetch(`/api/hosts/${editingHostId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
            } else {
                res = await apiFetch('/api/hosts', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
            }

            if (!res.ok) {
                throw new Error("Unable to save host configurations.");
            }

            fetchHosts();
            resetForm();
        } catch (err: any) {
            setError(err.message);
        }
    };

    const handleEdit = (host: Host) => {
        if (!isAdmin) return;
        setEditingHostId(host.id);
        setName(host.name);
        setIpAddress(host.ipAddress);
        setEnvironment(host.environment);
        setMonitorPing(host.monitorPing);
        setMonitorHttp(host.monitorHttp);
        setHttpPath(host.httpPath || '');
        setMonitorSsh(host.monitorSsh);
        setMonitorDatabase(host.monitorDatabase);
        setDatabasePort(host.databasePort || 5432);
        setCheckInterval(host.checkIntervalSeconds || 15);
        setShowForm(true);
    };

    const handleDelete = async (id: number) => {
        if (!isAdmin) return;
        if (!window.confirm("Are you sure you want to delete this host from NOMAS monitoring?")) return;
        try {
            const res = await apiFetch(`/api/hosts/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setHosts(prev => prev.filter(h => h.id !== id));
            }
        } catch (e) {
            console.error("Delete failed", e);
        }
    };

    const handleCheckNow = async (id: number) => {
        try {
            await apiFetch(`/api/hosts/${id}/check`, { method: 'POST' });
            alert("Monitoring scan initiated for host ID: " + id);
        } catch (e) {
            console.error("Manual scan failed", e);
        }
    };

    if (loading) {
        return <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>Loading monitored endpoints...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>Monitored Hosts & Services</h2>
                    <p>Configure servers, endpoints, and background check thresholds</p>
                </div>
                <div className="header-actions">
                    {isAdmin && (
                        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn btn-primary btn-sm">
                            <Plus size={16} />
                            <span>Add Host</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Form Panel */}
            {showForm && (
                <div className="glass-card">
                    <h3 className="card-title">
                        <Server size={18} color="var(--color-primary)" />
                        <span>{editingHostId ? 'Modify Endpoint Parameters' : 'Add New Host'}</span>
                    </h3>
                    {error && (
                        <div style={{ color: 'var(--color-critical)', fontSize: '0.85rem', marginBottom: '16px' }}>
                            Error: {error}
                        </div>
                    )}
                    <form onSubmit={handleAddOrUpdate}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Host Name</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. Production Load Balancer"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>IP Address / Domain</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="e.g. 192.168.1.10 or example.com"
                                    value={ipAddress}
                                    onChange={(e) => setIpAddress(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Environment</label>
                                <select 
                                    className="form-control" 
                                    value={environment}
                                    onChange={(e) => setEnvironment(e.target.value as any)}
                                >
                                    <option value="PRODUCTION">PRODUCTION</option>
                                    <option value="STAGING">STAGING</option>
                                    <option value="DEVELOPMENT">DEVELOPMENT</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Check Interval (seconds)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    value={checkInterval}
                                    onChange={(e) => setCheckInterval(Number(e.target.value))}
                                    min="10"
                                    required
                                />
                            </div>
                        </div>

                        <div style={{ 
                            background: 'rgba(255, 255, 255, 0.02)', 
                            border: '1px solid var(--border-light)', 
                            borderRadius: '10px', 
                            padding: '16px',
                            marginBottom: '20px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '14px'
                        }}>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Monitoring Scope</span>
                            
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px' }}>
                                <label className="checkbox-group">
                                    <input 
                                        type="checkbox" 
                                        checked={monitorPing}
                                        onChange={(e) => setMonitorPing(e.target.checked)}
                                    />
                                    <span>Monitor ICMP Ping</span>
                                </label>

                                <label className="checkbox-group">
                                    <input 
                                        type="checkbox" 
                                        checked={monitorHttp}
                                        onChange={(e) => setMonitorHttp(e.target.checked)}
                                    />
                                    <span>Monitor HTTP/HTTPS</span>
                                </label>

                                <label className="checkbox-group">
                                    <input 
                                        type="checkbox" 
                                        checked={monitorSsh}
                                        onChange={(e) => setMonitorSsh(e.target.checked)}
                                    />
                                    <span>Monitor SSH (Port 22)</span>
                                </label>

                                <label className="checkbox-group">
                                    <input 
                                        type="checkbox" 
                                        checked={monitorDatabase}
                                        onChange={(e) => setMonitorDatabase(e.target.checked)}
                                    />
                                    <span>Monitor Database Connection</span>
                                </label>
                            </div>

                            {monitorHttp && (
                                <div className="form-group" style={{ marginTop: '10px', marginBottom: 0 }}>
                                    <label>HTTP Check URL Path</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="e.g. http://192.168.1.10:80/health"
                                        value={httpPath}
                                        onChange={(e) => setHttpPath(e.target.value)}
                                        required={monitorHttp}
                                    />
                                </div>
                            )}

                            {monitorDatabase && (
                                <div className="form-group" style={{ marginTop: '10px', marginBottom: 0 }}>
                                    <label>Database Connection Port</label>
                                    <input
                                        type="number"
                                        className="form-control"
                                        placeholder="e.g. 5432 or 3306"
                                        value={databasePort}
                                        onChange={(e) => setDatabasePort(Number(e.target.value))}
                                        required={monitorDatabase}
                                    />
                                </div>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                            <button type="button" onClick={resetForm} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">
                                {editingHostId ? 'Apply Changes' : 'Register Host'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Hosts table */}
            <div className="glass-card">
                <div className="hosts-table-container">
                    <table className="nomas-table">
                        <thead>
                            <tr>
                                <th>Host Name</th>
                                <th>IP Address</th>
                                <th>Env</th>
                                <th>Uptime Status</th>
                                <th>Availability stats</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {hosts.map((host) => {
                                const uptimePercent = host.uptimeMinutes + host.downtimeMinutes > 0 
                                    ? ((host.uptimeMinutes / (host.uptimeMinutes + host.downtimeMinutes)) * 100).toFixed(2)
                                    : '100.00';

                                return (
                                    <tr key={host.id}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{host.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                                Check every {host.checkIntervalSeconds}s
                                            </div>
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
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>{uptimePercent}%</span>
                                                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                                                    {host.uptimeMinutes}m up / {host.downtimeMinutes}m down
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button 
                                                    onClick={() => handleCheckNow(host.id)} 
                                                    className="btn btn-secondary btn-sm"
                                                    title="Trigger instant monitoring scan"
                                                >
                                                    <Play size={12} />
                                                    <span>Scan</span>
                                                </button>

                                                {isAdmin && (
                                                    <>
                                                        <button 
                                                            onClick={() => handleEdit(host)} 
                                                            className="btn btn-secondary btn-sm"
                                                            title="Edit Configurations"
                                                        >
                                                            <Edit2 size={12} />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDelete(host.id)} 
                                                            className="btn btn-danger btn-sm"
                                                            title="Delete Host"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {!isAdmin && (
                    <div style={{ 
                        marginTop: '20px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '8px', 
                        fontSize: '0.8rem', 
                        color: 'var(--text-muted)',
                        padding: '12px',
                        background: 'rgba(255, 255, 255, 0.01)',
                        borderRadius: '8px',
                        border: '1px solid var(--border-light)'
                    }}>
                        <ShieldAlert size={14} color="var(--color-warning)" />
                        <span>You are logged in with **Operator** privileges. Host registration and edits require **Administrator** access.</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HostsView;
