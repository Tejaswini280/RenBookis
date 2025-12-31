import React from 'react';

export const withThemeProvider = (Story: React.ComponentType) => (
  <div className="min-h-screen bg-background text-foreground">
    <Story />
  </div>
);