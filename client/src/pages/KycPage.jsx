import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { apiClient } from '../lib/apiClient';

export default function KycPage() {
  const { token } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '',
    address: '',
    idNumber: ''
  });
  const [status, setStatus] = useState('not_submitted');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/kyc', token);
        setStatus(res.status || 'not_submitted');
        if (res.profile) {
          setForm({
            fullName: res.profile.fullName || '',
            dateOfBirth: res.profile.dateOfBirth || '',
            address: res.profile.address || '',
            idNumber: res.profile.idNumber || ''
          });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await apiClient.post('/kyc', form, token);
      setStatus(res.status);
      setSuccess('KYC submitted and auto-approved for this demo.');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <section className="card">Loading...</section>;

  return (
    <section className="card">
      <h1>KYC verification</h1>
      <p className="muted">
        Provide your details to complete Know Your Customer (KYC) checks. This prototype simulates
        approval and does not connect to a real provider.
      </p>

      <p className="status-pill">
        Current KYC status:{' '}
        <span
          className={`badge ${
            status === 'approved'
              ? 'badge-success'
              : status === 'pending_review'
              ? 'badge-warning'
              : 'badge-neutral'
          }`}
        >
          {status}
        </span>
      </p>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          Full name
          <input
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            type="text"
            required
          />
        </label>
        <label>
          Date of birth
          <input
            name="dateOfBirth"
            value={form.dateOfBirth}
            onChange={handleChange}
            type="date"
            required
          />
        </label>
        <label>
          Residential address
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            rows="3"
            required
          />
        </label>
        <label>
          Government ID number
          <input
            name="idNumber"
            value={form.idNumber}
            onChange={handleChange}
            type="text"
            required
          />
        </label>

        <button className="btn btn-primary" type="submit">
          Submit KYC
        </button>
      </form>
    </section>
  );
}

