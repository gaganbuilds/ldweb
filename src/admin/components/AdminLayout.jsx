import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import { AdminToastProvider } from './AdminUI';
import '../styles/admin.css';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <AdminToastProvider>
      <div className="admin-app">
        <div className="admin-layout">
          <AdminSidebar
            isOpen={sidebarOpen}
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((v) => !v)}
            onClose={() => setSidebarOpen(false)}
          />
          <main className="admin-main">
            <AdminHeader onMenuClick={() => setSidebarOpen(true)} />
            <div className="admin-content">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </AdminToastProvider>
  );
}
