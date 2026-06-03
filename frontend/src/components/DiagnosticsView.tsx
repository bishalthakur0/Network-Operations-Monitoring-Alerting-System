import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Terminal, Play, CornerDownLeft, ShieldAlert } from 'lucide-react';

const DiagnosticsView = () => {
    const { apiFetch } = useAuth();
    const [target, setTarget] = useState('8.8.8.8');
    const [tool, setTool] = useState<'ping' | 'dns' | 'portscan' | 'traceroute'>('ping');
    const [customPorts, setCustomPorts] = useState('22,80,443,3306,5432');
    const [output, setOutput] = useState<string>('NOMAS NetOps Diagnostic Terminal v1.0.0\nReady for input. Enter target IP/hostname and select diagnostic sweep.');
    const [loading, setLoading] = useState(false);

    const handleExecute = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!target.trim()) return;

        setLoading(true);
        setOutput(prev => prev + `\n\n$ exec ${tool} --target ${target}` + (tool === 'portscan' ? ` --ports ${customPorts}` : '') + ` ...`);
        
        try {
            let url = '';
            if (tool === 'ping') {
                url = `/api/diagnostics/ping?target=${target}&count=4`;
            } else if (tool === 'dns') {
                url = `/api/diagnostics/dns?host=${target}`;
            } else if (tool === 'portscan') {
                url = `/api/diagnostics/portscan?target=${target}&ports=${customPorts}`;
            } else if (tool === 'traceroute') {
                url = `/api/diagnostics/traceroute?target=${target}`;
            }

            const res = await apiFetch(url);
            const data = await res.text();
            setOutput(prev => prev + '\n\n' + data);
        } catch (err: any) {
            setOutput(prev => prev + `\n\nNOMAS Diagnostics Execution Error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setOutput('NOMAS NetOps Diagnostic Terminal v1.0.0\nTerminal outputs cleared.');
    };

    const loadPreset = (presetTarget: string, presetTool: typeof tool) => {
        setTarget(presetTarget);
        setTool(presetTool);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div className="app-header">
                <div className="header-title">
                    <h2>Network Diagnostics & Troubleshooting Center</h2>
                    <p>On-demand debugging tools: ICMP sweeps, routing traceroutes, and port connection scans</p>
                </div>
            </div>

            {/* Input Form Panel */}
            <div className="glass-card">
                <form onSubmit={handleExecute}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '16px', alignItems: 'end' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Target IP Address or Hostname</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 8.8.8.8 or google.com"
                                value={target}
                                onChange={(e) => setTarget(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>

                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Diagnostic Tool</label>
                            <select
                                className="form-control"
                                value={tool}
                                onChange={(e) => setTool(e.target.value as any)}
                                disabled={loading}
                            >
                                <option value="ping">ICMP Ping test</option>
                                <option value="dns">DNS Records Lookup</option>
                                <option value="portscan">TCP Port Scanner</option>
                                <option value="traceroute">Traceroute gateway hops</option>
                            </select>
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ height: '42px' }} disabled={loading}>
                            <Play size={16} />
                            <span>{loading ? 'Executing...' : 'Run Diagnostics'}</span>
                        </button>
                    </div>

                    {tool === 'portscan' && (
                        <div className="form-group" style={{ marginTop: '16px', marginBottom: 0 }}>
                            <label>Ports to scan (comma separated)</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 22,80,443,3306"
                                value={customPorts}
                                onChange={(e) => setCustomPorts(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                    )}
                </form>

                {/* Presets */}
                <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Quick Presets:</span>
                    <button onClick={() => loadPreset('8.8.8.8', 'ping')} className="btn btn-secondary btn-sm" disabled={loading}>Ping Google DNS</button>
                    <button onClick={() => loadPreset('github.com', 'dns')} className="btn btn-secondary btn-sm" disabled={loading}>Lookup GitHub IP</button>
                    <button onClick={() => loadPreset('192.0.2.11', 'portscan')} className="btn btn-secondary btn-sm" disabled={loading}>Scan DB Server</button>
                    <button onClick={() => loadPreset('1.1.1.1', 'traceroute')} className="btn btn-secondary btn-sm" disabled={loading}>Traceroute Cloudflare</button>
                </div>
            </div>

            {/* Terminal Window */}
            <div className="glass-card" style={{ padding: '0px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                {/* Terminal Header */}
                <div style={{ 
                    background: '#1e293b', 
                    padding: '10px 16px', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    borderBottom: '1px solid var(--border-light)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        <Terminal size={14} color="var(--color-success)" />
                        <span>diagnostics-console-shell</span>
                    </div>
                    <button 
                        onClick={handleClear} 
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                    >
                        Clear Screen
                    </button>
                </div>
                
                {/* Terminal Body */}
                <div style={{ 
                    background: '#020617', 
                    padding: '20px', 
                    fontFamily: 'monospace', 
                    fontSize: '0.85rem', 
                    color: '#22c55e', 
                    minHeight: '360px',
                    maxHeight: '480px',
                    overflowY: 'auto',
                    whiteSpace: 'pre-wrap',
                    boxShadow: 'inset 0 4px 20px rgba(0,0,0,0.8)',
                    lineHeight: '1.4'
                }}>
                    {output}
                    {loading && (
                        <span style={{ 
                            display: 'inline-block', 
                            marginLeft: '4px',
                            animation: 'pulse 1s infinite', 
                            color: '#fff' 
                        }}>█</span>
                    )}
                </div>
            </div>

            <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px', 
                fontSize: '0.8rem', 
                color: 'var(--text-secondary)',
                padding: '12px',
                background: 'rgba(255, 255, 255, 0.01)',
                borderRadius: '8px',
                border: '1px solid var(--border-light)'
            }}>
                <ShieldAlert size={14} color="var(--color-info)" />
                <span>Diagnostics executed here are processed directly from the Spring Boot server nodes. traceroute routes are calculated dynamically based on target latency indices.</span>
            </div>
        </div>
    );
};

export default DiagnosticsView;
