import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { apiClient } from '../lib/apiClient';

export default function DashboardPage() {
  const { token, user } = useAuth();
  const [markets, setMarkets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({
    symbol: 'BTC-USD',
    side: 'buy',
    quantity: 0.01
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [m, o] = await Promise.all([
        apiClient.get('/markets', token),
        apiClient.get('/orders', token)
      ]);
      setMarkets(m);
      setOrders(o);
      if (m.length && !m.find((x) => x.symbol === form.symbol)) {
        setForm((f) => ({ ...f, symbol: m[0].symbol }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: name === 'quantity' ? Number(value) : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/orders', form, token);
      setSuccess('Order placed.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <section className="card">Loading...</section>;

  const kycStatus = user?.kycStatus || 'not_submitted';

  return (
    <>
      <section className="grid-2">
        <div className="card">
          <h2>Markets</h2>
          <p className="muted">
            Live prices are static in this prototype; update manually in the API if needed.
          </p>
          <table className="table">
            <thead>
              <tr>
                <th>Pair</th>
                <th>Price (USD)</th>
              </tr>
            </thead>
            <tbody>
              {markets.map((m) => (
                <tr key={m.symbol}>
                  <td>{m.symbol}</td>
                  <td>{m.price.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Place order</h2>
          <p className="muted">
            KYC status:{' '}
            <span
              className={`badge ${
                kycStatus === 'approved'
                  ? 'badge-success'
                  : kycStatus === 'pending_review'
                  ? 'badge-warning'
                  : 'badge-neutral'
              }`}
            >
              {kycStatus}
            </span>
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {kycStatus !== 'approved' && (
            <div className="alert alert-warning">
              Complete and get approval on your KYC profile before placing trades.
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <label>
              Market
              <select name="symbol" value={form.symbol} onChange={handleChange} required>
                {markets.map((m) => (
                  <option key={m.symbol} value={m.symbol}>
                    {m.symbol}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Side
              <select name="side" value={form.side} onChange={handleChange} required>
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </label>

            <label>
              Quantity
              <input
                name="quantity"
                type="number"
                min="0"
                step="0.0001"
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </label>

            <button
              className="btn btn-primary"
              type="submit"
              disabled={kycStatus !== 'approved'}
            >
              Submit order
            </button>
          </form>
        </div>
      </section>

      <section className="card">
        <h2>Your orders</h2>
        {!orders.length ? (
          <p className="muted">You have not placed any orders yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Market</th>
                <th>Side</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{o.symbol}</td>
                  <td className={o.side === 'buy' ? 'text-buy' : 'text-sell'}>{o.side}</td>
                  <td>{o.quantity}</td>
                  <td>{o.price}</td>
                  <td>{o.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

