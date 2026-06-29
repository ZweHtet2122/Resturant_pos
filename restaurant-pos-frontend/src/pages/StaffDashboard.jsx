import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Row, Col, Card, Button, Badge, Modal, Form, Spinner, Table, Nav } from 'react-bootstrap';
import { staffAPI } from '../services/api';
import { addNotification, clearNotifications, setTables, updateTableStatus } from '../store/slices/posSlice';
import { useWebSocketLoader } from '../hooks/useWebSocketLoader';
import { connectWebSocket, disconnectWebSocket, subscribeToTopic } from '../services/websocket';
import toast from 'react-hot-toast';

const StaffDashboard = () => {
  const dispatch = useDispatch();
  const { tables, notifications } = useSelector(state => state.pos);
  const { user } = useSelector(state => state.auth);
  const libLoaded = useWebSocketLoader();

  const [connectionStatus, setConnectionStatus] = useState('DISCONNECTED');
  const [loading, setLoading] = useState(true);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [selectedTable, setSelectedTable] = useState(null);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [tableOrders, setTableOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderTotal, setOrderTotal] = useState({ subtotal: 0, tax: 0, total: 0 });

  const currentStaffId = user?.id;
  const assignedTables = tables.filter(table =>
    table.assignedWaiters?.some(waiter => waiter.id === currentStaffId)
  );
  const assignedNotifications = notifications.filter(notif =>
    assignedTables.some(table => table.id === notif.tableId)
  );

  const fetchTables = useCallback(async () => {
    try {
      const res = await staffAPI.getTables();
      dispatch(setTables(res.data));
    } catch (err) {
      toast.error('Failed to load tables');
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => { fetchTables(); }, [fetchTables]);

  useEffect(() => {
    if (!libLoaded) return;
    connectWebSocket(
      () => {
        setConnectionStatus('CONNECTED');
        subscribeToTopic('/topic/waiters', (payload) => {
          const isAssigned = assignedTables.some(t => t.id === payload.tableId);
          if (isAssigned) {
            dispatch(addNotification({
              tableId: payload.tableId,
              type: payload.type || 'INFO',
              message: payload.message || 'Action needed',
              timestamp: Date.now(),
            }));
            fetchTables();
          }
        });
      },
      () => setConnectionStatus('DISCONNECTED')
    );
    return () => disconnectWebSocket();
  }, [libLoaded, dispatch, fetchTables, assignedTables]);

  const handleGenerateOtp = async (tableId) => {
    try {
      const res = await staffAPI.generateOTP(tableId, user?.username);
      setGeneratedOtp(res.data.otp);
      setShowOtpModal(true);
      fetchTables();
    } catch { toast.error('Failed to generate OTP'); }
  };

  const handleCheckout = async (tableId) => {
    try {
      await staffAPI.checkout(tableId, paymentMethod);
      toast.success('Checkout successful');
      setShowCheckoutModal(false);
      fetchTables();
    } catch { toast.error('Checkout failed'); }
  };

  const handleMarkClean = async (tableId) => {
    try {
      await staffAPI.updateTableStatus(tableId, 'AVAILABLE');
      toast.success('Table marked clean');
      fetchTables();
    } catch { toast.error('Failed to update'); }
  };

  const handleViewOrders = async (table) => {
    setSelectedTable(table);
    setLoadingOrders(true);
    setShowOrdersModal(true);
    try {
      const res = await staffAPI.getTableOrders(table.id);
      const items = res.data?.items || res.data || [];
      setTableOrders(items);
      const subtotal = items.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
      const tax = subtotal * 0.05; // 5% tax
      const total = subtotal + tax;
      setOrderTotal({ subtotal, tax, total });
    } catch {
      toast.error('Failed to load orders');
      setTableOrders([]);
      setOrderTotal({ subtotal: 0, tax: 0, total: 0 });
    } finally {
      setLoadingOrders(false);
    }
  };

  const getStatusBadge = (status) => {
    const variants = { AVAILABLE: 'success', OCCUPIED: 'warning', DIRTY: 'danger' };
    return <Badge bg={variants[status] || 'secondary'} className="rounded-pill px-3 py-2">{status}</Badge>;
  };

  return (
    <div className="d-flex min-vh-100 bg-light">
      {/* Sidebar */}
      <div className="bg-dark text-white p-4 d-flex flex-column shadow-lg" style={{ width: '280px', zIndex: 10 }}>
        <div className="mb-5 px-2 mt-2">
          <h3 className="fw-bold text-white mb-0">🛎️ Staff OS</h3>
          <small className="text-secondary fw-semibold">Floor Manager</small>
        </div>
        
        <Nav className="flex-column gap-3 mb-auto">
          <Nav.Link className={`text-white rounded-3 px-3 py-2 fw-semibold bg-primary shadow-sm`}>📋 My Tables</Nav.Link>
        </Nav>
        
        <div className="mt-auto">
          <div className="mb-3 px-2">
             <span className={`fw-bold small text-${connectionStatus === 'CONNECTED' ? 'success' : 'danger'}`}>
               ● WebSocket: {connectionStatus}
             </span>
          </div>
          <Button variant="outline-light" className="w-100 rounded-pill fw-bold border-2" onClick={() => { localStorage.clear(); window.location.href = '/staff/login'; }}>
            🚪 Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-grow-1 p-5 overflow-auto" style={{ height: '100vh' }}>
        {loading ? (
          <div className="d-flex justify-content-center mt-5"><Spinner animation="border" variant="primary" /></div>
        ) : (
          <Row className="g-5 fade-in">
            <Col lg={8}>
              <h2 className="mb-4 fw-bold text-dark">Your Assigned Tables</h2>
              {assignedTables.length === 0 ? (
                <Card className="text-center p-5 border-0 shadow-sm rounded-4">
                  <Card.Body><h5 className="text-muted">No tables assigned right now.</h5></Card.Body>
                </Card>
              ) : (
                <Row xs={1} md={2} className="g-4">
                  {assignedTables.map(table => (
                    <Col key={table.id}>
                      <Card className="h-100 border-0 shadow-sm rounded-4 border-top border-4 border-primary">
                        <Card.Body className="p-4">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h3 className="fw-bold mb-0 text-dark">Table {table.tableNumber}</h3>
                            {getStatusBadge(table.status)}
                          </div>
                          <div className="mb-4 text-muted fw-semibold">Capacity: {table.capacity} guests</div>
                          <div className="d-flex flex-column gap-2">
                            {table.status === 'AVAILABLE' && (
                              <Button variant="primary" className="rounded-pill fw-bold py-2 shadow-sm" onClick={() => handleGenerateOtp(table.id)}>🗝️ Generate OTP</Button>
                            )}
                            {table.status === 'OCCUPIED' && (
                              <>
                                <Button variant="outline-primary" className="rounded-pill fw-bold py-2 shadow-sm" onClick={() => handleViewOrders(table)}>🧾 View Orders</Button>
                                <Button variant="success" className="rounded-pill fw-bold py-2 shadow-sm mt-1" onClick={() => { setSelectedTable(table); setShowCheckoutModal(true); }}>💰 Checkout</Button>
                              </>
                            )}
                            {table.status === 'DIRTY' && (
                              <Button variant="outline-secondary" className="rounded-pill fw-bold py-2 shadow-sm" onClick={() => handleMarkClean(table.id)}>🧹 Mark Clean</Button>
                            )}
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </Col>

            <Col lg={4}>
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h3 className="fw-bold text-dark mb-0">Live Alerts</h3>
                {assignedNotifications.length > 0 && (
                  <Button variant="link" className="text-danger fw-bold text-decoration-none p-0" onClick={() => dispatch(clearNotifications())}>Clear All</Button>
                )}
              </div>
              {assignedNotifications.length === 0 ? (
                <Card className="text-center p-4 border-0 shadow-sm rounded-4 bg-white">
                  <Card.Body><h6 className="text-muted mb-0">All clear! No new alerts.</h6></Card.Body>
                </Card>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {assignedNotifications.map((n, i) => (
                    <Card key={i} className="border-0 shadow-sm rounded-4 border-start border-4 border-danger">
                      <Card.Body>
                        <div className="d-flex justify-content-between">
                          <strong className="text-dark">Table {assignedTables.find(t => t.id === n.tableId)?.tableNumber || n.tableId}</strong>
                          <Badge bg={n.type === 'CALL_WAITER' ? 'danger' : 'info'} className="rounded-pill">{n.type === 'CALL_WAITER' ? 'URGENT' : 'INFO'}</Badge>
                        </div>
                        <small className="text-muted">{new Date(n.timestamp).toLocaleTimeString()}</small>
                        <p className="mt-2 mb-0 fw-semibold text-secondary">{n.message}</p>
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              )}
            </Col>
          </Row>
        )}
      </div>

      {/* OTP Modal */}
      <Modal show={showOtpModal} onHide={() => setShowOtpModal(false)} centered>
        <Modal.Header closeButton className="border-0 pb-0"><Modal.Title className="fw-bold">Guest PIN</Modal.Title></Modal.Header>
        <Modal.Body className="text-center py-4">
          <p className="text-muted mb-4">Give this 4‑digit code to the guest</p>
          <div className="display-2 fw-bold text-primary" style={{ letterSpacing: '0.2rem' }}>{generatedOtp}</div>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0"><Button variant="primary" className="rounded-pill w-100 fw-bold" onClick={() => setShowOtpModal(false)}>Close</Button></Modal.Footer>
      </Modal>

      {/* Checkout Modal */}
      <Modal show={showCheckoutModal} onHide={() => setShowCheckoutModal(false)} centered>
        <Modal.Header closeButton className="border-0 pb-0"><Modal.Title className="fw-bold">Process Payment</Modal.Title></Modal.Header>
        <Modal.Body className="pt-4">
          <Form.Select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="rounded-pill py-2 shadow-sm">
            <option value="CASH">💰 Cash</option><option value="CARD">💳 Card</option><option value="ONLINE">📱 Online</option>
          </Form.Select>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-4">
          <Button variant="light" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => setShowCheckoutModal(false)}>Cancel</Button>
          <Button variant="success" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => handleCheckout(selectedTable?.id)}>Confirm Payment</Button>
        </Modal.Footer>
      </Modal>

      {/* Orders Modal – with Subtotal, Tax, Total */}
      <Modal show={showOrdersModal} onHide={() => setShowOrdersModal(false)} size="lg" centered>
        <Modal.Header closeButton className="border-0 bg-light">
          <Modal.Title className="fw-bold">Orders – Table {selectedTable?.tableNumber}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          {loadingOrders ? (
            <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>
          ) : tableOrders.length === 0 ? (
            <div className="text-center p-5 text-muted fw-semibold">No orders for this table.</div>
          ) : (
            <>
              <Table hover responsive className="mb-0 align-middle">
                <thead className="bg-light text-secondary">
                  <tr>
                    <th className="px-4 py-3">Item</th>
                    <th className="py-3 text-center">Qty</th>
                    <th className="py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-end">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {tableOrders.map(item => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 fw-bold text-dark">{item.product?.name}</td>
                      <td className="py-3 text-center fw-semibold text-secondary">{item.quantity}</td>
                      <td className="py-3 text-center">
                        <Badge bg={item.itemStatus === 'READY' ? 'success' : 'warning'} className="rounded-pill px-3 py-2">
                          {item.itemStatus || 'PENDING'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-end fw-bold text-success">${((item.product?.price || 0) * item.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <div className="bg-light p-4 d-flex justify-content-end border-top">
                <div className="text-end">
                  <p className="mb-1">Subtotal: <strong>${orderTotal.subtotal.toFixed(2)}</strong></p>
                  <p className="mb-1">Tax (5%): <strong>${orderTotal.tax.toFixed(2)}</strong></p>
                  <h4 className="fw-bold mb-0 text-dark">Total: <span className="text-danger">${orderTotal.total.toFixed(2)}</span></h4>
                </div>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="border-0 bg-light">
          <Button variant="secondary" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => setShowOrdersModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default StaffDashboard;