import React from 'react';
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Trees,
  User,
  LogOut,
  Globe,
  ExternalLink,
  Flag
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

// Label peran pengelola untuk blok akun sidebar (nilai role dari backend).
const LABEL_ROLE = {
  admin: 'Admin Pengelola',
  dinas: 'Petugas Dinas',
};

export const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="admin-shell" style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-surface)' }}>
      {/* SIDEBAR ADMIN */}
      <aside
        style={{
          width: '260px',
          backgroundColor: 'var(--color-surface)',
          borderRight: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 40
        }}
      >
        <div>
          {/* Sidebar Header Brand */}
          <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Logo size="md" to="/dashboard" subtitle="Halaman Admin" />
          </div>

          {/* Navigation Links */}
          <div style={{ padding: '16px 12px' }}>
            <span className="text-caption" style={{ fontWeight: 700, padding: '0 12px 8px', display: 'block', color: 'var(--color-text-muted)' }}>
              ADMINISTRASI
            </span>
            <nav className="admin-nav" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <NavLink
                to="/dashboard"
                end
                className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              >
                <LayoutDashboard size={18} /> Dashboard
              </NavLink>
              <NavLink
                to="/dashboard/moderasi"
                className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              >
                <ClipboardList size={18} /> Daftar Laporan
              </NavLink>
              <NavLink
                to="/dashboard/laporan-terflag"
                className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              >
                <Flag size={18} /> Laporan Ditandai
              </NavLink>
              <NavLink
                to="/dashboard/fasilitas"
                className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              >
                <Trees size={18} /> Kelola Fasilitas
              </NavLink>
              <NavLink
                to="/dashboard/kelola-admin"
                className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              >
                <User size={18} /> Kelola Admin
              </NavLink>
            </nav>
          </div>
        </div>

        {/* Sidebar Footer User Profile */}
        <div style={{ padding: '16px', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
              <User size={20} />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--color-text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || user?.email || 'Petugas'}
              </div>
              <span className="text-caption" style={{ display: 'block' }}>
                {LABEL_ROLE[user?.role] || 'Pengelola'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login-pemerintah');
            }}
            style={{
              width: '100%',
              padding: '6px 12px',
              borderRadius: 'var(--radius-pill)',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-main)',
              color: 'var(--color-danger)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <LogOut size={14} /> Keluar Admin
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT CONTAINER */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Header Bar */}
        <header
          style={{
            height: '64px',
            backgroundColor: 'var(--color-surface)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            position: 'sticky',
            top: 0,
            zIndex: 30
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/home" target="_blank" style={{ fontSize: '13px', color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Globe size={14} /> Lihat Situs Publik <ExternalLink size={12} />
            </Link>
          </div>
        </header>

        {/* Outlet Content */}
        <main style={{ flex: '0 0 auto', padding: '24px', backgroundColor: 'var(--color-bg-main)' }}>
          <Outlet />
        </main>
      </div>

      <style>{`
        .admin-nav-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border-radius: var(--radius-md);
          font-size: 14px;
          font-weight: 500;
          color: var(--color-text-muted);
          text-decoration: none;
          transition: all var(--transition-fast);
        }
        .admin-nav-item:hover {
          background-color: var(--color-bg-main);
          color: var(--color-primary);
        }
        .admin-nav-item.active {
          background-color: var(--color-primary);
          color: white;
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .admin-shell {
            display: block !important;
          }

          .admin-shell > aside {
            position: relative !important;
            width: 100% !important;
            height: auto !important;
            border-right: 0 !important;
            border-bottom: 1px solid var(--color-border);
          }

          .admin-shell > div {
            width: 100% !important;
          }

          .admin-shell > div > main {
            padding: 16px !important;
          }

          /* Menu admin dibungkus agar lima item tidak memakan tinggi sidebar
             dan item aktif tetap terlihat tanpa digeser. */
          .admin-shell .admin-nav {
            flex-direction: row !important;
            flex-wrap: wrap;
            gap: 6px !important;
            padding-bottom: 4px;
          }

          .admin-shell .admin-nav-item {
            flex: none;
            white-space: nowrap;
            padding: 8px 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default AdminLayout;
