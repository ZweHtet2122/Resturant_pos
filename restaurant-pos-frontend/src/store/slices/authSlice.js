import { createSlice } from '@reduxjs/toolkit';

const getToken = () => localStorage.getItem('token');
const getGuestToken = () => localStorage.getItem('guestToken');
const getUser = () => {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
};
const getRole = () => localStorage.getItem('role');

const initialState = {
    token: getToken(),
    guestToken: getGuestToken(),
    user: getUser(),
    role: getRole(),
    guestName: localStorage.getItem('guestName'),
    tableId: localStorage.getItem('tableId'),
    isAuthenticated: !!getToken(),
    isGuestAuthenticated: !!getGuestToken(),
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (state, action) => {
            const { token, user, role } = action.payload;
            state.token = token;
            state.user = user;
            state.role = role;
            state.isAuthenticated = true; // ✅ force true
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            localStorage.setItem('role', role);
        },
        setGuestCredentials: (state, action) => {
            const { guestToken, guestName, tableId } = action.payload;
            state.guestToken = guestToken;
            state.guestName = guestName;
            state.tableId = tableId;
            state.isGuestAuthenticated = true;
            localStorage.setItem('guestToken', guestToken);
            localStorage.setItem('guestName', guestName);
            localStorage.setItem('tableId', tableId);
        },
        logout: (state) => {
            state.token = null;
            state.user = null;
            state.role = null;
            state.isAuthenticated = false;
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('role');
        },
        guestLogout: (state) => {
            state.guestToken = null;
            state.guestName = null;
            state.tableId = null;
            state.isGuestAuthenticated = false;
            localStorage.removeItem('guestToken');
            localStorage.removeItem('guestName');
            localStorage.removeItem('tableId');
        },
    },
});

export const { setCredentials, setGuestCredentials, logout, guestLogout } = authSlice.actions;
export default authSlice.reducer;