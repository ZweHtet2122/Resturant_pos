import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import { setGuestCredentials } from '../store/slices/authSlice';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const GuestLogin = () => {
  const [searchParams] = useSearchParams();
  const tableId = searchParams.get('table');
  const tableNumber = searchParams.get('tableNumber') || `Table ${tableId}`;
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.verifyOTP(tableId, otp, name);
      dispatch(setGuestCredentials({ guestToken: res.data.token, guestName: name, tableId }));
      toast.success('Welcome!');
      navigate('/menu');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center vh-100 bg-light">
      <Card className="shadow border-0 rounded-4" style={{ width: '400px' }}>
        <Card.Body className="p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="badge bg-danger px-3 py-2 fs-6 mb-3 rounded-pill">GUEST CHECK-IN</div>
            <h2 className="fw-bold text-dark">{tableNumber}</h2>
            <p className="text-muted">Enter details to view menu</p>
          </div>
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Your Name</Form.Label>
              <Form.Control type="text" placeholder="Full name" value={name} onChange={e => setName(e.target.value)} required autoFocus className="rounded-pill" />
            </Form.Group>
            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">OTP Code</Form.Label>
              <Form.Control type="text" maxLength="4" placeholder="0000" value={otp} onChange={e => setOtp(e.target.value)} required className="text-center fs-4 fw-bold rounded-pill" style={{ letterSpacing: '0.5rem' }} />
              <Form.Text className="text-muted">Ask your waiter for the code</Form.Text>
            </Form.Group>
            <Button type="submit" variant="danger" className="w-100 rounded-pill py-2 fw-bold" disabled={loading}>{loading ? 'Verifying...' : 'Open Menu'}</Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default GuestLogin;