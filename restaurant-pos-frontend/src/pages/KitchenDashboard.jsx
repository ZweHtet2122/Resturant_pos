import React, { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert } from 'react-bootstrap';
import { stationAPI } from '../services/api';
import { connectWebSocket, disconnectWebSocket, subscribeToTopic } from '../services/websocket';
import { useWebSocketLoader } from '../hooks/useWebSocketLoader';
import toast from 'react-hot-toast';

const KitchenDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('DISCONNECTED');
  const libLoaded = useWebSocketLoader();
  const { user } = useSelector(state => state.auth);
  
  // FIX: Use an array so we can process multiple orders at the exact same time without them canceling each other out
  const [processingIds, setProcessingIds] = useState([]);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await stationAPI.getStationOrders('KITCHEN');
      setOrders(res.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load kitchen orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000); // 30s fallback
    return () => clearInterval(interval);
  }, [fetchOrders]);

  useEffect(() => {
    if (!libLoaded) return;
    
    connectWebSocket(
      () => {
        setConnectionStatus('CONNECTED');
        subscribeToTopic('/topic/orders', (data) => {
          fetchOrders(); // Auto-refresh when guests order
        });
      },
      () => setConnectionStatus('DISCONNECTED')
    );
    
    return () => disconnectWebSocket();
  }, [libLoaded, fetchOrders]);

  const handleMarkReady = async (itemId) => {
    // Add this item to the processing array
    setProcessingIds(prev => [...prev, itemId]);
    try {
      await stationAPI.markItemReady(itemId);
      toast.success('Item ready for service');
      await fetchOrders(); // FIX: Immediately update the screen so it disappears instantly!
    } catch (error) {
      toast.error('Failed to mark ready');
    } finally {
      // Remove this item from the processing array
      setProcessingIds(prev => prev.filter(id => id !== itemId));
    }
  };

  const getStatusBadge = (status) => {
    const variants = { PENDING: 'warning', PREPARING: 'info', READY: 'success', SERVED: 'secondary' };
    return <Badge bg={variants[status] || 'secondary'} className="rounded-pill px-3 py-2">{status}</Badge>;
  };

  return (
    <div className="d-flex min-vh-100 bg-light">
      <div className="bg-dark text-white p-4 d-flex flex-column shadow-lg" style={{ width: '280px', zIndex: 10 }}>
        <div className="mb-5 px-2 mt-2">
          <h3 className="fw-bold text-white mb-0">🍳 Kitchen OS</h3>
          <small className="text-secondary fw-semibold">Station Manager</small>
        </div>
        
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

      <div className="flex-grow-1 p-5 overflow-auto" style={{ height: '100vh' }}>
        <div className="d-flex justify-content-between align-items-center mb-4">
            <h2 className="fw-bold text-dark mb-0">Pending Kitchen Orders</h2>
            <Button variant="light" className="shadow-sm rounded-pill px-4 fw-bold" onClick={fetchOrders}>
                🔄 Refresh Manual
            </Button>
        </div>

        {loading ? (
          <div className="d-flex justify-content-center mt-5"><Spinner animation="border" variant="danger" /></div>
        ) : orders.length === 0 ? (
          <Alert variant="info" className="rounded-4 shadow-sm border-0">No pending kitchen orders right now. Great job!</Alert>
        ) : (
          <Row xs={1} md={2} lg={3} className="g-4 fade-in">
            {orders.map(item => {
              // Check if THIS specific item is currently processing
              const isProcessing = processingIds.includes(item.id);
              
              return (
                <Col key={item.id}>
                  <Card className="h-100 border-0 shadow-sm rounded-4 border-top border-4 border-danger">
                    <Card.Body className="p-4">
                      <div className="d-flex justify-content-between align-items-start">
                        <Card.Title className="fw-bold fs-5 text-dark">{item.product?.name}</Card.Title>
                        {getStatusBadge(item.itemStatus)}
                      </div>
                      <Card.Text className="mt-3 text-secondary">
                        <strong className="text-dark">Quantity:</strong> {item.quantity}<br />
                        <strong className="text-dark">Table:</strong> {item.orderTicket?.session?.table?.tableNumber || '—'}<br />
                        <strong className="text-dark">Notes:</strong> {item.notes || '—'}
                      </Card.Text>
                      {item.itemStatus === 'PENDING' && (
                        <Button
                          variant="danger"
                          className="rounded-pill w-100 fw-bold mt-2 shadow-sm"
                          onClick={() => handleMarkReady(item.id)}
                          disabled={isProcessing}
                        >
                          {isProcessing ? 'Processing...' : '✔️ Mark Ready'}
                        </Button>
                      )}
                    </Card.Body>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </div>
    </div>
  );
};

export default KitchenDashboard;