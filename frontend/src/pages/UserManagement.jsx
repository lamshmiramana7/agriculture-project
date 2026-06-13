import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  UserPlus, 
  Trash2, 
  MapPin, 
  Phone, 
  Mail, 
  X, 
  Plus,
  Lock,
  Activity,
  AlertTriangle,
  Pencil
} from 'lucide-react';

function UserManagement() {
  const { apiCall, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [editUserId, setEditUserId] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load registered users
  const fetchUsers = async () => {
    try {
      const data = await apiCall('/api/auth/users');
      setUsers(data);
    } catch (err) {
      setError('Failed to load system users.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle manual creation
  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const payload = { name, email, phone, location };
      if (password) {
        payload.password = password;
      }

      if (modalMode === 'create') {
        await apiCall('/api/auth/users', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setSuccess(`User "${name}" has been registered successfully!`);
      } else {
        await apiCall(`/api/auth/users/${editUserId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        setSuccess(`User "${name}" has been updated successfully!`);
      }

      // Reset form
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setLocation('');
      setEditUserId(null);
      setModalMode('create');
      setShowAddModal(false);
      // Refresh list
      fetchUsers();
    } catch (err) {
      setError(err.message || (modalMode === 'create' ? 'Failed to register new user.' : 'Failed to update user.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Handle deletion
  const openEditUserModal = (user) => {
    setModalMode('edit');
    setEditUserId(user.farmer_id);
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setLocation(user.location);
    setPassword('');
    setError('');
    setSuccess('');
    setShowAddModal(true);
  };

  const handleDeleteUser = async (userId, userName) => {
    if (userId === currentUser.farmer_id) {
      alert("You cannot delete your own profile.");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete user "${userName}"? This will delete all of their fields and associated data.`)) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      await apiCall(`/api/auth/users/${userId}`, {
        method: 'DELETE'
      });
      setSuccess(`User "${userName}" has been deleted.`);
      fetchUsers();
    } catch (err) {
      setError(err.message || `Failed to delete user "${userName}".`);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', flexDirection: 'column', gap: '15px' }}>
        <Activity className="pulse" size={40} style={{ color: 'var(--primary)' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Loading system directory...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      
      {/* Top Banner and Action */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '-12px' }}>
        <h3 className="panel-title" style={{ fontSize: '20px' }}>
          <User size={24} style={{ color: 'var(--primary)' }} />
          <span>System Users</span>
        </h3>
        <button 
          onClick={() => {
            setModalMode('create');
            setEditUserId(null);
            setName('');
            setEmail('');
            setPassword('');
            setPhone('');
            setLocation('');
            setError('');
            setSuccess('');
            setShowAddModal(true);
          }} 
          className="btn btn-primary"
          style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', padding: '8px 16px' }}
        >
          <UserPlus size={16} />
          <span>Add User Manually</span>
        </button>
      </div>

      {/* Alerts */}
      {error && <div className="alert alert-error"><AlertTriangle size={18} /><span>{error}</span></div>}
      {success && <div className="alert alert-success"><span>🍀 {success}</span></div>}

      {/* Main Table Panel */}
      <div className="dashboard-panel">
        <h3 className="panel-title">
          <span>Registered Farmers Directory</span>
        </h3>
        
        {users.length === 0 ? (
          <div className="alert-empty">
            <User size={32} style={{ marginBottom: '12px', opacity: 0.6 }} />
            <p>No other farmers registered in the system.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="user-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '12px 16px' }}>Name</th>
                  <th style={{ padding: '12px 16px' }}>Email Address</th>
                  <th style={{ padding: '12px 16px' }}>Phone</th>
                  <th style={{ padding: '12px 16px' }}>Location</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.farmer_id} style={{ borderBottom: '1px solid var(--border)', verticalAlign: 'middle' }}>
                    <td style={{ padding: '16px', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="farmer-avatar" style={{ width: '32px', height: '32px', fontSize: '12px' }}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          {u.name}
                          {u.farmer_id === currentUser.farmer_id && (
                            <span style={{ fontSize: '10px', color: 'var(--primary)', backgroundColor: 'var(--primary-light)', padding: '2px 6px', borderRadius: '10px', marginLeft: '8px', fontWeight: 700 }}>
                              You
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Mail size={14} style={{ opacity: 0.6 }} />
                        <span>{u.email}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Phone size={14} style={{ opacity: 0.6 }} />
                        <span>{u.phone}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapPin size={14} style={{ opacity: 0.6 }} />
                        <span>{u.location}</span>
                      </div>
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <button 
                        onClick={() => openEditUserModal(u)}
                        className="btn btn-secondary"
                        style={{ 
                          padding: '6px 12px', 
                          fontSize: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: 'var(--text)',
                          cursor: 'pointer'
                        }}
                      >
                        <Pencil size={13} />
                        <span>Edit</span>
                      </button>
                      <button 
                        onClick={() => handleDeleteUser(u.farmer_id, u.name)}
                        className="btn btn-secondary"
                        disabled={u.farmer_id === currentUser.farmer_id}
                        style={{ 
                          padding: '6px 12px', 
                          fontSize: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: u.farmer_id === currentUser.farmer_id ? 'var(--text-muted)' : 'var(--danger)',
                          cursor: u.farmer_id === currentUser.farmer_id ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Registration Modal Overlay */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="auth-card" style={{ width: '100%', maxWidth: '500px', padding: '32px', position: 'relative' }}>
            <button 
              onClick={() => setShowAddModal(false)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-secondary)'
              }}
            >
              <X size={20} />
            </button>

            <div className="auth-logo" style={{ marginBottom: '12px', fontSize: '22px' }}>
              <UserPlus size={24} />
              <span>{modalMode === 'create' ? 'Create User Profile' : 'Update User Details'}</span>
            </div>
            <p className="auth-subtitle" style={{ marginBottom: '24px' }}>
              {modalMode === 'create'
                ? 'Add a new farmer account manually to the system.'
                : 'Edit the selected user record and save changes to the database.'}
            </p>

            <form onSubmit={handleAddUser}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="e.g. John Doe"
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder="e.g. johndoe@farm.com"
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  placeholder={modalMode === 'create' ? 'Create secure password' : 'Leave blank to keep current'}
                  required={modalMode === 'create'}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  placeholder="e.g. +1 555-0199"
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Farm Location / Region</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={location} 
                  onChange={(e) => setLocation(e.target.value)} 
                  placeholder="e.g. Nebraska, USA"
                  required 
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary btn-block"
                disabled={submitting}
                style={{ marginTop: '10px' }}
              >
                {submitting ? 'Creating profile...' : 'Register User'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default UserManagement;
