import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Row, Col, Card, Nav, Button, Table, Modal, Form, Badge, Spinner } from 'react-bootstrap';
import { adminAPI } from '../services/api';
import { setTables, setProducts, setCategories, setStaff, setSalesData, setLoading } from '../store/slices/posSlice';
import toast from 'react-hot-toast';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const { tables, products, categories, staff, salesData, isLoading } = useSelector(state => state.pos);

  const [activeTab, setActiveTab] = useState('overview');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); 
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  
  const [chartLabels, setChartLabels] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  const [chartValues, setChartValues] = useState([0, 0, 0, 0, 0, 0, 0]);

  const fetchAllData = useCallback(async () => {
    dispatch(setLoading(true));
    try {
      const [tablesRes, productsRes, categoriesRes, staffRes, revRes, salesRes] = await Promise.all([
        adminAPI.getTables(),
        adminAPI.getProducts(),
        adminAPI.getCategories(),
        adminAPI.getUsers(),
        adminAPI.getRevenue().catch(() => ({ data: { todayRevenue: 0 } })),
        adminAPI.getDailySales().catch(() => ({ data: {} }))
      ]);

      dispatch(setTables(tablesRes.data || []));
      const normProducts = (productsRes.data || []).map(p => ({
        ...p,
        isAvailable: p.isAvailable === true || p.available === true,
        imageUrl: p.imageUrl || null
      }));
      dispatch(setProducts(normProducts));
      dispatch(setCategories(categoriesRes.data || []));
      dispatch(setStaff(staffRes.data || []));
      
      const todayRevenue = revRes.data?.todayRevenue ?? 0;
      dispatch(setSalesData({ todaySales: todayRevenue }));
      
      const salesMap = salesRes.data || {};
      const labels = Object.keys(salesMap).sort();
      if (labels.length > 0) {
        setChartLabels(labels);
        setChartValues(labels.map(l => salesMap[l]));
      } else {
        setChartLabels(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
        setChartValues([120, 200, 150, 300, 250, 400, 380]);
      }
      
    } catch (e) {
      console.error(e);
      toast.error('Failed to sync data with server');
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    
    if (item) {
      if (type === 'product') {
        setFormData({
          ...item,
          categoryId: item.category?.id || item.category,
          isAvailable: item.isAvailable === true || item.available === true,
          imageUrl: item.imageUrl || ''
        });
        setImagePreview(item.imageUrl || null);
      } else {
        setFormData({ ...item });
        setImagePreview(null);
      }
    } else {
      if (type === 'product') {
        setFormData({ name: '', price: 0, description: '', stockQuantity: 0, isAvailable: true, categoryId: '', imageUrl: '' });
        setImagePreview(null);
      } else if (type === 'table') {
        setFormData({ tableNumber: '', capacity: 4 });
      } else if (type === 'category') {
        setFormData({ name: '', targetStation: 'KITCHEN' });
      } else {
        setFormData({ username: '', password: '', fullName: '', role: 'STAFF', active: true });
      }
      setImagePreview(null);
    }
    setShowModal(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setFormData({ ...formData, imageUrl: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    try {
      if (modalType === 'product') {
        const payload = { 
          ...formData, 
          category: { id: formData.categoryId },
          available: formData.isAvailable, 
          isAvailable: formData.isAvailable,
          imageUrl: formData.imageUrl || null
        };
        if (editingItem) await adminAPI.updateProduct(editingItem.id, payload);
        else await adminAPI.createProduct(payload);
      } 
      else if (modalType === 'table') await adminAPI.createTable(formData);
      else if (modalType === 'category') {
        if (editingItem) await adminAPI.updateCategory(editingItem.id, formData);
        else await adminAPI.createCategory(formData);
      } 
      else if (modalType === 'staff') {
        if (editingItem) await adminAPI.updateUser(editingItem.id, formData);
        else await adminAPI.createUser(formData);
      }
      
      toast.success(`${modalType} saved successfully!`);
      setShowModal(false);
      fetchAllData();
    } catch (e) {
      toast.error(`Failed to save ${modalType}`);
    }
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
    try {
      if (type === 'table') await adminAPI.deleteTable(id);
      if (type === 'product') await adminAPI.deleteProduct(id);
      if (type === 'category') await adminAPI.deleteCategory(id);
      if (type === 'staff') await adminAPI.deleteUser(id);
      toast.success('Deleted successfully');
      fetchAllData();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const chartData = {
    labels: chartLabels,
    datasets: [{
      label: 'Revenue ($)',
      data: chartValues,
      borderColor: 'rgb(220, 53, 69)',
      backgroundColor: 'rgba(220, 53, 69, 0.1)',
      tension: 0.4,
      fill: true
    }]
  };

  const safeTodaySales = typeof salesData?.todaySales === 'number' ? salesData.todaySales : 0;

  return (
    <div className="d-flex min-vh-100 bg-light">
      
      {/* Sidebar */}
      <div className="bg-dark text-white p-4 d-flex flex-column shadow-lg" style={{ width: '280px', zIndex: 10 }}>
        <div className="mb-5 px-2 mt-2">
          <h3 className="fw-bold text-white mb-0">🛡️ Admin OS</h3>
          <small className="text-secondary fw-semibold">Restaurant Manager</small>
        </div>
        
        <Nav className="flex-column gap-3 mb-auto">
          <Nav.Link className={`text-white rounded-3 px-3 py-2 fw-semibold ${activeTab === 'overview' ? 'bg-danger shadow-sm' : 'opacity-75'}`} onClick={() => setActiveTab('overview')}>📊 Overview</Nav.Link>
          <Nav.Link className={`text-white rounded-3 px-3 py-2 fw-semibold ${activeTab === 'products' ? 'bg-danger shadow-sm' : 'opacity-75'}`} onClick={() => setActiveTab('products')}>🍔 Products</Nav.Link>
          <Nav.Link className={`text-white rounded-3 px-3 py-2 fw-semibold ${activeTab === 'categories' ? 'bg-danger shadow-sm' : 'opacity-75'}`} onClick={() => setActiveTab('categories')}>📁 Categories</Nav.Link>
          <Nav.Link className={`text-white rounded-3 px-3 py-2 fw-semibold ${activeTab === 'tables' ? 'bg-danger shadow-sm' : 'opacity-75'}`} onClick={() => setActiveTab('tables')}>🍽️ Tables</Nav.Link>
          <Nav.Link className={`text-white rounded-3 px-3 py-2 fw-semibold ${activeTab === 'staff' ? 'bg-danger shadow-sm' : 'opacity-75'}`} onClick={() => setActiveTab('staff')}>👥 Staff</Nav.Link>
        </Nav>
        
        <Button variant="outline-light" className="mt-4 rounded-pill fw-bold border-2" onClick={() => { localStorage.clear(); window.location.href = '/'; }}>
          🚪 Logout
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-grow-1 p-5 overflow-auto" style={{ height: '100vh' }}>
        
        {isLoading ? (
          <div className="d-flex align-items-center justify-content-center h-100"><Spinner animation="border" variant="danger" /></div>
        ) : (
          <>
            {/* Overview Tab (unchanged) */}
            {activeTab === 'overview' && (
              <div className="fade-in">
                <h2 className="fw-bold mb-4 text-dark">Dashboard Overview</h2>
                <Row className="g-4 mb-5">
                  <Col md={3}>
                    <Card className="border-0 shadow-sm rounded-4 bg-danger text-white h-100">
                      <Card.Body className="p-4 d-flex flex-column justify-content-center">
                        <h6 className="fw-semibold text-white-50 text-uppercase tracking-wide">Today's Revenue</h6>
                        <h2 className="fw-bold mb-0 display-6">${safeTodaySales.toFixed(2)}</h2>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="border-0 shadow-sm rounded-4 bg-white h-100">
                      <Card.Body className="p-4 d-flex flex-column justify-content-center">
                        <h6 className="fw-semibold text-muted text-uppercase tracking-wide">Active Products</h6>
                        <h2 className="fw-bold mb-0 text-dark display-6">{products.filter(p => p.isAvailable).length}</h2>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="border-0 shadow-sm rounded-4 bg-white h-100">
                      <Card.Body className="p-4 d-flex flex-column justify-content-center">
                        <h6 className="fw-semibold text-muted text-uppercase tracking-wide">Total Tables</h6>
                        <h2 className="fw-bold mb-0 text-dark display-6">{tables.length}</h2>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="border-0 shadow-sm rounded-4 bg-white h-100">
                      <Card.Body className="p-4 d-flex flex-column justify-content-center">
                        <h6 className="fw-semibold text-muted text-uppercase tracking-wide">Total Staff</h6>
                        <h2 className="fw-bold mb-0 text-dark display-6">{staff.length}</h2>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>
                <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
                    <h5 className="fw-bold mb-4 text-dark">Sales Trend (Daily)</h5>
                    <div style={{ height: '300px' }}><Line data={chartData} options={{ maintainAspectRatio: false }} /></div>
                </Card>
              </div>
            )}

            {/* Products Tab (unchanged) */}
            {activeTab === 'products' && (
              <Card className="border-0 shadow-sm rounded-4 fade-in">
                <Card.Header className="bg-white border-0 pt-4 pb-3 px-4 d-flex justify-content-between align-items-center">
                  <h4 className="fw-bold text-dark mb-0">Menu Products</h4>
                  <Button variant="danger" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => openModal('product')}>+ Add Product</Button>
                </Card.Header>
                <Card.Body className="p-0">
                  <Table hover responsive className="align-middle mb-0">
                    <thead className="bg-light text-secondary">
                      <tr>
                        <th className="ps-4 py-3">Image</th>
                        <th className="ps-4 py-3">Name</th>
                        <th className="py-3">Category</th>
                        <th className="py-3">Price</th>
                        <th className="py-3 text-center">Stock</th>
                        <th className="py-3 text-center">Status</th>
                        <th className="pe-4 py-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(p => (
                        <tr key={p.id}>
                          <td className="ps-4" style={{ width: '70px' }}>
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt={p.name} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} />
                            ) : (
                              <div style={{ width: '50px', height: '50px', background: '#f0f0f0', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>📷</div>
                            )}
                          </td>
                          <td className="fw-bold text-dark">{p.name}</td>
                          <td className="text-secondary fw-semibold">{p.category?.name || p.category}</td>
                          <td className="fw-bold text-success">${p.price?.toFixed(2)}</td>
                          <td className="text-center fw-semibold text-secondary">{p.stockQuantity}</td>
                          <td className="text-center">
                            <Badge bg={p.isAvailable ? 'success' : 'danger'} className="rounded-pill px-3 py-2">
                              {p.isAvailable ? 'Available' : 'Out of Stock'}
                            </Badge>
                           </td>
                          <td className="pe-4 text-end">
                            <Button variant="light" size="sm" className="me-2 rounded-circle shadow-sm" onClick={() => openModal('product', p)}>✏️</Button>
                            <Button variant="light" size="sm" className="rounded-circle shadow-sm" onClick={() => handleDelete('product', p.id)}>🗑️</Button>
                           </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            )}

            {/* Categories Tab (unchanged) */}
            {activeTab === 'categories' && (
              <Card className="border-0 shadow-sm rounded-4 fade-in">
                <Card.Header className="bg-white border-0 pt-4 pb-3 px-4 d-flex justify-content-between align-items-center">
                  <h4 className="fw-bold text-dark mb-0">Menu Categories</h4>
                  <Button variant="danger" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => openModal('category')}>+ Add Category</Button>
                </Card.Header>
                <Card.Body className="p-0">
                  <Table hover responsive className="align-middle mb-0">
                    <thead className="bg-light text-secondary">
                      <tr>
                        <th className="ps-4 py-3">ID</th>
                        <th className="py-3">Name</th>
                        <th className="py-3">Target Station</th>
                        <th className="pe-4 py-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map(c => (
                        <tr key={c.id}>
                          <td className="ps-4 fw-bold text-secondary">#{c.id}</td>
                          <td className="fw-bold text-dark">{c.name}</td>
                          <td><Badge bg="dark" className="rounded-pill px-3 py-2">{c.targetStation || 'KITCHEN'}</Badge></td>
                          <td className="pe-4 text-end">
                            <Button variant="light" size="sm" className="me-2 rounded-circle shadow-sm" onClick={() => openModal('category', c)}>✏️</Button>
                            <Button variant="light" size="sm" className="rounded-circle shadow-sm" onClick={() => handleDelete('category', c.id)}>🗑️</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            )}

            {/* Tables Tab – WITH ASSIGN WAITER */}
            {activeTab === 'tables' && (
              <Card className="border-0 shadow-sm rounded-4 fade-in">
                <Card.Header className="bg-white border-0 pt-4 pb-3 px-4 d-flex justify-content-between align-items-center">
                  <h4 className="fw-bold text-dark mb-0">Restaurant Tables</h4>
                  <Button variant="danger" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => openModal('table')}>+ Add Table</Button>
                </Card.Header>
                <Card.Body className="p-0">
                  <Table hover responsive className="align-middle mb-0">
                    <thead className="bg-light text-secondary">
                      <tr>
                        <th className="ps-4 py-3">Table #</th>
                        <th className="py-3 text-center">Capacity</th>
                        <th className="py-3 text-center">Status</th>
                        <th className="py-3">Assigned Waiters</th>
                        <th className="pe-4 py-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tables.map(table => (
                        <tr key={table.id}>
                          <td className="ps-4 fw-bold text-dark">Table {table.tableNumber}</td>
                          <td className="text-center fw-semibold text-secondary">{table.capacity} Guests</td>
                          <td className="text-center">
                            <Badge bg={table.status === 'AVAILABLE' ? 'success' : table.status === 'OCCUPIED' ? 'warning' : 'danger'} className="rounded-pill px-3 py-2">{table.status}</Badge>
                          </td>
                          <td>
                            <div className="d-flex flex-wrap gap-1">
                              {table.assignedWaiters?.map(waiter => (
                                <Badge key={waiter.id} bg="info" className="me-1 py-2 px-3 rounded-pill">
                                  {waiter.username}
                                  <Button 
                                    variant="link" 
                                    size="sm" 
                                    className="p-0 ms-2 text-white" 
                                    onClick={() => adminAPI.removeWaiter(table.id, waiter.id).then(() => fetchAllData())}
                                    style={{ textDecoration: 'none' }}
                                  >
                                    ✕
                                  </Button>
                                </Badge>
                              ))}
                              <Form.Select
                                size="sm"
                                className="mt-1 w-auto d-inline-block"
                                style={{ width: 'auto', minWidth: '120px' }}
                                onChange={async (e) => {
                                  const userId = parseInt(e.target.value);
                                  if (userId) {
                                    await adminAPI.assignWaiter(table.id, userId);
                                    fetchAllData();
                                    toast.success('Waiter assigned');
                                  }
                                  e.target.value = '';
                                }}
                                value=""
                              >
                                <option value="">Assign waiter...</option>
                                {staff?.filter(s => s.role === 'STAFF' || s.role === 'ADMIN').map(w => (
                                  <option key={w.id} value={w.id}>{w.username}</option>
                                ))}
                              </Form.Select>
                            </div>
                          </td>
                          <td className="pe-4 text-end">
                            <Button variant="light" size="sm" className="rounded-circle shadow-sm" onClick={() => handleDelete('table', table.id)}>🗑️</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            )}

            {/* Staff Tab (unchanged) */}
            {activeTab === 'staff' && (
              <Card className="border-0 shadow-sm rounded-4 fade-in">
                <Card.Header className="bg-white border-0 pt-4 pb-3 px-4 d-flex justify-content-between align-items-center">
                  <h4 className="fw-bold text-dark mb-0">Staff & Users</h4>
                  <Button variant="danger" className="rounded-pill px-4 fw-bold shadow-sm" onClick={() => openModal('staff')}>+ Add User</Button>
                </Card.Header>
                <Card.Body className="p-0">
                  <Table hover responsive className="align-middle mb-0">
                    <thead className="bg-light text-secondary">
                      <tr>
                        <th className="ps-4 py-3">Full Name</th>
                        <th className="py-3">Username</th>
                        <th className="py-3 text-center">Role</th>
                        <th className="py-3 text-center">Account Status</th>
                        <th className="pe-4 py-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {staff.map(s => (
                        <tr key={s.id}>
                          <td className="ps-4 fw-bold text-dark">{s.fullName}</td>
                          <td className="text-secondary fw-semibold">@{s.username}</td>
                          <td className="text-center"><Badge bg="primary" className="rounded-pill px-3 py-2">{s.role}</Badge></td>
                          <td className="text-center">
                            <Badge bg={s.active !== false ? 'success' : 'secondary'} className="rounded-pill px-3 py-2">
                              {s.active !== false ? 'Active' : 'Disabled'}
                            </Badge>
                          </td>
                          <td className="pe-4 text-end">
                            <Button variant="light" size="sm" className="me-2 rounded-circle shadow-sm" onClick={() => openModal('staff', s)}>✏️</Button>
                            <Button variant="light" size="sm" className="rounded-circle shadow-sm" onClick={() => handleDelete('staff', s.id)}>🗑️</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Modal for Add/Edit (unchanged) */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size={modalType === 'product' ? 'lg' : 'md'}>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold text-capitalize text-dark">{editingItem ? 'Edit' : 'Add'} {modalType}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="pt-4">
          <Form>
            {/* Product Form */}
            {modalType === 'product' && (
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Product Name</Form.Label>
                    <Form.Control type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Category</Form.Label>
                    <Form.Select value={formData.categoryId || ''} onChange={e => setFormData({...formData, categoryId: e.target.value})} className="rounded-3 shadow-sm">
                      <option value="">Select Category...</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Price ($)</Form.Label>
                    <Form.Control type="number" step="0.01" value={formData.price || ''} onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Initial Stock Quantity</Form.Label>
                    <Form.Control type="number" value={formData.stockQuantity || 0} onChange={e => setFormData({...formData, stockQuantity: parseInt(e.target.value)})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-secondary">Description</Form.Label>
                    <Form.Control as="textarea" rows={2} value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Product Image</Form.Label>
                    <Form.Control type="file" accept="image/*" onChange={handleImageChange} className="rounded-3 shadow-sm" />
                    {imagePreview && (
                      <div className="mt-2">
                        <img src={imagePreview} alt="Preview" style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px' }} />
                      </div>
                    )}
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <div className="bg-light p-3 rounded-4 d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark">Item Availability Status</span>
                    <Form.Check type="switch" id="availability-switch" label={formData.isAvailable ? "Available for Sale" : "Out of Stock"} checked={formData.isAvailable || false} onChange={e => setFormData({...formData, isAvailable: e.target.checked})} className="fw-bold text-danger fs-5" />
                  </div>
                </Col>
              </Row>
            )}

            {/* Table Form */}
            {modalType === 'table' && (
              <Row>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Table Number / Label</Form.Label>
                    <Form.Control type="text" value={formData.tableNumber || ''} onChange={e => setFormData({...formData, tableNumber: e.target.value})} className="rounded-3 shadow-sm" placeholder="e.g. 10" />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Guest Capacity</Form.Label>
                    <Form.Control type="number" value={formData.capacity || 4} onChange={e => setFormData({...formData, capacity: parseInt(e.target.value)})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
              </Row>
            )}

            {/* Category Form */}
            {modalType === 'category' && (
              <Row>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Category Name</Form.Label>
                    <Form.Control type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="rounded-3 shadow-sm" placeholder="e.g. Appetizers"/>
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Routing Station</Form.Label>
                    <Form.Select value={formData.targetStation || 'KITCHEN'} onChange={e => setFormData({...formData, targetStation: e.target.value})} className="rounded-3 shadow-sm">
                      <option value="KITCHEN">🍳 Kitchen Station</option>
                      <option value="DRINK">🥤 Drink Station</option>
                      <option value="BBQ">🔥 BBQ Station</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
            )}

            {/* Staff Form */}
            {modalType === 'staff' && (
              <Row>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Full Name</Form.Label>
                    <Form.Control type="text" value={formData.fullName || ''} onChange={e => setFormData({...formData, fullName: e.target.value})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Username</Form.Label>
                    <Form.Control type="text" value={formData.username || ''} onChange={e => setFormData({...formData, username: e.target.value})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold text-secondary">Password {!editingItem ? '*' : '(Leave blank to keep)'}</Form.Label>
                    <Form.Control type="password" value={formData.password || ''} onChange={e => setFormData({...formData, password: e.target.value})} className="rounded-3 shadow-sm" />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-4">
                    <Form.Label className="fw-semibold text-secondary">Access Level (Role)</Form.Label>
                    <Form.Select value={formData.role || 'STAFF'} onChange={e => setFormData({...formData, role: e.target.value})} className="rounded-3 shadow-sm">
                      <option value="STAFF">Staff (Waiter)</option>
                      <option value="ADMIN">Administrator</option>
                      <option value="KITCHEN">Kitchen Staff</option>
                      <option value="DRINK">Drink Station</option>
                      <option value="BBQ">BBQ Station</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <div className="bg-light p-3 rounded-4 d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark">User Account Status</span>
                    <Form.Check type="switch" label={formData.active !== false ? "Active" : "Disabled"} checked={formData.active !== false} onChange={e => setFormData({...formData, active: e.target.checked})} className="fw-bold text-primary fs-5" />
                  </div>
                </Col>
              </Row>
            )}
          </Form>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0">
          <Button variant="light" className="rounded-pill px-4 fw-bold" onClick={() => setShowModal(false)}>Cancel</Button>
          <Button variant="danger" className="rounded-pill px-5 fw-bold shadow-sm" onClick={handleSave}>Save {modalType}</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AdminDashboard;