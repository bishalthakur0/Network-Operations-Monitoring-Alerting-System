import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Host, NetworkMetric } from '../types';
import { 
    ResponsiveContainer, 
    LineChart, 
    Line, 
    AreaChart, 
    Area,
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    Legend 
} from 'recharts';
import { BarChart2, Server, Clock, Activity } from 'lucide-react';

const AnalyticsView = () => {
    const { apiFetch } = useAuth();
    const [hosts, setHosts] = useState<Host[]>([]);
    const [selectedHostId, setSelectedHostId] = useState('');
    const [timeframeHours, setTimeframeHours] = useState('24');
    const [metrics, setMetrics] = useState<NetworkMetric[]>([]);
    const [loadingMetrics, setLoadingMetrics] = useState(false);
    const [loadingHosts, setLoadingHosts] = useState(true);

    useEffect(() => {
        const fetchHosts = async () => {
            try {
                const res = await apiFetch('/api/hosts');
                const data = await res.json();
                setHosts(data);
                if (data.length > 0) {
                    setSelectedHostId(data[0].id.toString());
                }
            } catch (e) {
                console.error("Failed to load hosts", e);
            } finally {
                setLoadingHosts(false);
            }
        };
        fetchHosts();
    }, []);

    useEffect(() => {
        if (!selectedHostId) return;

        const fetchMetrics = async () => {
            setLoadingMetrics(true);
            try {
                const res = await apiFetch(`/api/metrics/hosts/${selectedHostId}?hours=${timeframeHours}`);
                const data = await res.json();
                setMetrics(data);
            } catch (e) {
                console.error("Failed to fetch host metrics logs", e);
            } finally {
                setLoadingMetrics(false);
            }
        };

        fetchMetrics();
    }, [selectedHostId, timeframeHours]);

    const activeHost = hosts.find(h => h.id.toString() === selectedHostId);

    const formatXAxis = (tickItem: string) => {
        try {
            const date = new Date(tickItem);
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            return tickItem;
        }
    };

    const formatTooltipDate = (value: any) => {
        try {
            return new Date(value).toLocaleString();
        } catch(e) {
            return value;
        }
    };

    if (loadingHosts) {
        return <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>Loading metrics catalog...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>Historical System Analytics</h2>
                    <p>Observe latency fluctuations, Jitter trends, and packet loss incidents</p>
                </div>
            </div>

            {/* Selectors */}
            <div className="glass-card" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Server size={18} color="var(--color-primary)" />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Target Host:</span>
                    <select
                        className="form-control"
                        style={{ width: '220px', padding: '6px 12px' }}
                        value={selectedHostId}
                        onChange={(e) => setSelectedHostId(e.target.value)}
                    >
                        {hosts.map(h => (
                            <option key={h.id} value={h.id}>{h.name} ({h.ipAddress})</option>
                        ))}
                    </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Clock size={18} color="var(--color-primary)" />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Time Scope:</span>
                    <select
                        className="form-control"
                        style={{ width: '150px', padding: '6px 12px' }}
                        value={timeframeHours}
                        onChange={(e) => setTimeframeHours(e.target.value)}
                    >
                        <option value="1">Last 1 Hour</option>
                        <option value="6">Last 6 Hours</option>
                        <option value="12">Last 12 Hours</option>
                        <option value="24">Last 24 Hours</option>
                    </select>
                </div>
            </div>

            {activeHost && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '28px' }}>
                    {/* Host Summary Details Card */}
                    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: 'fit-content' }}>
                        <h3 className="card-title" style={{ marginBottom: 0 }}>
                            <Activity size={18} color="var(--color-primary)" />
                            <span>Availability Index</span>
                        </h3>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'center', padding: '24px 0', borderBottom: '1px solid var(--border-light)' }}>
                            <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--color-success)', fontFamily: 'Outfit' }}>
                                {activeHost.uptimeMinutes + activeHost.downtimeMinutes > 0 
                                    ? ((activeHost.uptimeMinutes / (activeHost.uptimeMinutes + activeHost.downtimeMinutes)) * 100).toFixed(2)
                                    : '100.00'}%
                            </span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Overall Host availability</span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Status:</span>
                                <span className={`badge ${activeHost.status === 'ONLINE' ? 'badge-online' : 'badge-offline'}`}>
                                    {activeHost.status}
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>IP Address:</span>
                                <code style={{ fontSize: '0.85rem' }}>{activeHost.ipAddress}</code>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Environment:</span>
                                <span className="badge badge-environment">{activeHost.environment}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Checks Logged:</span>
                                <span style={{ fontWeight: 600 }}>{metrics.length} records</span>
                            </div>
                        </div>
                    </div>

                    {/* Chart Panels */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        {/* Latency Chart */}
                        <div className="glass-card">
                            <h3 className="card-title">
                                <BarChart2 size={18} color="var(--color-info)" />
                                <span>Network Latency Over Time (ms)</span>
                            </h3>
                            <div style={{ width: '100%', height: 260 }}>
                                {loadingMetrics ? (
                                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading metrics...</div>
                                ) : metrics.length === 0 ? (
                                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>No metrics data log.</div>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={metrics} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                            <XAxis 
                                                dataKey="timestamp" 
                                                tickFormatter={formatXAxis} 
                                                stroke="var(--text-muted)"
                                                fontSize={10}
                                            />
                                            <YAxis stroke="var(--text-muted)" fontSize={10} />
                                            <Tooltip 
                                                labelFormatter={formatTooltipDate}
                                                contentStyle={{ background: '#0f172a', border: '1px solid var(--border-light)', borderRadius: '8px', color: '#fff' }}
                                            />
                                            <Legend verticalAlign="top" height={36}/>
                                            <Line 
                                                type="monotone" 
                                                dataKey="latencyMs" 
                                                name="Latency (ms)" 
                                                stroke="var(--color-info)" 
                                                strokeWidth={2}
                                                dot={false}
                                                activeDot={{ r: 6 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>

                        {/* Packet Loss Chart */}
                        <div className="glass-card">
                            <h3 className="card-title">
                                <Activity size={18} color="var(--color-critical)" />
                                <span>Packet Loss Rate (%)</span>
                            </h3>
                            <div style={{ width: '100%', height: 200 }}>
                                {loadingMetrics ? (
                                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading metrics...</div>
                                ) : metrics.length === 0 ? (
                                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>No metrics data log.</div>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={metrics} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                            <XAxis 
                                                dataKey="timestamp" 
                                                tickFormatter={formatXAxis} 
                                                stroke="var(--text-muted)"
                                                fontSize={10}
                                            />
                                            <YAxis stroke="var(--text-muted)" fontSize={10} domain={[0, 100]} />
                                            <Tooltip 
                                                labelFormatter={formatTooltipDate}
                                                contentStyle={{ background: '#0f172a', border: '1px solid var(--border-light)', borderRadius: '8px', color: '#fff' }}
                                            />
                                            <Legend verticalAlign="top" height={36}/>
                                            <Area 
                                                type="monotone" 
                                                dataKey="packetLossPercent" 
                                                name="Packet Loss (%)" 
                                                stroke="var(--color-critical)" 
                                                fill="rgba(244, 63, 94, 0.1)"
                                                strokeWidth={1.5}
                                                dot={false}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AnalyticsView;
