import React from 'react';
import { ICLIProvider } from './context/ICLIContext';
import { Layout } from './components/Layout';

export default function App() {
  return (
    <ICLIProvider>
      <Layout />
    </ICLIProvider>
  );
}
