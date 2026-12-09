<<<<<<< HEAD
import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.jsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          type="button"
          className="counter"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section>
    </>
  )
}

export default App
=======

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Dashboard from './Dashboard';
import AbsensiPage from './AbsensiPage';
import DailyMovement from './DailyMovement';
import ProfilPage from './ProfilPage';
import EvaluasiSaya from './EvaluasiSaya';
import LaporanHarian from './LaporanHarian';
import PengajuanPage from './PengajuanPage';
import ConfirmModal from './ConfirmModal';
import {
  fetchNotificationsApi,
  fetchProfileApi,
  readAllNotificationsApi,
  readOneNotificationApi,
  updateProfileApi,
} from './services/api';
import {
  NOTIF_EVENT,
  TIM_NOTIF_STORAGE_KEY,
  readStorageJson,
  writeStorageJson,
} from './utils/workConfig';
import logoInit from './assets/logo-init.webp';
import './App.css';

/* ================= MENU ICONS ================= */

const MENU_ICONS = {
  Dashboard: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z" />
    </svg>
  ),

  Absensi: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M8 2v4M16 2v4M3 10h18" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  ),

  'Pergerakan Harian': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" />
      <path d="M7 16v-4M12 16V8M17 16v-6" />
    </svg>
  ),

  Pengajuan: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M16.5 11.5 11 17l-2.5.5.5-2.5 5.5-5.5a1.4 1.4 0 0 1 2 2z" />
    </svg>
  ),

  'Laporan Harian': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),

  Evaluasi: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
};

/* ================= MENU ================= */

const MENU = [
  { id: 'Dashboard', label: 'Home' },
  { id: 'Absensi', label: 'Absensi' },
  { id: 'Pergerakan Harian', label: 'Pergerakan Harian' },
  { id: 'Pengajuan', label: 'Pengajuan' },
  { id: 'Laporan Harian', label: 'Laporan Harian' },
  { id: 'Evaluasi', label: 'Evaluasi' },
];

const PAGE_TITLES = {
  Dashboard: 'Home',
  Absensi: 'Absensi',
  'Pergerakan Harian': 'Pergerakan Harian',
  Pengajuan: 'Pengajuan',
  'Laporan Harian': 'Laporan Harian',
  Evaluasi: 'Evaluasi',
  Profil: 'Profil Saya',
};

/* ================= COMING SOON ================= */

function ComingSoon({ name }) {
  return (
    <div
      className="page-body"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '62vh',
      }}
    >
      <div
        className="card"
        style={{
          padding: '44px 48px',
          textAlign: 'center',
          maxWidth: 440,
        }}
      >
        <div className="coming-soon-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>

        <h2
          style={{
            fontWeight: 800,
            fontSize: '1.25rem',
            color: 'var(--text)',
            marginBottom: 8,
          }}
        >
          {name}
        </h2>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          Modul ini sedang disiapkan dan akan segera tersedia untuk tim Anda.
        </p>
      </div>
    </div>
  );
}

/* ================= ERROR BOUNDARY ================= */

class PageErrorBoundary extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, info) {
    console.error('Terjadi error pada halaman:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-body" style={{ padding: 30 }}>
          <div className="card">
            <h3 style={{ color: '#d9534f' }}>
              Halaman mengalami kesalahan
            </h3>

            <p>
              {this.state.error?.message ||
                'Terjadi kesalahan saat menampilkan halaman.'}
            </p>

            <button
              className="btn btn-primary"
              onClick={() =>
                this.setState({
                  hasError: false,
                  error: null,
                })
              }
            >
              Coba Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/* ================= MAIN APP ================= */

export default function App({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(() =>
    readStorageJson(TIM_NOTIF_STORAGE_KEY, [])
  );

  const stored = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const [profile, setProfile] = useState({
    id: stored.id || null,
    name: stored.name || 'Sabrina Kalesya',
    role: stored.role || 'Staff Developer',
    email: stored.email || 'sabrinakalesya@gmail.com',
    phone: stored.phone || '088809474295',
    alamat: stored.alamat || 'Blok Cilaja, Cigadung, Subang',
    divisi: stored.divisi || 'Developer',
    jabatan: stored.jabatan || 'Staff Developer',
    nip: 'HR-2024-001',
    bergabung: 'Maret 2022',
    photo: stored.photo || null,
  });

  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  /* ================= PROFILE ================= */

  useEffect(() => {
    let cancelled = false;
    fetchProfileApi(profile)
      .then(dbUser => {
        if (cancelled || !dbUser) return;
        setProfile(prev => {
          const merged = { ...prev, ...dbUser };
          try {
            localStorage.setItem('user', JSON.stringify(merged));
          } catch {
            // ignore storage errors
          }
          return merged;
        });
      })
      .catch(() => {
        // Fallback to cached localStorage when offline
      });
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSaveProfile = async updatedProfile => {
    let nextProfile = updatedProfile;
    try {
      const dbUser = await updateProfileApi(updatedProfile);
      nextProfile = { ...updatedProfile, ...dbUser };
    } catch (err) {
      if (!(err instanceof TypeError)) {
        throw err;
      }
      // Offline fallback saves locally
    }

    setProfile(nextProfile);

    try {
      const current = JSON.parse(
        localStorage.getItem('user') || '{}'
      );

      localStorage.setItem(
        'user',
        JSON.stringify({
          ...current,
          ...nextProfile,
        })
      );
    } catch {
      console.error('Gagal menyimpan profil.');
    }

    return nextProfile;
  };

  /* ================= REAL-TIME NOTIFIKASI TIM ================= */

  const loadTimNotifications = useCallback(async () => {
    const localList = readStorageJson(TIM_NOTIF_STORAGE_KEY, []);
    try {
      const res = await fetchNotificationsApi('Tim', { id: profile.id, email: profile.email });
      const remote = Array.isArray(res?.notifications) ? res.notifications : [];
      const merged = [...remote];
      for (const loc of localList) {
        if (!merged.some(r => r.id === loc.id || (r.judul === loc.judul && r.pesan === loc.pesan))) {
          merged.push(loc);
        }
      }
      setNotifications(merged);
    } catch {
      setNotifications(Array.isArray(localList) ? localList : []);
    }
  }, [profile.email, profile.id]);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) void loadTimNotifications();
    };
    sync();
    const timer = setInterval(sync, 8000);
    window.addEventListener('focus', sync);
    window.addEventListener('storage', sync);
    window.addEventListener(NOTIF_EVENT, sync);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener(NOTIF_EVENT, sync);
    };
  }, [loadTimNotifications]);

  const userNotifications = useMemo(() => {
    const myId = profile.id ? Number(profile.id) : null;
    const myEmail = (profile.email || '').toLowerCase();
    return notifications.filter(n => {
      if (!n.user_id && !n.email) return true;
      if (myId && n.user_id && Number(n.user_id) === myId) return true;
      if (myEmail && n.email && n.email.toLowerCase() === myEmail) return true;
      return false;
    });
  }, [notifications, profile.email, profile.id]);

  const unreadNotifCount = useMemo(
    () => userNotifications.filter(n => !n.is_read).length,
    [userNotifications]
  );

  const handleMarkAllNotificationsRead = async () => {
    const updated = notifications.map(n => ({ ...n, is_read: true }));
    setNotifications(updated);
    writeStorageJson(TIM_NOTIF_STORAGE_KEY, updated);
    try {
      await readAllNotificationsApi('Tim', { id: profile.id });
    } catch {
      // ignore offline
    }
  };

  const handleOpenNotification = async (item) => {
    const updated = notifications.map(n => (n.id === item.id ? { ...n, is_read: true } : n));
    setNotifications(updated);
    writeStorageJson(TIM_NOTIF_STORAGE_KEY, updated);
    try {
      await readOneNotificationApi(item.id);
    } catch {
      // ignore offline
    }
    setNotifOpen(false);
    if (item.target_link) {
      selectMenu(item.target_link);
    }
  };

  /* ================= NAVIGATION ================= */

  const selectMenu = id => {
    setActiveMenu(id);
    setSidebarOpen(false);
    setNotifOpen(false);
  };

  /* ================= DATE ================= */

  const [dateStr] = useState(() =>
    new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  );

  /* ================= RENDER ================= */

  return (
    <div className="app-layout">

      {/* SIDEBAR BACKDROP */}

      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>

        {/* LOGO DAN NOTIFIKASI */}

        <div className="sidebar-topbar">
          <div
            className="sidebar-logo-wrap"
            title="PT Init Solusi Digital"
          >
            <img
              src={logoInit}
              alt="PT Init Solusi Digital"
              className="sidebar-logo-img"
            />
          </div>
        </div>

        {/* PROFILE SIDEBAR */}

        <div
          className="sidebar-profile"
          onClick={() => selectMenu('Profil')}
          role="button"
          tabIndex={0}
          title="Klik untuk edit profil"
          onKeyDown={e => {
            if (e.key === 'Enter') selectMenu('Profil');
          }}
        >
          <div className="sidebar-avatar">
            {profile.photo ? (
              <img src={profile.photo} alt={profile.name} />
            ) : (
              initials
            )}
          </div>

          <div className="sidebar-name-row">
            <span className="name">
              {profile.name.toUpperCase()}
            </span>

            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>

          <div className="sidebar-email">
            {profile.email}
          </div>
        </div>

        {/* MENU NAVIGASI */}

        <nav className="sidebar-nav">
          {MENU.map(item => (
            <button
              key={item.id}
              className={`sidebar-item ${
                activeMenu === item.id ? 'active' : ''
              }`}
              onClick={() => selectMenu(item.id)}
            >
              <span className="icon">
                {MENU_ICONS[item.id]}
              </span>

              <span className="label">
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        {/* LOGOUT */}

        <div className="sidebar-footer">
          <div className="sidebar-footer-line" />

          <button
            className="sidebar-logout"
            onClick={() => setConfirmLogout(true)}
          >
            <span className="icon">
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </span>

            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <div className="main-content">

        {/* TOPBAR */}

        <header className="topbar">
          <div className="topbar-left">

            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setSidebarOpen(prev => !prev)}
              aria-label="Buka menu navigasi"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <span className="topbar-title">
              {PAGE_TITLES[activeMenu] ?? activeMenu}
            </span>
          </div>

          <div className="topbar-right" style={{ position: 'relative' }}>

            <span className="topbar-date">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <path d="M8 2v4M16 2v4M3 10h18" />
              </svg>

              <span>{dateStr}</span>
            </span>

            <button
              type="button"
              className="topbar-notif"
              title="Notifikasi"
              aria-label="Notifikasi"
              onClick={() => setNotifOpen(prev => !prev)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>

              {unreadNotifCount > 0 && (
                <span className="pim-notif-count">{unreadNotifCount}</span>
              )}
            </button>

            {notifOpen && (
              <div className="pim-notif-popover">
                <div className="pim-notif-head">
                  <strong>Notifikasi Saya</strong>
                  <button
                    type="button"
                    className="pim-link-btn"
                    onClick={handleMarkAllNotificationsRead}
                  >
                    Tandai dibaca
                  </button>
                </div>
                <div className="pim-notif-list">
                  {userNotifications.length === 0 ? (
                    <div className="pim-empty-sm">Belum ada notifikasi baru.</div>
                  ) : (
                    userNotifications.map(item => (
                      <div
                        key={item.id}
                        className={`pim-notif-item ${item.is_read ? '' : 'unread'} pim-clickable-card`}
                        onClick={() => handleOpenNotification(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleOpenNotification(item);
                        }}
                      >
                        <div className="pim-row-head" style={{ justifyContent: 'space-between' }}>
                          <span className="pim-notif-title">{item.judul}</span>
                          <span className="pim-pill pim-pill-lavender" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                            {item.tipe === 'evaluasi' ? 'Evaluasi' : item.tipe === 'wfa' ? 'Pulang WFA' : 'Pengajuan'}
                          </span>
                        </div>
                        <div className="pim-notif-msg">{item.pesan}</div>
                        {item.detail && (
                          <div className="pim-notif-msg" style={{ opacity: 0.85 }}>{item.detail}</div>
                        )}
                        <div className="pim-notif-time">{item.created_at || 'Baru saja'}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              className="topbar-avatar-btn"
              onClick={() => selectMenu('Profil')}
              title="Profil saya"
              aria-label="Profil saya"
            >
              {profile.photo ? (
                <img
                  src={profile.photo}
                  alt={profile.name}
                  className="topbar-avatar-img"
                />
              ) : (
                initials
              )}
            </button>
          </div>
        </header>

        {/* ================= HALAMAN ================= */}

        <PageErrorBoundary key={activeMenu}>

          {activeMenu === 'Dashboard' && (
            <Dashboard
              profile={profile}
              onAbsen={() => setActiveMenu('Absensi')}
              onNavigate={selectMenu}
            />
          )}

          {activeMenu === 'Absensi' && (
            <AbsensiPage
              profile={profile}
              onAfterAbsenMasuk={() => selectMenu('Laporan Harian')}
            />
          )}

          {activeMenu === 'Pergerakan Harian' && (
            <DailyMovement />
          )}

          {activeMenu === 'Pengajuan' && (
            <PengajuanPage profile={profile} />
          )}

          {activeMenu === 'Laporan Harian' && (
            <LaporanHarian profile={profile} />
          )}

          {activeMenu === 'Evaluasi' && (
            <EvaluasiSaya profile={profile} />
          )}

          {activeMenu === 'Profil' && (
            <ProfilPage
              profile={profile}
              onSaveProfile={handleSaveProfile}
              onBackHome={() => selectMenu('Dashboard')}
            />
          )}

          {![
            'Dashboard',
            'Absensi',
            'Pergerakan Harian',
            'Pengajuan',
            'Laporan Harian',
            'Evaluasi',
            'Profil',
          ].includes(activeMenu) && (
            <ComingSoon
              name={PAGE_TITLES[activeMenu] ?? activeMenu}
            />
          )}

        </PageErrorBoundary>

      </div>

      <ConfirmModal
        open={confirmLogout}
        title="Konfirmasi Logout"
        message="Apakah Anda yakin ingin keluar dari aplikasi? Pastikan perubahan pekerjaan Anda sudah disimpan."
        confirmLabel="Ya, Logout"
        cancelLabel="Batal"
        danger
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout?.();
        }}
      />
    </div>
  );
}
>>>>>>> 8c0feada (sistem absensi)
