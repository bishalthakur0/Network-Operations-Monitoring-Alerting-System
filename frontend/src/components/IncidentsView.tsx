import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { Incident } from '../types';
import { Activity, Edit2, AlertCircle, FileText, X, HelpCircle } from 'lucide-react';

const IncidentsView = () => {
    const { apiFetch } = useAuth();
    const { lastEvent } = useSocket();
    
    const [incidents, setIncidents] = useState<Incident[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
    
    // Modal Edit State
    const [status, setStatus] = useState('');
    const [rootCause, setRootCause] = useState('');
    const [resolutionNotes, setResolutionNotes] = useState('');
    const [saving, setSaving] = useState(false);

    // Filters
    const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'RESOLVED' | 'CLOSED'>('ALL');

    const fetchIncidents = async () => {
        setLoading(true);
        try {
            const res = await apiFetch('/api/incidents/history');
            const data = await res.json();
            setIncidents(data);
        } catch (e) {
            console.error("Failed to load incidents", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIncidents();
    }, []);

    // WebSocket updates
    useEffect(() => {
        if (!lastEvent) return;

        const { type, data } = lastEvent;

        if (type === 'INCIDENT_CREATED') {
            setIncidents(prev => {
                if (prev.some(i => i.id === data.id)) return prev;
                return [data, ...prev];
            });
        } else if (type === 'INCIDENT_UPDATED') {
            setIncidents(prev => {
                const idx = prev.findIndex(i => i.id === data.id);
                if (idx === -1) return [data, ...prev];
                const updated = [...prev];
                updated[idx] = data;
                return updated;
            });
            
            if (selectedIncident && selectedIncident.id === data.id) {
                setSelectedIncident(data);
                setStatus(data.status);
                setRootCause(data.rootCause || '');
                setResolutionNotes(data.resolutionNotes || '');
            }
        }
    }, [lastEvent]);

    const openEditModal = (incident: Incident) => {
        setSelectedIncident(incident);
        setStatus(incident.status);
        setRootCause(incident.rootCause || '');
        setResolutionNotes(incident.resolutionNotes || '');
    };

    const closeEditModal = () => {
        setSelectedIncident(null);
    };

    const handleSaveIncident = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedIncident) return;
        setSaving(true);
        try {
            const res = await apiFetch(`/api/incidents/${selectedIncident.id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    status,
                    rootCause,
                    resolutionNotes
                })
            });

            if (res.ok) {
                closeEditModal();
                fetchIncidents();
            }
        } catch (e) {
            console.error("Failed to update incident ticket", e);
        } finally {
            setSaving(false);
        }
    };

    const filteredIncidents = incidents.filter(inc => {
        if (filter === 'ALL') return true;
        if (filter === 'ACTIVE') return inc.status === 'OPEN' || inc.status === 'INVESTIGATING';
        return inc.status === filter;
    });

    if (loading) {
        return <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>Loading incidents board...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>Operational Incident Center</h2>
                    <p>Track, investigate, and close automated outage incidents</p>
                </div>
            </div>

            {/* Filter Tabs */}
            <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px' }}>
                {(['ALL', 'ACTIVE', 'RESOLVED', 'CLOSED'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setFilter(tab)}
                        className={`btn btn-secondary btn-sm ${filter === tab ? 'active' : ''}`}
                        style={{
                            background: filter === tab ? 'var(--color-primary-glow)' : 'transparent',
                            borderColor: filter === tab ? 'var(--color-primary)' : 'var(--border-light)'
                        }}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Incident Cards / List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {filteredIncidents.length === 0 ? (
                    <div className="glass-card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                        No incidents match the active filter.
                    </div>
                ) : (
                    filteredIncidents.map((incident) => (
                        <div key={incident.id} className="glass-card" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '16px',
                            borderLeft: `4px solid ${
                                incident.status === 'OPEN' ? 'var(--color-critical)' :
                                incident.status === 'INVESTIGATING' ? 'var(--color-warning)' :
                                incident.status === 'RESOLVED' ? 'var(--color-success)' :
                                'var(--text-muted)'
                            }`
                        }}>
                            {/* Incident Top Bar */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <h3 style={{ fontSize: '1.1rem' }}>INC-{incident.id}: {incident.host.name}</h3>
                                        <span className={`badge ${
                                            incident.status === 'OPEN' ? 'badge-offline' :
                                            incident.status === 'INVESTIGATING' ? 'badge-warning' :
                                            incident.status === 'RESOLVED' ? 'badge-online' :
                                            'badge-environment'
                                        }`}>
                                            {incident.status}
                                        </span>
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginTop: '6px' }}>
                                        Triggered: {new Date(incident.createdAt).toLocaleString()}
                                    </span>
                                </div>
                                <button onClick={() => openEditModal(incident)} className="btn btn-secondary btn-sm">
                                    <Edit2 size={12} />
                                    <span>Update Incident</span>
                                </button>
                            </div>

                            {/* Details Grid */}
                            <div style={{ 
                                display: 'grid', 
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                                gap: '16px',
                                background: 'rgba(0, 0, 0, 0.15)',
                                padding: '16px',
                                borderRadius: '10px',
                                border: '1px solid var(--border-light)'
                            }}>
                                <div>
                                    <div className="detail-label">Outage Trigger Alert</div>
                                    <div className="detail-value" style={{ color: 'var(--color-critical)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                                        <AlertCircle size={14} />
                                        <span>{incident.alert ? incident.alert.message : 'Downtime Sweep Failure'}</span>
                                    </div>
                                </div>
                                <div>
                                    <div className="detail-label">Root Cause Analysis</div>
                                    <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                                        <HelpCircle size={14} color="var(--text-secondary)" />
                                        <span>{incident.rootCause || 'Investigating...'}</span>
                                    </div>
                                </div>
                                <div style={{ gridColumn: 'span 2' }}>
                                    <div className="detail-label">Resolution & Troubleshooting Notes</div>
                                    <div className="detail-value" style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                        <FileText size={14} style={{ marginTop: '2px', flexShrink: 0 }} />
                                        <span style={{ whiteSpace: 'pre-wrap' }}>{incident.resolutionNotes || 'No notes logged yet.'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal for editing incidents */}
            {selectedIncident && (
                <div className="modal-overlay">
                    <div className="glass-card modal-content" style={{ padding: 0 }}>
                        <div className="modal-header">
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Activity size={18} color="var(--color-primary)" />
                                <span>Update Incident INC-{selectedIncident.id}</span>
                            </h3>
                            <button onClick={closeEditModal} className="btn-secondary" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: 'var(--text-secondary)' }}>
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSaveIncident}>
                            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div className="form-group">
                                    <label>Incident Lifecycle State</label>
                                    <select 
                                        className="form-control"
                                        value={status}
                                        onChange={(e) => setStatus(e.target.value)}
                                    >
                                        <option value="OPEN">OPEN (Awaiting Review)</option>
                                        <option value="INVESTIGATING">INVESTIGATING (Under Review)</option>
                                        <option value="RESOLVED">RESOLVED (Issues Addressed)</option>
                                        <option value="CLOSED">CLOSED (Archived)</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Root Cause Analysis</label>
                                    <input 
                                        type="text"
                                        className="form-control"
                                        placeholder="e.g. BGP Routing failure or Local storage full"
                                        value={rootCause}
                                        onChange={(e) => setRootCause(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Resolution & Operator Logs</label>
                                    <textarea 
                                        className="form-control"
                                        rows={4}
                                        placeholder="Enter troubleshooting steps taken and final action points..."
                                        value={resolutionNotes}
                                        onChange={(e) => setResolutionNotes(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" onClick={closeEditModal} className="btn btn-secondary">Discard</button>
                                <button type="submit" className="btn btn-primary" disabled={saving}>
                                    {saving ? 'Saving...' : 'Apply Updates'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default IncidentsView;
