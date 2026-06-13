import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Sprout, 
  Cpu, 
  TrendingDown, 
  Thermometer, 
  Droplet, 
  Wind, 
  Sun, 
  AlertTriangle, 
  Activity, 
  Play, 
  Square,
  RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';

function Dashboard() {
  const { apiCall } = useAuth();
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSensorForChart, setSelectedSensorForChart] = useState('');
  const [chartData, setChartData] = useState([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [weather, setWeather] = useState({
    temperature: 31,
    humidity: 45,
    wind_speed: 12,
    condition: 'Sunny',
    source: 'Open-Meteo',
    updated_at: null
  });
  const [weatherLoading, setWeatherLoading] = useState(true);

  const weatherCodeLabels = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Foggy',
    51: 'Light drizzle',
    61: 'Rain shower',
    71: 'Snow shower',
    80: 'Rain showers',
    95: 'Thunderstorm'
  };

  const fetchWeather = async () => {
    setWeatherLoading(true);
    try {
      const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=20.0&longitude=78.0&current_weather=true&hourly=relativehumidity_2m&timezone=auto');
      const data = await response.json();
      const current = data.current_weather;
      const humidityTimes = data.hourly?.time || [];
      const humidityValues = data.hourly?.relativehumidity_2m || [];
      let humidityValue = 45;
      if (current && humidityTimes.length && humidityValues.length) {
        const index = humidityTimes.indexOf(current.time);
        humidityValue = index >= 0 ? humidityValues[index] : humidityValues[0];
      }
      setWeather({
        temperature: current?.temperature ?? 31,
        wind_speed: current?.windspeed ?? 12,
        humidity: humidityValue ?? 45,
        condition: weatherCodeLabels[current?.weathercode] || 'Stable day',
        source: 'Open-Meteo',
        updated_at: current?.time ? new Date(current.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null
      });
    } catch (error) {
      console.error('Weather fetch failed:', error);
    } finally {
      setWeatherLoading(false);
    }
  };

  // Load Dashboard Data
  const loadDashboardData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const summaryData = await apiCall('/api/dashboard-summary');
      setSummary(summaryData);

      const alertsData = await apiCall('/api/alerts');
      setAlerts(alertsData);

      // Auto-select first active sensor for the chart if none selected
      if (!selectedSensorForChart && summaryData.fields) {
        // Find first active sensor
        for (const field of summaryData.fields) {
          if (field.sensors && field.sensors.length > 0) {
            setSelectedSensorForChart(field.sensors[0].sensor_id);
            break;
          }
        }
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load Chart Data
  const loadChartData = async (sensorId) => {
    if (!sensorId) return;
    setChartLoading(true);
    try {
      const data = await apiCall(`/api/sensor-data/${sensorId}?limit=15`);
      
      // Format timestamp for chart label (e.g. "15:32")
      const formatted = data.map(pt => ({
        time: new Date(pt.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        value: pt.value
      }));
      setChartData(formatted);
    } catch (err) {
      console.error('Failed to fetch chart history:', err);
    } finally {
      setChartLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    fetchWeather();
    // Refresh dashboard every 10 seconds
    const interval = setInterval(() => {
      loadDashboardData();
    }, 10000);
    const weatherInterval = setInterval(() => {
      fetchWeather();
    }, 60000);
    return () => {
      clearInterval(interval);
      clearInterval(weatherInterval);
    };
  }, []);

  useEffect(() => {
    if (selectedSensorForChart) {
      loadChartData(selectedSensorForChart);
    }
  }, [selectedSensorForChart]);

  // Handle Manual Irrigation Toggle
  const handleToggleIrrigation = async (fieldId, currentStatus) => {
    const newStatus = currentStatus === 'ON' ? 'OFF' : 'ON';
    try {
      await apiCall('/api/irrigation/toggle', {
        method: 'POST',
        body: JSON.stringify({ field_id: fieldId, status: newStatus })
      });
      // Refresh dashboard summary immediately
      loadDashboardData();
    } catch (err) {
      alert(`Error toggling irrigation: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', flexDirection: 'column', gap: '15px' }}>
        <Activity className="pulse" size={40} style={{ color: 'var(--primary)' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Gathering telemetry and syncing models...</p>
      </div>
    );
  }

  // Get active fields with sensors
  const rawFields = summary?.fields || [];
  const fields = rawFields.filter(field => {
    const nameMatch = field.name.toLowerCase().includes(searchQuery.toLowerCase());
    const cropMatch = field.crop_type.toLowerCase().includes(searchQuery.toLowerCase());
    if (!nameMatch && !cropMatch) return false;

    if (statusFilter === 'on') {
      return field.irrigation_status === 'ON';
    } else if (statusFilter === 'off') {
      return field.irrigation_status === 'OFF';
    } else if (statusFilter === 'warning') {
      const isLowMoist = field.readings.soil_moisture !== null && field.readings.soil_moisture < 30.0;
      const isHighTemp = field.readings.temperature !== null && field.readings.temperature > 40.0;
      const isAcidicOrAlkaline = field.readings.ph_level !== null && (field.readings.ph_level < 5.5 || field.readings.ph_level > 7.5);
      return isLowMoist || isHighTemp || isAcidicOrAlkaline;
    }
    return true;
  });
  const totalArea = summary?.total_area || 0;
  const activeSensors = summary?.active_sensors || 0;

  // Selected sensor details for chart header
  const getSelectedSensorMeta = () => {
    if (!summary?.fields) return null;
    for (const f of summary.fields) {
      const found = f.sensors.find(s => s.sensor_id === selectedSensorForChart);
      if (found) {
        return {
          field_name: f.name,
          type: found.type,
          sensor_id: found.sensor_id
        };
      }
    }
    return null;
  };
  const sensorMeta = getSelectedSensorMeta();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      
      {/* Top dashboard refresh and actions */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-12px' }}>
        <button 
          onClick={() => loadDashboardData(true)} 
          className="btn btn-secondary" 
          disabled={refreshing}
          style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', padding: '8px 16px' }}
        >
          <RefreshCw size={14} className={refreshing ? 'pulse' : ''} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Telemetry'}</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-container primary">
            <Sprout size={28} />
          </div>
          <div className="kpi-details">
            <span className="kpi-value">{fields.length}</span>
            <span className="kpi-label">Registered Fields</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-container accent">
            <TrendingDown size={28} />
          </div>
          <div className="kpi-details">
            <span className="kpi-value">{parseFloat(totalArea).toFixed(1)} ac</span>
            <span className="kpi-label">Total Acreage</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-container info">
            <Cpu size={28} />
          </div>
          <div className="kpi-details">
            <span className="kpi-value">{activeSensors}</span>
            <span className="kpi-label">Connected Sensors</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-container danger">
            <AlertTriangle size={28} />
          </div>
          <div className="kpi-details">
            <span className="kpi-value">{alerts.length}</span>
            <span className="kpi-label">Active Alerts</span>
          </div>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="dashboard-grid">
        
        {/* Left Hand: Fields & Telemetry Chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          
          {/* Fields Grid */}
          <div className="dashboard-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '16px' }}>
              <h3 className="panel-title" style={{ margin: 0 }}>
                <Sprout size={20} style={{ color: 'var(--primary)' }} />
                <span>Fields Monitoring Zones ({fields.length})</span>
              </h3>
              
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input 
                  type="text" 
                  placeholder="Search crop or zone..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input"
                  style={{ padding: '6px 12px', fontSize: '13px', width: '180px', borderRadius: '6px' }}
                />

                <div style={{ display: 'flex', background: 'var(--background)', padding: '2px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <button 
                    onClick={() => setStatusFilter('all')} 
                    style={{ background: statusFilter === 'all' ? 'var(--surface)' : 'none', border: 'none', padding: '6px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '6px', cursor: 'pointer', color: statusFilter === 'all' ? 'var(--primary)' : 'var(--text-secondary)' }}
                  >
                    All
                  </button>
                  <button 
                    onClick={() => setStatusFilter('on')} 
                    style={{ background: statusFilter === 'on' ? 'var(--surface)' : 'none', border: 'none', padding: '6px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '6px', cursor: 'pointer', color: statusFilter === 'on' ? 'var(--success)' : 'var(--text-secondary)' }}
                  >
                    Valves ON
                  </button>
                  <button 
                    onClick={() => setStatusFilter('off')} 
                    style={{ background: statusFilter === 'off' ? 'var(--surface)' : 'none', border: 'none', padding: '6px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '6px', cursor: 'pointer', color: statusFilter === 'off' ? 'var(--text)' : 'var(--text-secondary)' }}
                  >
                    Valves OFF
                  </button>
                  <button 
                    onClick={() => setStatusFilter('warning')} 
                    style={{ background: statusFilter === 'warning' ? 'var(--surface)' : 'none', border: 'none', padding: '6px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '6px', cursor: 'pointer', color: statusFilter === 'warning' ? 'var(--danger)' : 'var(--text-secondary)' }}
                  >
                    Alerts
                  </button>
                </div>
              </div>
            </div>
            
            {fields.length === 0 ? (
              <div className="alert-empty">
                <Sprout size={32} style={{ marginBottom: '12px', opacity: 0.6 }} />
                <p>No fields registered yet. Head to Field Management to configure your crops.</p>
              </div>
            ) : (
              <div className="field-grid-visual">
                {fields.map(field => {
                  const hasMoist = field.readings.soil_moisture !== null;
                  const hasTemp = field.readings.temperature !== null;
                  const hasHum = field.readings.humidity !== null;
                  const hasPH = field.readings.ph_level !== null;

                  return (
                    <div className="field-status-card" key={field.field_id}>
                      <div className="field-card-header">
                        <div className="field-card-name-group">
                          <h4>{field.name}</h4>
                          <span>{field.crop_type}</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                          <div className={`irrigation-valve-badge ${field.irrigation_status === 'ON' ? 'on' : 'off'}`}>
                            {field.irrigation_status === 'ON' ? '💧 Valve: ON' : '🚫 Valve: OFF'}
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '4px 10px', borderRadius: '999px', backgroundColor: field.readings.soil_moisture !== null && field.readings.soil_moisture < 30 ? 'rgba(220, 38, 38, 0.1)' : 'rgba(34, 197, 94, 0.12)', color: field.readings.soil_moisture !== null && field.readings.soil_moisture < 30 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>
                            {(() => {
                              const { soil_moisture, temperature, ph_level } = field.readings;
                              if (soil_moisture !== null && soil_moisture < 30) return 'Water Stress';
                              if (temperature !== null && temperature > 40) return 'Heat Alert';
                              if (ph_level !== null && (ph_level < 5.5 || ph_level > 7.5)) return 'pH Drift';
                              if (soil_moisture !== null && soil_moisture < 45) return 'Needs Attention';
                              return 'Healthy Growth';
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="field-telemetry-row">
                        <div className="telemetry-cell">
                          <span className="telemetry-cell-lbl">Moisture</span>
                          <span className="telemetry-cell-val" style={{ color: hasMoist && field.readings.soil_moisture < 30 ? 'var(--danger)' : 'var(--text)' }}>
                            {hasMoist ? `${field.readings.soil_moisture.toFixed(1)}%` : '--'}
                          </span>
                        </div>

                        <div className="telemetry-cell">
                          <span className="telemetry-cell-lbl">Temp</span>
                          <span className="telemetry-cell-val" style={{ color: hasTemp && field.readings.temperature > 40 ? 'var(--warning)' : 'var(--text)' }}>
                            {hasTemp ? `${field.readings.temperature.toFixed(1)}°C` : '--'}
                          </span>
                        </div>

                        <div className="telemetry-cell">
                          <span className="telemetry-cell-lbl">Humidity</span>
                          <span className="telemetry-cell-val">
                            {hasHum ? `${field.readings.humidity.toFixed(1)}%` : '--'}
                          </span>
                        </div>

                        <div className="telemetry-cell">
                          <span className="telemetry-cell-lbl">Soil pH</span>
                          <span className="telemetry-cell-val" style={{ color: hasPH && (field.readings.ph_level < 5.5 || field.readings.ph_level > 7.5) ? 'var(--warning)' : 'var(--text)' }}>
                            {hasPH ? `${field.readings.ph_level.toFixed(1)}` : '--'}
                          </span>
                        </div>
                      </div>

                      <div className="field-card-actions">
                        <button 
                          onClick={() => handleToggleIrrigation(field.field_id, field.irrigation_status)}
                          className={`btn ${field.irrigation_status === 'ON' ? 'btn-danger' : 'btn-primary'} btn-block`}
                          style={{ padding: '8px 12px', fontSize: '13px' }}
                        >
                          {field.irrigation_status === 'ON' ? (
                            <>
                              <Square size={13} />
                              <span>Stop Valve</span>
                            </>
                          ) : (
                            <>
                              <Play size={13} />
                              <span>Start Valve</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Telemetry Historical Trend Charts */}
          {selectedSensorForChart && (
            <div className="dashboard-panel">
              <div className="panel-header">
                <h3 className="panel-title">
                  <Activity size={20} style={{ color: 'var(--primary)' }} />
                  <span>Telemetry Analytics: {sensorMeta ? `"${sensorMeta.field_name}" [${sensorMeta.sensor_id}]` : selectedSensorForChart}</span>
                </h3>
                
                <div className="table-filter-group">
                  <span className="form-label" style={{ margin: 0 }}>Select Feed:</span>
                  <select 
                    value={selectedSensorForChart} 
                    onChange={(e) => setSelectedSensorForChart(e.target.value)}
                    className="table-select"
                  >
                    {fields.map(f => 
                      f.sensors.map(s => (
                        <option key={s.sensor_id} value={s.sensor_id}>
                          {f.name} - {s.type.replace('_', ' ')} ({s.sensor_id})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {chartLoading ? (
                <div style={{ height: '300px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-secondary)' }}>
                  Loading history feed...
                </div>
              ) : chartData.length === 0 ? (
                <div style={{ height: '300px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)' }}>
                  No historical telemetry received from this sensor yet. Use IoT simulation.
                </div>
              ) : (
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <AreaChart
                      data={chartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={sensorMeta?.type === 'soil_moisture' ? 'var(--primary)' : 'var(--accent)'} stopOpacity={0.4}/>
                          <stop offset="95%" stopColor={sensorMeta?.type === 'soil_moisture' ? 'var(--primary)' : 'var(--accent)'} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="time" stroke="var(--text-secondary)" fontSize={11} />
                      <YAxis stroke="var(--text-secondary)" fontSize={11} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'var(--surface)', 
                          borderColor: 'var(--border)', 
                          color: 'var(--text)',
                          borderRadius: '8px' 
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="value" 
                        stroke={sensorMeta?.type === 'soil_moisture' ? 'var(--primary)' : 'var(--accent)'} 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorValue)" 
                        name={sensorMeta?.type ? sensorMeta.type.replace('_', ' ') : 'Sensor Feed'}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Hand: Weather & Active Alerts Stack */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          
          {/* Weather Widget */}
          <div className="weather-widget">
            <div className="weather-header">
              <div className="weather-temp-row">
                <Sun size={40} className="pulse" style={{ color: '#fbbf24' }} />
                <div className="weather-desc-col">
                  <span className="weather-temp">{weatherLoading ? '--' : `${weather.temperature.toFixed(1)}°C`}</span>
                  <span className="weather-condition">{weatherLoading ? 'Connecting live climate feed...' : weather.condition}</span>
                </div>
              </div>
              <span className="weather-loc">Live Source: {weather.source}</span>
            </div>

            <div className="weather-details-row">
              <div className="weather-detail-item">
                <span className="weather-detail-val">{weatherLoading ? '--' : `${weather.humidity.toFixed(0)}%`}</span>
                <span className="weather-detail-lbl">Air Humidity</span>
              </div>
              <div className="weather-detail-item">
                <span className="weather-detail-val">{weatherLoading ? '--' : `${weather.wind_speed.toFixed(0)} km/h`}</span>
                <span className="weather-detail-lbl">Wind Speed</span>
              </div>
              <div className="weather-detail-item">
                <span className="weather-detail-val">{weather.updated_at || '--'}</span>
                <span className="weather-detail-lbl">Updated</span>
              </div>
            </div>
          </div>

          {/* Alarm Center */}
          <div className="dashboard-panel">
            <h3 className="panel-title">
              <AlertTriangle size={20} style={{ color: 'var(--danger)' }} />
              <span>Alarm Center</span>
            </h3>

            <div className="alerts-list">
              {alerts.length === 0 ? (
                <div className="alert-empty" style={{ padding: '24px 10px' }}>
                  <span style={{ fontSize: '24px', marginBottom: '8px' }}>🍀</span>
                  <p>All microclimate thresholds are normal. No active alarms.</p>
                </div>
              ) : (
                alerts.map(alert => (
                  <div className={`alert-item ${alert.severity}`} key={alert.alert_id}>
                    <div className="alert-item-icon">
                      <AlertTriangle size={16} />
                    </div>
                    <div className="alert-item-content">
                      <p className="alert-item-msg">{alert.message}</p>
                      <span className="alert-item-time">
                        {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

export default Dashboard;
