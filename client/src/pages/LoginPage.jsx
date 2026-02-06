import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function LoginPage() {
  const { login, loginWithGoogleDemo, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      await loginWithGoogleDemo();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="card auth-card">
      <h1>Welcome back</h1>
      <p className="muted">Log in to access your dashboard and place trades.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>

        <label>
          Password
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
        </label>

        <button disabled={loading} type="submit" className="btn btn-primary">
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <div className="divider">or</div>

      <button type="button" className="btn btn-google" onClick={handleGoogle} disabled={loading}>
        {loading ? 'Connecting...' : 'Log in with Google (demo)'}
      </button>

      <p className="muted">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}

