import { configureStore } from '@reduxjs/toolkit';
import posReducer from './slices/posSlice';
import authReducer from './slices/authSlice';

export const store = configureStore({
    reducer: {
        pos: posReducer,
        auth: authReducer,
    },
});