import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Sprout, Lock, Mail, User, MapPin, Phone } from 'lucide-react';

function Auth() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        if (!name || !location || !phone || !email || !password) {
          throw new Error('All fields are required.');
        }
        await register(name, location, phone, email, password);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <Sprout size={32} />
          <span>TerraSmart</span>
        </div>
        
        <h2 className="auth-title">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>
        <p className="auth-subtitle">
          {isLogin 
            ? 'Access your IoT farm management panels.' 
            : 'Register to connect fields and monitor automated irrigation.'}
        </p>

        {error && (
          <div className="alert alert-error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Full Name</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="reg-name"
                    className="form-input btn-block"
                    placeholder="Enter name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-loc">Farm Location</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="reg-loc"
                    className="form-input btn-block"
                    placeholder="e.g. California Valley"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="tel"
                    id="reg-phone"
                    className="form-input btn-block"
                    placeholder="e.g. +1 555 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">Email Address</label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                id="auth-email"
                className="form-input btn-block"
                placeholder="yourname@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-pass">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type="password"
                id="auth-pass"
                className="form-input btn-block"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block" 
            disabled={loading}
            style={{ marginTop: '28px' }}
          >
            {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Register Farm')}
          </button>
        </form>

        <div className="auth-footer">
          {isLogin ? (
            <>
              First time here?
              <button onClick={() => { setIsLogin(false); setError(''); }}>Create an account</button>
            </>
          ) : (
            <>
              Already have an account?
              <button onClick={() => { setIsLogin(true); setError(''); }}>Sign In</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Auth;
