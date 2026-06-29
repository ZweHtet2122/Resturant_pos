import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Row, Col, Card, Button, ListGroup, Form, Navbar, Alert } from 'react-bootstrap';
import { updateOrderQuantity, removeFromOrder, clearOrder } from '../store/slices/posSlice';
import { guestAPI } from '../services/api';
import toast from 'react-hot-toast';

const Cart = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentOrder } = useSelector(state => state.pos);
  const [placing, setPlacing] = React.useState(false);

  const subtotal = currentOrder.reduce((s, i) => s + i.price * i.quantity, 0);

  const handleQuantityChange = (itemId, newQty, maxStock) => {
    if (newQty < 1) {
      dispatch(removeFromOrder(itemId));
      toast.info('Item removed');
    } else if (newQty > maxStock) {
      toast.error(`Only ${maxStock} available. Cannot order more.`);
    } else {
      dispatch(updateOrderQuantity({ id: itemId, quantity: newQty }));
    }
  };

  const handlePlaceOrder = async () => {
    if (!currentOrder.length) {
      toast.error('Cart is empty');
      return;
    }
    setPlacing(true);
    try {
      const productIds = currentOrder.flatMap(item => Array(item.quantity).fill(item.id));
      await guestAPI.placeOrder(productIds);
      toast.success('Order placed!');
      dispatch(clearOrder());
      navigate('/menu');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order failed');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="bg-light min-vh-100">
      <Navbar bg="dark" variant="dark" className="shadow-sm py-3">
        <Container>
          <Navbar.Brand onClick={() => navigate('/menu')} style={{ cursor: 'pointer' }} className="fw-bold">← Back to Menu</Navbar.Brand>
        </Container>
      </Navbar>
      <Container className="mt-5 pb-5">
        <h2 className="fw-bold text-dark mb-4">Your Order</h2>
        <Row className="g-4">
          <Col lg={8}>
            {currentOrder.length === 0 ? (
              <Card className="text-center p-5 border-0 shadow-sm rounded-4">
                <Card.Body><h4 className="text-muted">Cart is empty</h4><Button variant="danger" className="rounded-pill px-4 mt-3" onClick={() => navigate('/menu')}>Browse Menu</Button></Card.Body>
              </Card>
            ) : (
              <Card className="border-0 shadow-sm rounded-4">
                <ListGroup variant="flush">
                  {currentOrder.map(item => (
                    <ListGroup.Item key={item.id} className="d-flex justify-content-between align-items-center p-4 border-0 border-bottom">
                      <div>
                        <h6 className="fw-bold text-dark">{item.name}</h6>
                        <small className="text-muted">${item.price} each</small><br />
                        <small className="text-muted">Max: {item.maxStock}</small>
                      </div>
                      <div className="d-flex align-items-center gap-3">
                        <Form.Control
                          type="number"
                          min="1"
                          max={item.maxStock || 999}
                          value={item.quantity}
                          onChange={e => handleQuantityChange(item.id, parseInt(e.target.value), item.maxStock || 999)}
                          style={{ width: '70px' }}
                          className="rounded-pill text-center"
                        />
                        <div style={{ width: '80px' }}><strong className="text-dark">${(item.price * item.quantity).toFixed(2)}</strong></div>
                        <Button variant="outline-danger" className="rounded-circle" size="sm" onClick={() => dispatch(removeFromOrder(item.id))}>✕</Button>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </Card>
            )}
          </Col>
          <Col lg={4}>
            <Card className="border-0 shadow-sm rounded-4">
              <Card.Body className="p-4">
                <h5 className="fw-bold mb-4">Summary</h5>
                <div className="d-flex justify-content-between mb-4">
                  <span>Subtotal</span>
                  <span className="fw-bold">${subtotal.toFixed(2)}</span>
                </div>
                <Alert variant="info" className="py-2 px-3 rounded-3 small">
                  💡 <strong>Tax notice:</strong> A 5% tax will be added to your final bill (see invoice).
                </Alert>
                <Button variant="success" className="rounded-pill w-100 py-2 fw-bold mt-2" onClick={handlePlaceOrder} disabled={placing}>
                  {placing ? 'Placing...' : 'Place Order'}
                </Button>
                <Button variant="outline-secondary" className="rounded-pill w-100 mt-3 py-2 fw-bold" onClick={() => dispatch(clearOrder())} disabled={!currentOrder.length}>
                  Clear Cart
                </Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Cart;