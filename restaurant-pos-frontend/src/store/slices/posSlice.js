import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    tables: [],
    products: [],
    categories: [],
    staff: [],
    notifications: [],
    currentOrder: [],
    salesData: { todaySales: 0 },
    salesHistory: { daily: { labels: [], values: [] }, monthly: { labels: [], values: [] }, yearly: { labels: [], values: [] } },
    isLoading: false,
    error: null,
};

const posSlice = createSlice({
    name: 'pos',
    initialState,
    reducers: {
        setTables: (state, action) => { state.tables = action.payload; },
        setProducts: (state, action) => { state.products = action.payload; },
        setCategories: (state, action) => { state.categories = action.payload; },
        setStaff: (state, action) => { state.staff = action.payload; },
        addNotification: (state, action) => {
            const incoming = action.payload;
            const exists = state.notifications.some(n => n.tableId === incoming.tableId && n.type === incoming.type && Math.abs((n.timestamp || 0) - (incoming.timestamp || 0)) < 5000);
            if (!exists) state.notifications.unshift(incoming);
        },
        clearNotifications: (state) => { state.notifications = []; },
        addToOrder: (state, action) => {
            const existing = state.currentOrder.find(item => item.id === action.payload.id);
            if (existing) existing.quantity++;
            else state.currentOrder.push({...action.payload, quantity: 1 });
        },
        removeFromOrder: (state, action) => { state.currentOrder = state.currentOrder.filter(item => item.id !== action.payload); },
        updateOrderQuantity: (state, action) => {
            const { id, quantity } = action.payload;
            const item = state.currentOrder.find(i => i.id === id);
            if (item) item.quantity = Math.max(0, quantity);
            if (item && item.quantity === 0) state.currentOrder = state.currentOrder.filter(i => i.id !== id);
        },
        clearOrder: (state) => { state.currentOrder = []; },
        setSalesData: (state, action) => { state.salesData = {...state.salesData, ...action.payload }; },
        setDailySales: (state, action) => { state.salesHistory.daily = action.payload; },
        setMonthlySales: (state, action) => { state.salesHistory.monthly = action.payload; },
        setYearlySales: (state, action) => { state.salesHistory.yearly = action.payload; },
        setLoading: (state, action) => { state.isLoading = action.payload; },
        setError: (state, action) => { state.error = action.payload; },
        updateTableStatus: (state, action) => {
            const { id, status } = action.payload;
            const table = state.tables.find(t => t.id === id);
            if (table) table.status = status;
        },
    },
});

export const {
    setTables,
    setProducts,
    setCategories,
    setStaff,
    addNotification,
    clearNotifications,
    addToOrder,
    removeFromOrder,
    updateOrderQuantity,
    clearOrder,
    setSalesData,
    setDailySales,
    setMonthlySales,
    setYearlySales,
    setLoading,
    setError,
    updateTableStatus,
} = posSlice.actions;
export default posSlice.reducer;