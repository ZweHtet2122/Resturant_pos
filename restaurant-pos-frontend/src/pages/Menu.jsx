import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Row, Col, Card, Button, Badge, Navbar, Nav, Spinner } from 'react-bootstrap';
import { guestAPI } from '../services/api';
import { addToOrder, setProducts, setCategories, setLoading } from '../store/slices/posSlice';
import { connectWebSocket, disconnectWebSocket, subscribeToTopic } from '../services/websocket';
import { useWebSocketLoader } from '../hooks/useWebSocketLoader';
import toast from 'react-hot-toast';

const Menu = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { products, categories, isLoading, currentOrder } = useSelector(state => state.pos);
  const { guestName, tableId } = useSelector(state => state.auth);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [callingWaiter, setCallingWaiter] = useState(false);
  const libLoaded = useWebSocketLoader();
  const [connectionStatus, setConnectionStatus] = useState('DISCONNECTED');

  const fetchMenu = useCallback(async () => {
    try {
      const res = await guestAPI.getMenu();
      const mapped = res.data.products.map(p => ({
        ...p,
        isAvailable: p.stockQuantity > 0 && (p.isAvailable === true || p.available === true),
        stockQuantity: p.stockQuantity,
      }));
      dispatch(setProducts(mapped));
      dispatch(setCategories(res.data.categories || []));
      dispatch(setLoading(false));
    } catch (error) {
      toast.error('Failed to load menu');
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    fetchMenu();
    const interval = setInterval(fetchMenu, 30000);
    return () => clearInterval(interval);
  }, [fetchMenu]);

  useEffect(() => {
    if (!libLoaded) return;
    connectWebSocket(() => {
      setConnectionStatus('CONNECTED');
      subscribeToTopic('/topic/menu', () => fetchMenu());
    }, () => setConnectionStatus('DISCONNECTED'));
    return () => disconnectWebSocket();
  }, [libLoaded, fetchMenu]);

  const handleAddToOrder = (product) => {
    if (!product.isAvailable) {
      toast.error(`${product.name} out of stock`);
      return;
    }
    const existing = currentOrder.find(i => i.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty >= product.stockQuantity) {
      toast.error(`Only ${product.stockQuantity} available. Cannot add more.`);
      return;
    }
    dispatch(addToOrder({
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      maxStock: product.stockQuantity,
    }));
    toast.success(`Added ${product.name}`);
  };

  const handleCallWaiter = async () => {
    setCallingWaiter(true);
    try {
      await guestAPI.callWaiter();
      toast.success('Waiter notified');
    } catch (error) {
      toast.error('Failed to notify waiter');
    } finally {
      setCallingWaiter(false);
    }
  };

  const filtered = selectedCategory === 'all' ? products : products.filter(p => p.category?.name === selectedCategory);
  const orderCount = currentOrder.reduce((s, i) => s + i.quantity, 0);
  const orderTotal = currentOrder.reduce((s, i) => s + i.price * i.quantity, 0);

  if (isLoading) return <div className="d-flex justify-content-center vh-100"><Spinner animation="border" variant="danger" /></div>;

  return (
    <div className="bg-light min-vh-100 pb-5">
      <Navbar bg="white" sticky="top" className="shadow-sm py-3">
        <Container>
          <Navbar.Brand className="fw-bold text-danger fs-4">🍽️ Smart Menu</Navbar.Brand>
          <Nav className="ms-auto">
            <Button variant="danger" className="rounded-pill px-4 py-2 fw-bold me-2 shadow-sm" onClick={handleCallWaiter} disabled={callingWaiter}>
              🔔 {callingWaiter ? 'Calling...' : 'Call Waiter'}
            </Button>
            <Button variant="outline-dark" className="rounded-pill px-4 py-2 fw-bold" onClick={() => navigate('/cart')}>
              🛒 Cart {orderCount > 0 && <Badge bg="danger" pill className="ms-1">{orderCount}</Badge>}
            </Button>
          </Nav>
        </Container>
      </Navbar>

      <Container className="mt-4 pt-2">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <h2 className="fw-bold text-dark mb-0 fs-1">Our Menu</h2>
          <Button variant="outline-danger" className="rounded-pill px-4 py-2 fw-bold" onClick={() => navigate('/bill')}>View Bill</Button>
        </div>
        <p className="text-muted fs-5 mb-4">Welcome, {guestName} • Table {tableId}</p>

        <div className="mb-4 d-flex gap-2 flex-wrap pb-2" style={{ overflowX: 'auto' }}>
          <Button variant={selectedCategory === 'all' ? 'danger' : 'outline-secondary'} className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => setSelectedCategory('all')}>All Items</Button>
          {categories.map(cat => (
            <Button key={cat.id || cat} variant={selectedCategory === (cat.name || cat) ? 'danger' : 'outline-secondary'} className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => setSelectedCategory(cat.name || cat)}>{cat.name || cat}</Button>
          ))}
        </div>

        <Row xs={1} md={2} lg={3} className="g-4">
          {filtered.map(product => {
            const alreadyInCart = currentOrder.find(i => i.id === product.id);
            const currentQty = alreadyInCart ? alreadyInCart.quantity : 0;
            const remaining = product.stockQuantity - currentQty;
            const isDisabled = !product.isAvailable || remaining <= 0;

            return (
              <Col key={product.id}>
                <Card className="h-100 shadow-sm border-0 rounded-4 overflow-hidden">
                  <div style={{ height: '200px', background: '#f8f9fa' }} className="position-relative">
                    {product.imageUrl ? <Card.Img variant="top" src={product.imageUrl} style={{ height: '100%', objectFit: 'cover' }} /> : <div className="d-flex align-items-center justify-content-center h-100 fs-1 text-muted">🍽️</div>}
                    {!product.isAvailable && <div className="position-absolute top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center"><Badge bg="danger" className="fs-5 px-3 py-2 rounded-pill shadow">Out of Stock</Badge></div>}
                  </div>
                  <Card.Body className="d-flex flex-column p-4">
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      <Card.Title className="fw-bold mb-0 fs-4">{product.name}</Card.Title>
                      {product.stockQuantity <= 5 && product.stockQuantity > 0 && <Badge bg="warning" text="dark" className="ms-2">Only {product.stockQuantity} left</Badge>}
                    </div>
                    <Card.Subtitle className="mb-3 text-danger fw-bold small">{product.category?.name || product.category}</Card.Subtitle>
                    <Card.Text className="text-secondary small flex-grow-1">{product.description}</Card.Text>
                    <div className="mt-2 mb-2">
                      <small className="text-muted">Max order: {product.stockQuantity}</small>
                      {alreadyInCart && <small className="text-info d-block">In cart: {currentQty} / {product.stockQuantity}</small>}
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                      <h5 className="text-dark fw-bold mb-0 fs-3">${product.price.toFixed(2)}</h5>
                      <Button variant="danger" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => handleAddToOrder(product)} disabled={isDisabled}>
                        {isDisabled ? 'Out of Stock' : '+ Add'}
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      </Container>
    </div>
  );
};

export default Menu;