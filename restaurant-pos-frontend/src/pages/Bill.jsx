import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Card, Button, Spinner, Table, Badge } from 'react-bootstrap';
import { guestAPI } from '../services/api';
import toast from 'react-hot-toast';

const Bill = () => {
  const navigate = useNavigate();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => { fetchBill(); }, []);

  const fetchBill = async () => {
    try {
      const response = await guestAPI.getBill();
      setBill(response.data);
    } catch (error) {
      toast.error('Failed to load bill');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPayment = async () => {
    setRequesting(true);
    try {
      await guestAPI.requestPayment();
      toast.success('Waiter notified for payment');
    } catch (error) {
      toast.error('Failed to notify waiter');
    } finally {
      setRequesting(false);
    }
  };

  if (loading) return <div className="d-flex justify-content-center mt-5"><Spinner animation="border" variant="danger" /></div>;
  if (!bill || !bill.items || bill.items.length === 0) return (
    <Container className="d-flex justify-content-center align-items-center min-vh-100">
      <Card className="text-center p-5 border-0 shadow-sm rounded-4" style={{ maxWidth: '500px' }}>
        <Card.Body><h3 className="text-muted">No active bill</h3><Button variant="danger" className="rounded-pill mt-3" onClick={() => navigate('/menu')}>Back to Menu</Button></Card.Body>
      </Card>
    </Container>
  );

  const safeSubtotal = bill.subtotal || bill.items.reduce((sum, item) => sum + ((item.product?.price || 0) * item.quantity), 0);
  const taxRate = 0.05; // 5% tax
  const safeTax = bill.taxAmount || safeSubtotal * taxRate;
  const safeTotal = bill.totalAmount || safeSubtotal + safeTax;

  return (
    <Container className="mt-5 mb-5 d-flex justify-content-center">
      <Card className="shadow-lg border-0 rounded-4 w-100" style={{ maxWidth: '700px' }}>
        <Card.Header className="bg-danger text-white py-4 px-4 d-flex justify-content-between align-items-center border-0 rounded-top-4">
          <h3 className="mb-0 fw-bold">Your Invoice</h3>
          <Badge bg="light" text="danger" className="fs-6 px-3 py-2 rounded-pill">Status: OPEN</Badge>
        </Card.Header>
        <Card.Body className="p-4 p-md-5 bg-light">
          <div className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
            <Table responsive className="mb-0 align-middle">
              <thead className="border-bottom bg-white">
                <tr>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 text-center">Qty</th>
                  <th className="py-3 text-end">Price</th>
                  <th className="py-3 text-end">Total</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {bill.items.map((item, idx) => (
                  <tr key={idx} className="border-bottom">
                    <td className="py-4 px-4 fw-bold text-dark">{item.product?.name}</td>
                    <td className="py-4 text-center">{item.quantity}</td>
                    <td className="py-4 text-end text-muted">${(item.product?.price || 0).toFixed(2)}</td>
                    <td className="py-4 text-end fw-bold">${((item.product?.price || 0) * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <div className="d-flex justify-content-end mb-5">
            <div style={{ width: '280px' }}>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Subtotal</span>
                <span className="fw-semibold">${safeSubtotal.toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between mb-3">
                <span className="text-muted">Tax (5%)</span>
                <span className="fw-semibold">${safeTax.toFixed(2)}</span>
              </div>
              <div className="border-top pt-3 d-flex justify-content-between">
                <span className="fs-5 fw-bold">Total</span>
                <span className="fs-4 fw-bold text-danger">${safeTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="d-flex flex-column flex-md-row gap-3 justify-content-between pt-3">
            <Button variant="outline-secondary" className="rounded-pill px-5 py-2 fw-bold" onClick={() => navigate('/menu')}>← Back to Menu</Button>
            <Button variant="success" className="rounded-pill px-5 py-2 fw-bold shadow-sm" onClick={handleRequestPayment} disabled={requesting}>
              {requesting ? 'Notifying...' : '💳 Request Payment'}
            </Button>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default Bill;