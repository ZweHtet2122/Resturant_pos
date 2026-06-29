import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, Button, Table, Modal, Form, Badge } from 'react-bootstrap';
import { setStaff } from '../../store/slices/posSlice';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const StaffManagement = () => {
  const dispatch = useDispatch();
  const { staff } = useSelector(state => state.pos);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    role: 'STAFF',
    active: true
  });

  const handleSave = async () => {
    try {
      await adminAPI.createUser(formData);
      toast.success('Staff member created successfully');
      setShowModal(false);
      setFormData({ username: '', password: '', fullName: '', role: 'STAFF', active: true });
    } catch (error) {
      toast.error('Failed to create staff');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await adminAPI.deleteUser(id);
        toast.success('Staff deleted successfully');
      } catch (error) {
        toast.error('Delete failed');
      }
    }
  };

  return (
    <Card>
      <Card.Header className="d-flex justify-content-between align-items-center">
        <h5 className="mb-0">Staff Management</h5>
        <Button size="sm" onClick={() => setShowModal(true)}>+ Add Staff</Button>
      </Card.Header>
      <Card.Body>
        <Table striped bordered hover responsive>
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Full Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map(member => (
              <tr key={member.id}>
                <td>{member.id}</td>
                <td>{member.username}</td>
                <td>{member.fullName}</td>
                <td><Badge bg="info">{member.role}</Badge></td>
                <td>
                  <Badge bg={member.active ? 'success' : 'danger'}>
                    {member.active ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td>
                  <Button 
                    variant="outline-danger" 
                    size="sm"
                    onClick={() => handleDelete(member.id)}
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
          <Modal.Title>Add Staff Member</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <Form.Control
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Full Name</Form.Label>
              <Form.Control
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Role</Form.Label>
              <Form.Select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Admin</option>
                <option value="KITCHEN">Kitchen</option>
                <option value="DRINK">Drink Station</option>
                <option value="BBQ">BBQ Station</option>
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Check
                type="checkbox"
                label="Active"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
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

export default StaffManagement;