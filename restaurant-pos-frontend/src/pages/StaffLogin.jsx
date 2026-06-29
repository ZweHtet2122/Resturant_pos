import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import { setCredentials } from '../store/slices/authSlice';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const StaffLogin = () => {
  const dispatch = useDispatch();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.staffLogin(username, password);
      const { role, id } = res.data;
      const normalizedRole = role.toUpperCase();
      dispatch(setCredentials({ token: btoa(`${username}:${password}`), user: { id, username }, role: normalizedRole }));
      toast.success('Welcome!');
      let redirect = '/';
      if (normalizedRole === 'ADMIN') redirect = '/admin/dashboard';
      else if (normalizedRole === 'STAFF') redirect = '/staff/dashboard';
      else if (normalizedRole === 'DRINK') redirect = '/station/drink';
      else if (normalizedRole === 'KITCHEN') redirect = '/station/kitchen';
      else redirect = '/staff/dashboard';
      window.location.href = redirect;
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center vh-100 bg-light">
      <Card className="shadow border-0 rounded-4" style={{ width: '400px' }}>
        <Card.Body className="p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="display-1 mb-3">🛎️</div>
            <h2 className="fw-bold text-dark">Staff Login</h2>
            <p className="text-muted">Access your station</p>
          </div>
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Username</Form.Label>
              <Form.Control type="text" value={username} onChange={e => setUsername(e.target.value)} required autoFocus className="rounded-pill" />
            </Form.Group>
            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">Password</Form.Label>
              <Form.Control type="password" value={password} onChange={e => setPassword(e.target.value)} required className="rounded-pill" />
            </Form.Group>
            <Button type="submit" variant="danger" className="w-100 rounded-pill py-2 fw-bold" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</Button>
          </Form>
          <div className="text-center mt-3">
            <Link to="/admin/login" className="text-decoration-none small me-3">Admin Login</Link>
            <Link to="/" className="text-decoration-none small">Guest Menu</Link>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default StaffLogin;