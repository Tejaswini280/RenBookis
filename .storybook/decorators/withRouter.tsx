import React from 'react';
import { BrowserRouter } from 'react-router-dom';

export const withRouter = (Story: React.ComponentType) => (
  <BrowserRouter>
    <Story />
  </BrowserRouter>
);
