import axios from 'axios';

// ==================== LOGIN INSTANCE (NO INTERCEPTORS) ====================
const loginApi = axios.create({
    baseURL: 'http://localhost:8080/api',
    headers: { 'Content-Type': 'application/json' },
});

const api = axios.create({
    baseURL: 'http://localhost:8080/api',
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(function(config) {
    const token = localStorage.getItem('token');
    const guestToken = localStorage.getItem('guestToken');
    if (token && (config.url.includes('/admin') || config.url.includes('/staff') || config.url.includes('/station')) && !config.url.includes('/auth/login')) {
        config.headers.Authorization = 'Basic ' + token;
    }
    if (guestToken && config.url.includes('/guest')) {
        config.headers['X-Guest-Token'] = guestToken;
    }
    return config;
});
// Response interceptor (global 401 handling – but never redirect on login 401)
api.interceptors.response.use(
    function(response) { return response; },
    function(error) {
        if (error.response && error.response.status === 401 && error.config && error.config.url && !error.config.url.includes('/auth/login')) {
            localStorage.clear();
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

// ========== AUTH (uses clean loginApi) ==========
export const authAPI = {
    staffLogin: (username, password) => loginApi.post('/auth/login', { username, password }),
    verifyOTP: (tableId, otp, name) => api.post('/auth/verify-otp', { tableId, otp, name }),
};

// ========== GUEST ==========

export const guestAPI = {
    getTable: (tableId) => api.get(`/guest/tables/${tableId}`),
    scanTable: (tableId) => api.post(`/guest/tables/${tableId}/scan`),
    getMenu: () => api.get('/guest/menu'),
    placeOrder: (productIds) => api.post('/guest/order', productIds),
    getBill: () => api.get('/guest/bill'),
    callWaiter: () => api.post('/guest/call-waiter'),
    requestPayment: () => api.post('/guest/request-payment'),


};

// ========== STAFF ==========
export const staffAPI = {
    getTables: () => api.get('/staff/tables'),
    generateOTP: (tableId, waiterUsername) => api.post(`/staff/tables/${tableId}/otp`, { waiterUsername }),
    checkout: (tableId, paymentMethod) => api.post(`/staff/tables/${tableId}/checkout`, { paymentMethod }),
    getTableOrders: (tableId) => api.get(`/staff/tables/${tableId}/orders`),
    updateTableStatus: (tableId, status) => api.put(`/staff/tables/${tableId}/status`, { status }),
};

// ========== ADMIN ==========
export const adminAPI = {
    uploadProductImage: (productId, formData) => api.post(`/admin/products/${productId}/image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    getTables: () => api.get('/admin/tables'),
    createTable: (table) => api.post('/admin/tables', table),
    deleteTable: (id) => api.delete(`/admin/tables/${id}`),
    getProducts: () => api.get('/admin/products'),
    createProduct: (product) => api.post('/admin/products', product),
    updateProduct: (id, product) => api.put(`/admin/products/${id}`, product),
    deleteProduct: (id) => api.delete(`/admin/products/${id}`),
    getCategories: () => api.get('/admin/categories'),
    createCategory: (cat) => api.post('/admin/categories', cat),
    updateCategory: (id, cat) => api.put(`/admin/categories/${id}`, cat),
    deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
    getUsers: () => api.get('/admin/users'),
    createUser: (user) => api.post('/admin/users', user),
    updateUser: (id, user) => api.put(`/admin/users/${id}`, user),
    deleteUser: (id) => api.delete(`/admin/users/${id}`),
    getRevenue: () => api.get('/admin/revenue'),
    getDailySales: () => api.get('/admin/sales/daily'),
    getMonthlySales: () => api.get('/admin/sales/monthly'),
    getYearlySales: () => api.get('/admin/sales/yearly'),
    assignWaiter: (tableId, userId) => api.post(`/admin/tables/${tableId}/assign-waiter/${userId}`),
    removeWaiter: (tableId, userId) => api.delete(`/admin/tables/${tableId}/remove-waiter/${userId}`),
};

// ========== STATION ==========
export const stationAPI = {
    getStationOrders: (station) => api.get(`/station/${station}/orders`),
    markItemReady: (itemId) => api.post(`/station/items/${itemId}/ready`),

};

export default api;