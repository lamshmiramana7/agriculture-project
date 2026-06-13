import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, Sprout, AlertCircle, X } from 'lucide-react';

const cropOptions = [
  'Wheat', 'Corn', 'Rice', 'Soybean', 'Barley', 'Oats', 'Cotton', 'Sugarcane',
  'Potato', 'Tomato', 'Canola', 'Sunflower', 'Sorghum', 'Peanuts', 'Lentils',
  'Chickpeas', 'Mustard', 'Banana', 'Apple', 'Grapes', 'Citrus', 'Coffee',
  'Tea', 'Olive', 'Cabbage'
];

function FieldManagement() {
  const { apiCall } = useAuth();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' or 'edit'
  const [activeFieldId, setActiveFieldId] = useState(null);
  
  // Form state
  const [name, setName] = useState('');
  const [cropType, setCropType] = useState('');
  const [customCrop, setCustomCrop] = useState('');
  const [area, setArea] = useState('');

  const loadFields = async () => {
    try {
      const data = await apiCall('/api/fields');
      setFields(data);
    } catch (err) {
      setError('Failed to fetch fields.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFields();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setActiveFieldId(null);
    setName('');
    setCropType('');
    setCustomCrop('');
    setArea('');
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (field) => {
    setModalMode('edit');
    setActiveFieldId(field.field_id);
    setName(field.name);
    if (cropOptions.includes(field.crop_type)) {
      setCropType(field.crop_type);
      setCustomCrop('');
    } else {
      setCropType('Other');
      setCustomCrop(field.crop_type);
    }
    setArea(field.area);
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name || !cropType || !area) {
      setError('Please fill out all fields.');
      return;
    }

    if (isNaN(parseFloat(area)) || parseFloat(area) <= 0) {
      setError('Area must be a valid positive number.');
      return;
    }

    try {
      const cropValue = cropType === 'Other' ? customCrop.trim() : cropType;
      if (!cropValue) {
        setError('Please choose or enter a valid crop type.');
        return;
      }

      if (modalMode === 'create') {
        await apiCall('/api/fields', {
          method: 'POST',
          body: JSON.stringify({ name, crop_type: cropValue, area })
        });
      } else {
        await apiCall(`/api/fields/${activeFieldId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, crop_type: cropValue, area })
        });
      }
      setIsModalOpen(false);
      loadFields();
    } catch (err) {
      setError(err.message || 'Operation failed.');
    }
  };

  const handleDelete = async (fieldId) => {
    if (!window.confirm('Are you sure you want to delete this field? This will unlink or remove its associated sensors.')) {
      return;
    }

    try {
      await apiCall(`/api/fields/${fieldId}`, {
        method: 'DELETE'
      });
      loadFields();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '30vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading fields configuration...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header toolbar */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-12px' }}>
        <button onClick={openCreateModal} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={16} />
          <span>Add New Field</span>
        </button>
      </div>

      {/* Main Grid display or empty state */}
      {fields.length === 0 ? (
        <div className="alert-empty glass-card" style={{ padding: '60px 20px', background: 'var(--surface)' }}>
          <Sprout size={48} style={{ marginBottom: '16px', color: 'var(--text-muted)' }} />
          <h3>No Fields Configured</h3>
          <p style={{ marginTop: '8px', maxWidth: '400px' }}>
            Get started by adding your first agricultural zone. Define your crops and acreage parameters.
          </p>
          <button onClick={openCreateModal} className="btn btn-primary" style={{ marginTop: '20px' }}>
            Add First Field
          </button>
        </div>
      ) : (
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Field Name</th>
                <th>Crop Type</th>
                <th>Area (Acres)</th>
                <th>Assigned Sensors</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {fields.map(field => (
                <tr key={field.field_id}>
                  <td style={{ fontWeight: '600' }}>{field.name}</td>
                  <td>{field.crop_type}</td>
                  <td>{parseFloat(field.area).toFixed(2)}</td>
                  <td>
                    {field.Sensors && field.Sensors.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {field.Sensors.map(s => (
                          <span key={s.sensor_id} style={{ fontSize: '11px', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '4px', fontWeight: '500' }}>
                            {s.type.replace('_', ' ')}: {s.sensor_id}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No sensors mapped</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        onClick={() => openEditModal(field)} 
                        className="btn btn-secondary" 
                        style={{ padding: '6px', borderRadius: '6px' }}
                        title="Edit Field"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={() => handleDelete(field.field_id)} 
                        className="btn btn-danger" 
                        style={{ padding: '6px', borderRadius: '6px' }}
                        title="Delete Field"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{modalMode === 'create' ? 'Register New Field' : 'Edit Field Parameters'}</h3>
              <button className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {error && (
                  <div className="alert alert-error" style={{ padding: '10px 14px', marginBottom: '16px' }}>
                    <AlertCircle size={15} />
                    <span>{error}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="field-name">Field Name / Zone</label>
                  <input
                    type="text"
                    id="field-name"
                    className="form-input"
                    placeholder="e.g. North Orchard"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="crop-type">Crop Type</label>
                  <select
                    id="crop-type"
                    className="form-input"
                    value={cropType}
                    onChange={(e) => setCropType(e.target.value)}
                    required
                  >
                    <option value="">Select crop type</option>
                    {cropOptions.map(crop => (
                      <option key={crop} value={crop}>{crop}</option>
                    ))}
                    <option value="Other">Other / Custom</option>
                  </select>
                </div>
                {cropType === 'Other' && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="custom-crop">Custom Crop Name</label>
                    <input
                      type="text"
                      id="custom-crop"
                      className="form-input"
                      placeholder="Type your crop name"
                      value={customCrop}
                      onChange={(e) => setCustomCrop(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label" htmlFor="field-area">Area (in Acres)</label>
                  <input
                    type="number"
                    step="0.01"
                    id="field-area"
                    className="form-input"
                    placeholder="e.g. 15.5"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'create' ? 'Save Field' : 'Apply Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default FieldManagement;
