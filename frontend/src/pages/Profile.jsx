import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, MapPin, Phone, Mail, Shield, AlertCircle, CheckCircle } from 'lucide-react';

function Profile() {
  const { user, apiCall, refreshProfile } = useAuth();
  
  // Profile update form state
  const [name, setName] = useState(user?.name || '');
  const [location, setLocation] = useState(user?.location || '');
  const [phone, setPhone] = useState(user?.phone || '');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Sync state if user context updates
  useEffect(() => {
    if (user) {
      setName(user.name);
      setLocation(user.location);
      setPhone(user.phone);
    }
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!name || !location || !phone) {
      setError('All profile fields are required.');
      setLoading(false);
      return;
    }

    try {
      // Note: we can write a backend route or update profile using custom call. Let's write an update endpoint or update the model
      // Wait, is there a route for PUT /api/auth/profile? Let's check our auth router.
      // Ah, our auth router currently only has POST /register, POST /login, and GET /profile.
      // Let's add PUT /profile to auth routes so this edit works perfectly! We'll write the API handler for profile updates.
      // Let's make the API call first and then modify the backend code to support it!
      await apiCall('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, location, phone })
      });
      
      setSuccess('Profile updated successfully.');
      await refreshProfile();
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
      
      {/* Left Column: Edit Details Form */}
      <div className="dashboard-panel">
        <h3 className="panel-title">
          <User size={20} style={{ color: 'var(--primary)' }} />
          <span>Edit Farmer Profile</span>
        </h3>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle size={15} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Farm/Office Location</label>
            <input
              type="text"
              className="form-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contact Phone</label>
            <input
              type="tel"
              className="form-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading}
            style={{ alignSelf: 'flex-start', marginTop: '12px' }}
          >
            {loading ? 'Saving Changes...' : 'Update Details'}
          </button>
        </form>
      </div>

      {/* Right Column: Account Meta Details Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="dashboard-panel">
          <h3 className="panel-title">
            <Shield size={20} style={{ color: 'var(--accent)' }} />
            <span>Identity Details</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ color: 'var(--text-secondary)' }}><Mail size={16} /></div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Registered Email</div>
                <div style={{ fontSize: '14px', fontWeight: '600' }}>{user?.email}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ color: 'var(--text-secondary)' }}><MapPin size={16} /></div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Farm Location</div>
                <div style={{ fontSize: '14px', fontWeight: '600' }}>{user?.location || 'Not Specified'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ color: 'var(--text-secondary)' }}><Phone size={16} /></div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Primary Contact</div>
                <div style={{ fontSize: '14px', fontWeight: '600' }}>{user?.phone || 'Not Specified'}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-panel" style={{ backgroundColor: 'var(--primary-light)', borderColor: 'rgba(34, 197, 94, 0.2)' }}>
          <h3 className="panel-title" style={{ color: 'var(--primary)' }}>
            🌱 Quick Agriculture Metrics
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px' }}>
            TerraSmart is currently operating on a local database node. Your microclimate thresholds are synced to the automated irrigation system.
          </p>
          <div style={{ fontSize: '12px', fontWeight: '700', marginTop: '12px', color: 'var(--primary)' }}>
            Threshold Guidelines:
          </div>
          <ul style={{ fontSize: '12px', paddingLeft: '16px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <li>Soil Moisture &lt; 30% triggers Irrigation valve ON automatically.</li>
            <li>Soil Moisture &ge; 60% shuts off Irrigation valve.</li>
            <li>Air Temperature &gt; 40°C triggers high temperature warning flags.</li>
          </ul>
        </div>
      </div>

    </div>
  );
}

export default Profile;
