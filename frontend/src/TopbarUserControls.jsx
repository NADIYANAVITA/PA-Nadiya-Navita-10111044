import { useEffect, useRef, useState } from 'react';
import {
  applyThemeMode,
  formatJakartaClockOnly,
  formatJakartaTopbarClock,
  getStoredThemeMode,
} from './utils/workConfig';

function getInitials(name) {
  return String(name || 'U')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function TopbarUserControls({
  profile,
  subtitle,
  unreadCount = 0,
  notifOpen = false,
  onToggleNotif,
  notifPopover,
  onOpenProfile,
  onLogout,
}) {
  const [clockText, setClockText] = useState(() => formatJakartaClockOnly());
  const [fullClockTitle, setFullClockTitle] = useState(() => formatJakartaTopbarClock());
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState(() => getStoredThemeMode());
  const wrapRef = useRef(null);

  useEffect(() => {
    applyThemeMode(themeMode);
    if (themeMode !== 'system' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeMode('system');
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [themeMode]);

  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      setClockText(formatJakartaClockOnly(now));
      setFullClockTitle(formatJakartaTopbarClock(now));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const initials = getInitials(profile?.name);
  const displaySub = subtitle || profile?.jabatan || profile?.role || 'Tim';

  return (
    <div className="topbar-right" ref={wrapRef} style={{ position: 'relative' }}>
      {/* Live Clock Pill */}
      <div className="topbar-clock-pill" title={fullClockTitle}>
        <span className="topbar-clock-icon" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </span>
        <span className="topbar-clock-time">{clockText}</span>
      </div>

      {/* Notification Bell */}
      <button
        type="button"
        className="topbar-notif"
        title="Notifikasi"
        aria-label="Notifikasi"
        onClick={() => {
          setMenuOpen(false);
          onToggleNotif?.();
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && <span className="pim-notif-count">{unreadCount}</span>}
      </button>

      {notifOpen && notifPopover}

      {/* Profile Pill Trigger */}
      <button
        type="button"
        className={`topbar-profile-pill ${menuOpen ? 'open' : ''}`}
        onClick={() => {
          if (notifOpen) onToggleNotif?.();
          setMenuOpen(prev => !prev);
        }}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
      >
        <span className="topbar-profile-avatar">
          {profile?.photo ? (
            <img src={profile.photo} alt={profile.name} />
          ) : (
            initials
          )}
        </span>
        <span className="topbar-profile-meta">
          <span className="topbar-profile-name">{profile?.name || 'Pengguna'}</span>
          <span className="topbar-profile-role">{displaySub}</span>
        </span>
      </button>

      {/* Profile Dropdown Popover */}
      {menuOpen && (
        <div className="topbar-profile-dropdown" role="menu">
          <div className="tpd-header">
            <span className="tpd-avatar">
              {profile?.photo ? (
                <img src={profile.photo} alt={profile.name} />
              ) : (
                initials
              )}
            </span>
            <div className="tpd-user-info">
              <div className="tpd-name">{profile?.name || 'Pengguna'}</div>
              <div className="tpd-email">{profile?.email || '—'}</div>
            </div>
          </div>

          <div className="tpd-divider" />

          <button
            type="button"
            className="tpd-action-btn"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onOpenProfile?.();
            }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Profil Saya</span>
          </button>

          <div className="tpd-divider" />

          <div className="tpd-theme-section">
            <div className="tpd-section-label">TEMA TAMPILAN</div>
            <div className="theme-segmented" role="group" aria-label="Pilih tema tampilan">
              <button
                type="button"
                className={`theme-seg-btn ${themeMode === 'system' ? 'active' : ''}`}
                onClick={() => setThemeMode('system')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                <span>Sistem</span>
              </button>
              <button
                type="button"
                className={`theme-seg-btn ${themeMode === 'light' ? 'active' : ''}`}
                onClick={() => setThemeMode('light')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
                <span>Terang</span>
              </button>
              <button
                type="button"
                className={`theme-seg-btn ${themeMode === 'dark' ? 'active' : ''}`}
                onClick={() => setThemeMode('dark')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
                <span>Gelap</span>
              </button>
            </div>
          </div>

          <div className="tpd-divider" />

          <button
            type="button"
            className="tpd-action-btn danger"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onLogout?.();
            }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Keluar</span>
          </button>
        </div>
      )}
    </div>
  );
}
