// src/components/Router.jsx
import React from 'react';
import { BrowserRouter } from 'react-router-dom';

const Router = ({ children }) => {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      {children}
    </BrowserRouter>
  );
};

export default Router;