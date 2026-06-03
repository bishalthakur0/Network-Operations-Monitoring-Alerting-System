import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Sidebar from './components/Sidebar';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import HostsView from './components/HostsView';
import IncidentsView from './components/IncidentsView';
import AlertsView from './components/AlertsView';
import AnalyticsView from './components/AnalyticsView';
import DiagnosticsView from './components/DiagnosticsView';
import AutomationView from './components/AutomationView';

const NavigationContainer = () => {
    const { token } = useAuth();
    const [activeView, setActiveView] = useState('dashboard');

    if (!token) {
        return <LoginView />;
    }

    const renderActiveView = () => {
        switch (activeView) {
            case 'dashboard':
                return <DashboardView setActiveView={setActiveView} />;
            case 'hosts':
                return <HostsView />;
            case 'incidents':
                return <IncidentsView />;
            case 'alerts':
                return <AlertsView />;
            case 'analytics':
                return <AnalyticsView />;
            case 'diagnostics':
                return <DiagnosticsView />;
            case 'automation':
                return <AutomationView />;
            default:
                return <DashboardView setActiveView={setActiveView} />;
        }
    };

    return (
        <SocketProvider>
            <div className="app-container">
                <Sidebar activeView={activeView} setActiveView={setActiveView} />
                <main className="main-content">
                    {renderActiveView()}
                </main>
            </div>
        </SocketProvider>
    );
};

const App = () => {
    return (
        <AuthProvider>
            <NavigationContainer />
        </AuthProvider>
    );
};

export default App;
