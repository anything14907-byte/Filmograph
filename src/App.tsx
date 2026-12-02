import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { MiniPlayer } from './components/MiniPlayer';
import { UploadModal } from './components/UploadModal';
import { ShortcutModal } from './components/ShortcutModal';
import { Home } from './pages/Home';
import { Watch } from './pages/Watch';
import { Channel } from './pages/Channel';
import { Upload } from './pages/Upload';

const AppShell: React.FC = () => {
  const { isUploadModalOpen, setIsUploadModalOpen } = useApp();

  return (
    <>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/watch/:id" element={<Watch />} />
          <Route path="/channel/:id" element={<Channel />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <MiniPlayer />
      <UploadModal
        mode="modal"
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />
      <ShortcutModal />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
};

export default App;
