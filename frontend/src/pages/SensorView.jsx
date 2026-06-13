import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Cpu, Plus, Trash2, Calendar, FileText, AlertCircle, X, CheckCircle } from 'lucide-react';

function SensorView() {
  const { apiCall } = useAuth();
  
  // Data lists
  const [sensors, setSensors] = useState([]);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Historical Log Data state
  const [selectedSensorId, setSelectedSensorId] = useState('');
  const [sensorHistory, setSensorHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(25);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sensorId, setSensorId] = useState('');
  const [sensorType, setSensorType] = useState('soil_moisture');
  const [fieldId, setFieldId] = useState('');

  const loadInitialData = async () => {
    try {
      const fieldData = await apiCall('/api/fields');
      setFields(fieldData);

      const sensorData = await apiCall('/api/sensors');
      setSensors(sensorData);

      if (sensorData.length > 0 && !selectedSensorId) {
        setSelectedSensorId(sensorData[0].sensor_id);
      }
    } catch (err) {
      console.error('Failed to load telemetry metadata:', err);
      setError('Failed to fetch sensor configuration.');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (id, limit) => {
    if (!id) return;
    setHistoryLoading(true);
    try {
      const data = await apiCall(`/api/sensor-data/${id}?limit=${limit}`);
      setSensorHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedSensorId) {
      loadHistory(selectedSensorId, historyLimit);
    }
  }, [selectedSensorId, historyLimit]);

  const openRegisterModal = () => {
    setSensorId('');
    setSensorType('soil_moisture');
    setFieldId(fields.length > 0 ? fields[0].field_id.toString() : '');
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!sensorId) {
      setError('Please provide a unique Sensor Hardware ID.');
      return;
    }

    try {
      await apiCall('/api/sensors', {
        method: 'POST',
        body: JSON.stringify({
          sensor_id: sensorId,
          type: sensorType,
          field_id: fieldId ? parseInt(fieldId) : null
        })
      });
      setIsModalOpen(false);
      loadInitialData();
    } catch (err) {
      setError(err.message || 'Failed to register sensor.');
    }
  };

  const handleDeleteSensor = async (id) => {
    if (!window.confirm(`Are you sure you want to remove sensor ${id}? This deletes historical logs.`)) {
      return;
    }

    try {
      await apiCall(`/api/sensors/${id}`, { method: 'DELETE' });
      // Reset selected sensor if deleted
      if (selectedSensorId === id) {
        setSelectedSensorId('');
        setSensorHistory([]);
      }
      loadInitialData();
    } catch (err) {
      alert(`Error deleting sensor: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '30vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Configuring sensor grids...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      
      {/* Top action header */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-12px' }}>
        <button onClick={openRegisterModal} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={16} />
          <span>Register Sensor Node</span>
        </button>
      </div>

      {/* Two Columns Layout */}
      <div className="dashboard-grid">
        
        {/* Left: Registered Sensors List */}
        <div className="dashboard-panel">
          <h3 className="panel-title">
            <Cpu size={20} style={{ color: 'var(--primary)' }} />
            <span>Connected Physical Hardware Nodes</span>
          </h3>

          {sensors.length === 0 ? (
            <div className="alert-empty">
              <Cpu size={36} style={{ marginBottom: '12px', opacity: 0.6 }} />
              <p>No IoT devices registered. Assign new nodes to your fields to collect microclimate metrics.</p>
            </div>
          ) : (
            <div className="data-table-container">
              <table className="data-table" style={{ fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th>Hardware ID</th>
                    <th>Type</th>
                    <th>Zone Field</th>
                    <th>Status</th>
                    <th>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {sensors.map(sensor => (
                    <tr key={sensor.sensor_id}>
                      <td style={{ fontWeight: '600' }}>{sensor.sensor_id}</td>
                      <td>
                        <span style={{ textTransform: 'capitalize' }}>
                          {sensor.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{sensor.Field?.name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                      <td>
                        <span className={`status-indicator ${sensor.status === 'active' ? 'active' : 'inactive'}`}>
                          {sensor.status === 'active' ? 'Active' : 'Offline'}
                        </span>
                      </td>
                      <td>
                        <button 
                          onClick={() => handleDeleteSensor(sensor.sensor_id)}
                          className="btn btn-danger" 
                          style={{ padding: '4px 6px', borderRadius: '4px' }}
                          title="Remove Sensor"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Telemetry Logs historical list */}
        <div className="dashboard-panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <FileText size={20} style={{ color: 'var(--primary)' }} />
              <span>Historical Sensor logs</span>
            </h3>
            
            {sensors.length > 0 && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <select 
                  value={selectedSensorId} 
                  onChange={(e) => setSelectedSensorId(e.target.value)}
                  className="table-select"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                >
                  {sensors.map(s => (
                    <option key={s.sensor_id} value={s.sensor_id}>
                      {s.sensor_id} ({s.type.split('_')[0]})
                    </option>
                  ))}
                </select>
                <select 
                  value={historyLimit} 
                  onChange={(e) => setHistoryLimit(parseInt(e.target.value))}
                  className="table-select"
                  style={{ padding: '6px 10px', fontSize: '12px' }}
                >
                  <option value={10}>10 logs</option>
                  <option value={25}>25 logs</option>
                  <option value={50}>50 logs</option>
                </select>
              </div>
            )}
          </div>

          {selectedSensorId ? (
            historyLoading ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Loading log feed...
              </div>
            ) : sensorHistory.length === 0 ? (
              <div className="alert-empty" style={{ padding: '30px 10px' }}>
                <p>No telemetry recorded yet for node {selectedSensorId}.</p>
                <p style={{ fontSize: '11px', marginTop: '6px' }}>Run the IoT simulator to trigger data points.</p>
              </div>
            ) : (
              <div className="data-table-container" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                <table className="data-table" style={{ fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th>Reading Value</th>
                      <th>Time Recorded</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensorHistory.map(h => (
                      <tr key={h.data_id}>
                        <td style={{ fontWeight: '600' }}>
                          {h.value.toFixed(2)}
                          {sensors.find(s => s.sensor_id === selectedSensorId)?.type === 'soil_moisture' && '%'}
                          {sensors.find(s => s.sensor_id === selectedSensorId)?.type === 'temperature' && '°C'}
                          {sensors.find(s => s.sensor_id === selectedSensorId)?.type === 'humidity' && '%'}
                          {sensors.find(s => s.sensor_id === selectedSensorId)?.type === 'ph_level' && ' pH'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                            <Calendar size={12} />
                            <span>{new Date(h.timestamp).toLocaleString()}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div className="alert-empty">
              <p>Register and select a hardware node to explore data telemetry.</p>
            </div>
          )}
        </div>

      </div>

      {/* Modal: Register Sensor Node */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Register IoT Sensor Node</h3>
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
                  <label className="form-label" htmlFor="sensor-id">Hardware node ID</label>
                  <input
                    type="text"
                    id="sensor-id"
                    className="form-input"
                    placeholder="e.g. SN-MOIST-001"
                    value={sensorId}
                    onChange={(e) => setSensorId(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="sensor-type">Sensor Type</label>
                  <select
                    id="sensor-type"
                    className="form-input table-select"
                    value={sensorType}
                    onChange={(e) => setSensorType(e.target.value)}
                  >
                    <option value="soil_moisture">Soil Moisture (%)</option>
                    <option value="temperature">Ambient Temperature (°C)</option>
                    <option value="humidity">Ambient Humidity (%)</option>
                    <option value="ph_level">Soil pH Level</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="field-mapping">Assign to Field Zone</label>
                  {fields.length === 0 ? (
                    <div style={{ fontSize: '13px', color: 'var(--danger)', fontWeight: '500' }}>
                      No fields available. Create a field first.
                    </div>
                  ) : (
                    <select
                      id="field-mapping"
                      className="form-input table-select"
                      value={fieldId}
                      onChange={(e) => setFieldId(e.target.value)}
                    >
                      <option value="">-- Leave Unassigned --</option>
                      {fields.map(f => (
                        <option key={f.field_id} value={f.field_id}>{f.name} ({f.crop_type})</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={fields.length === 0 && !fieldId}>
                  Save Sensor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default SensorView;
