// src/pages/Home.jsx
import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <Container className="d-flex align-items-center justify-content-center vh-100">
      <Row className="g-4">
        <Col md={6}>
          <Card className="text-center shadow">
            <Card.Body>
              <div className="display-1">🍽️</div>
              <Card.Title>Guest</Card.Title>
              <Card.Text>Order from the menu as a guest</Card.Text>
              <Link to="/table/1">
                <Button variant="primary">Continue as Guest</Button>
              </Link>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="text-center shadow">
            <Card.Body>
              <div className="display-1">🛎️</div>
              <Card.Title>Staff / Admin</Card.Title>
              <Card.Text>Login to manage orders</Card.Text>
              <Link to="/staff/login">
                <Button variant="success">Staff Login</Button>
              </Link>
              <div className="mt-2">
                <Link to="/admin/login" className="text-muted">Admin Login</Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Home;