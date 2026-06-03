import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
    LayoutDashboard, 
    Server, 
    AlertTriangle, 
    Activity, 
    BarChart2, 
    Terminal,
    Cpu,
    LogOut
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
}

const Sidebar = ({ activeView, setActiveView }: SidebarProps) => {
    const { user, logout } = useAuth();

    const menuItems = [
        { id: 'dashboard', name: 'NOC Dashboard', icon: LayoutDashboard },
        { id: 'hosts', name: 'Monitored Hosts', icon: Server },
        { id: 'incidents', name: 'Incident Center', icon: Activity },
        { id: 'alerts', name: 'Alert Logs', icon: AlertTriangle },
        { id: 'analytics', name: 'Historical Trends', icon: BarChart2 },
        { id: 'diagnostics', name: 'Diagnostic Center', icon: Terminal },
        { id: 'automation', name: 'Remediation Logs', icon: Cpu }
    ];

    const getInitials = (name: string) => {
        if (!name) return 'U';
        return name.charAt(0).toUpperCase();
    };

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <Activity size={28} color="#6366f1" />
                <h1>NOMAS</h1>
            </div>

            <nav style={{ flex: 1 }}>
                <ul className="sidebar-menu">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <li key={item.id}>
                                <button
                                    onClick={() => setActiveView(item.id)}
                                    className={`sidebar-item btn-secondary ${activeView === item.id ? 'active' : ''}`}
                                    style={{
                                        width: '100%',
                                        background: 'transparent',
                                        border: 'none',
                                        textAlign: 'left',
                                        justifyContent: 'flex-start'
                                    }}
                                >
                                    <Icon size={20} />
                                    <span>{item.name}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <div className="sidebar-footer">
                {user && (
                    <div className="user-profile">
                        <div className="avatar">
                            {getInitials(user.username)}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ fontSize: '0.9rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {user.username}
                            </span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {user.role === 'ROLE_ADMIN' ? 'Administrator' : 'Operator'}
                            </span>
                        </div>
                    </div>
                )}
                
                <button
                    onClick={logout}
                    className="sidebar-item btn-secondary"
                    style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        textAlign: 'left',
                        justifyContent: 'flex-start',
                        color: 'var(--color-critical)'
                    }}
                >
                    <LogOut size={20} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
