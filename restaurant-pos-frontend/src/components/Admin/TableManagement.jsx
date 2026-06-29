// src/components/Admin/TableManagement.jsx
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, Button, Table, Modal, Form, Badge } from 'react-bootstrap';
import { setTables } from '../../store/slices/posSlice';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const TableManagement = () => {
  const dispatch = useDispatch();
  const { tables } = useSelector(state => state.pos);
  const [showModal, setShowModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [formData, setFormData] = useState({ tableNumber: '', capacity: 4 });

  const handleSave = async () => {
    try {
      if (editingTable) {
        // Update logic
        toast.success('Table updated successfully');
      } else {
        await adminAPI.createTable(formData);
        toast.success('Table created successfully');
      }
      setShowModal(false);
      resetForm();
      // Refresh tables
    } catch (error) {
      toast.error('Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await adminAPI.deleteTable(id);
        toast.success('Table deleted successfully');
      } catch (error) {
        toast.error('Delete failed');
      }
    }
  };

  const resetForm = () => {
    setFormData({ tableNumber: '', capacity: 4 });
    setEditingTable(null);
  };

  const getStatusBadge = (status) => {
    const variants = {
      'AVAILABLE': 'success',
      'OCCUPIED': 'warning',
      'DIRTY': 'danger'
    };
    return <Badge bg={variants[status] || 'secondary'}>{status}</Badge>;
  };

  return (
    <Card>
      <Card.Header className="d-flex justify-content-between align-items-center">
        <h5 className="mb-0">Table Management</h5>
        <Button size="sm" onClick={() => setShowModal(true)}>+ Add Table</Button>
      </Card.Header>
      <Card.Body>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>ID</th>
              <th>Table Number</th>
              <th>Capacity</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tables.map(table => (
              <tr key={table.id}>
                <td>{table.id}</td>
                <td>{table.tableNumber}</td>
                <td>{table.capacity}</td>
                <td>{getStatusBadge(table.status)}</td>
                <td>
                  <Button 
                    variant="outline-danger" 
                    size="sm"
                    onClick={() => handleDelete(table.id)}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card.Body>

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{editingTable ? 'Edit Table' : 'Add Table'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Table Number</Form.Label>
              <Form.Control
                type="text"
                value={formData.tableNumber}
                onChange={(e) => setFormData({ ...formData, tableNumber: e.target.value })}
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Capacity</Form.Label>
              <Form.Control
                type="number"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleSave}>Save</Button>
        </Modal.Footer>
      </Modal>
    </Card>
  );
};

export default TableManagement;