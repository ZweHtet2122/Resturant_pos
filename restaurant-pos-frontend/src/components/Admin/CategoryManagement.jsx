// src/components/Admin/CategoryManagement.jsx
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, Button, Table, Modal, Form } from 'react-bootstrap';
import { setCategories } from '../../store/slices/posSlice';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const CategoryManagement = () => {
  const dispatch = useDispatch();
  const { categories } = useSelector(state => state.pos);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', targetStation: 'KITCHEN' });

  const handleSave = async () => {
    try {
      await adminAPI.createCategory(formData);
      toast.success('Category created successfully');
      setShowModal(false);
      setFormData({ name: '', targetStation: 'KITCHEN' });
    } catch (error) {
      toast.error('Failed to create category');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await adminAPI.deleteCategory(id);
        toast.success('Category deleted successfully');
      } catch (error) {
        toast.error('Delete failed');
      }
    }
  };

  return (
    <Card>
      <Card.Header className="d-flex justify-content-between align-items-center">
        <h5 className="mb-0">Category Management</h5>
        <Button size="sm" onClick={() => setShowModal(true)}>+ Add Category</Button>
      </Card.Header>
      <Card.Body>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Target Station</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(cat => (
              <tr key={cat.id}>
                <td>{cat.id}</td>
                <td>{cat.name}</td>
                <td>{cat.targetStation}</td>
                <td>
                  <Button 
                    variant="outline-danger" 
                    size="sm"
                    onClick={() => handleDelete(cat.id)}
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
          <Modal.Title>Add Category</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Category Name</Form.Label>
              <Form.Control
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Target Station</Form.Label>
              <Form.Select
                value={formData.targetStation}
                onChange={(e) => setFormData({ ...formData, targetStation: e.target.value })}
              >
                <option value="KITCHEN">Kitchen</option>
                <option value="DRINK">Drink Station</option>
                <option value="BBQ">BBQ Station</option>
              </Form.Select>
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

export default CategoryManagement;