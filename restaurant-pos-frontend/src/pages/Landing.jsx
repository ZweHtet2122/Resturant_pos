import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

const Landing = () => {
  const navigate = useNavigate();
  return (
    <Container className="d-flex align-items-center justify-content-center min-vh-100">
      <Row className="g-4">
        <Col md={4}>
          <Card className="text-center shadow h-100">
            <Card.Body>
              <div className="display-1 mb-3">🍽️</div>
              <Card.Title>Guest</Card.Title>
              <Card.Text>Scan QR code or enter as guest to order</Card.Text>
              <Button variant="primary" onClick={() => navigate('/table/1')}>Continue as Guest</Button>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="text-center shadow h-100">
            <Card.Body>
              <div className="display-1 mb-3">🛎️</div>
              <Card.Title>Staff</Card.Title>
              <Card.Text>Login to manage tables and orders</Card.Text>
              <Button variant="success" onClick={() => navigate('/staff/login')}>Staff Login</Button>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="text-center shadow h-100">
            <Card.Body>
              <div className="display-1 mb-3">🛡️</div>
              <Card.Title>Admin</Card.Title>
              <Card.Text>Login to manage restaurant settings</Card.Text>
              <Button variant="danger" onClick={() => navigate('/admin/login')}>Admin Login</Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Landing;