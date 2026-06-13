import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { 
  LayoutDashboard, 
  Sprout, 
  Cpu, 
  User, 
  LogOut, 
  Sun, 
  Moon, 
  Menu
} from 'lucide-react';

// Import Pages (to be created next)
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import FieldManagement from './pages/FieldManagement';
import SensorView from './pages/SensorView';
import Profile from './pages/Profile';
import UserManagement from './pages/UserManagement';

function App() {
  const { token, user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // If not authenticated, show Auth Page (Login/Register)
  if (!token) {
    return <Auth />;
  }

  // View Switcher Router
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'fields':
        return <FieldManagement />;
      case 'sensors':
        return <SensorView />;
      case 'profile':
        return <Profile />;
      case 'users':
        return <UserManagement />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app-layout">
      {/* Sidebar Navigation */}
      <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Sprout size={24} />
            <span>TerraSmart</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          <div 
            className={`sidebar-link ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </div>

          <div 
            className={`sidebar-link ${activeTab === 'fields' ? 'active' : ''}`}
            onClick={() => setActiveTab('fields')}
          >
            <Sprout size={20} />
            <span>Field Management</span>
          </div>

          <div 
            className={`sidebar-link ${activeTab === 'sensors' ? 'active' : ''}`}
            onClick={() => setActiveTab('sensors')}
          >
            <Cpu size={20} />
            <span>Sensors & Data</span>
          </div>

          <div 
            className={`sidebar-link ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <User size={20} />
            <span>Profile Settings</span>
          </div>

          <div 
            className={`sidebar-link ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <User size={20} />
            <span>User Management</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="farmer-badge">
            <div className="farmer-avatar">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'F'}
            </div>
            <div className="farmer-info">
              <span className="farmer-name">{user?.name || 'Farmer'}</span>
              <span className="farmer-role">System Admin</span>
            </div>
          </div>
          
          <button onClick={logout} className="btn btn-secondary btn-block">
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        <header className="top-bar">
          <div className="page-title-group">
            <h1>
              {activeTab === 'dashboard' && 'Operations Dashboard'}
              {activeTab === 'fields' && 'Fields & Crop Layout'}
              {activeTab === 'sensors' && 'IoT Device Analytics'}
              {activeTab === 'profile' && 'Farmer Profile'}
              {activeTab === 'users' && 'User Directory'}
            </h1>
            <p>
              {activeTab === 'dashboard' && 'Real-time soil readings, active valves, and weather metrics.'}
              {activeTab === 'fields' && 'Configure and register your acreage, soil zones, and crops.'}
              {activeTab === 'sensors' && 'View connected sensors, trigger readings, and view historical telemetry.'}
              {activeTab === 'profile' && 'Manage registration data, contact phone numbers, and location details.'}
              {activeTab === 'users' && 'Add and manage registered farmers and system administrators.'}
            </p>
          </div>

          <div className="top-bar-actions">
            <button onClick={toggleTheme} className="theme-toggle" title="Toggle Light/Dark Theme">
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        {/* Dynamic page view render */}
        {renderActiveView()}
      </main>
    </div>
  );
}

export default App;
