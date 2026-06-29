// src/pages/AdminLogin.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import { setCredentials } from '../store/slices/authSlice';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const AdminLogin = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    console.log('Attempting login with:', username);
    
    try {
      const response = await authAPI.staffLogin(username, password);
      console.log('Login response:', response.data);
      
      const role = response.data.role;
      console.log('User role:', role);
      
      if (role === 'ADMIN') {
        const token = btoa(`${username}:${password}`);
        
        dispatch(setCredentials({
          token: token,
          user: { username },
          role: 'ADMIN'
        }));
        
        toast.success('Admin login successful!');
        console.log('Redirecting to /admin/dashboard');
        
        // Use window.location for more reliable redirect
        window.location.href = '/admin/dashboard';
        // Or use navigate with replace
        // navigate('/admin/dashboard', { replace: true });
      } else {
        setError('Access denied. Admin privileges required.');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center vh-100">
      <Card style={{ width: '400px' }} className="shadow">
        <Card.Body className="p-4">
          <div className="text-center mb-4">
            <div className="display-1">🛡️</div>
            <h2 className="mt-2">Admin Login</h2>
            <p className="text-muted">Access POS Administration Suite</p>
          </div>

          {error && <Alert variant="danger">{error}</Alert>}
          
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <Form.Control 
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </Form.Group>
            
            <Form.Group className="mb-4">
              <Form.Label>Password</Form.Label>
              <Form.Control 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Form.Group>
            
            <Button 
              type="submit" 
              variant="primary" 
              className="w-100"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </Form>
          
          <div className="text-center mt-3">
            <Link to="/staff/login" className="text-decoration-none small">
              Staff Login →
            </Link>
            <br />
            <Link to="/" className="text-decoration-none small">
              Back to Home
            </Link>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminLogin;