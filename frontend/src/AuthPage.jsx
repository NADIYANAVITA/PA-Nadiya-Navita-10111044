import { useState, useEffect, useRef } from 'react';
import { forgotPasswordApi, loginUser, verifyOtpApi } from './services/api';
import logoInit from './assets/logo-init.webp';

const OTP_CORRECT = '1234';
const TEAM_STORAGE_KEY = 'sihadir_team_members_v1';

const SEEDED_ACCOUNTS = [
  {
    id: 1,
    name: 'Sabrina Kalesya',
    username: 'sabrina',
    email: 'sabrina@perusahaan.com',
    password: 'password123',
    role: 'Tim',
    jabatan: 'Leader',
    divisi: 'Developer',
    phone: '088809474295',
    alamat: 'Blok Cilaja, Cigadung, Subang',
    nip: 'DEV-2024-001',
  },
  {
    id: 2,
    name: 'Rizky Pratama',
    username: 'rizky',
    email: 'rizky@perusahaan.com',
    password: 'password123',
    role: 'Tim',
    jabatan: 'Anggota',
    divisi: 'Creative Design',
    phone: '081344556677',
    alamat: 'Jl. Melati No. 14, Bandung',
    nip: 'CRE-2024-002',
  },
  {
    id: 3,
    name: 'Aulia Rahma',
    username: 'aulia',
    email: 'aulia@perusahaan.com',
    password: 'password123',
    role: 'Tim',
    jabatan: 'Anggota',
    divisi: 'Marketing',
    phone: '085299887766',
    alamat: 'Jl. Cempaka Putih, Jakarta',
    nip: 'MKT-2024-003',
  },
  {
    id: 4,
    name: 'Nadia Kusuma',
    username: 'nadia',
    email: 'nadia@perusahaan.com',
    password: 'password123',
    role: 'Tim',
    jabatan: 'Leader',
    divisi: 'Marketing',
    phone: '081277889900',
    alamat: 'Jl. Kemang Selatan, Jakarta',
    nip: 'MKT-2025-004',
  },
  {
    id: 5,
    name: 'Naufal Ramadhan',
    username: 'naufal',
    email: 'naufal@perusahaan.com',
    password: 'password123',
    role: 'Tim',
    jabatan: 'PKL / Magang',
    divisi: 'Lainnya',
    phone: '085711223344',
    alamat: 'Jl. Margonda Raya, Depok',
    nip: 'LAI-2026-005',
  },
  {
    id: 6,
    name: 'Hendra Wijaya',
    username: 'pimpinan',
    email: 'pimpinan@perusahaan.com',
    password: 'pimpinan123',
    role: 'Pimpinan',
    jabatan: 'Direktur Utama',
    divisi: 'Pimpinan',
    phone: '081234567890',
    alamat: 'Kantor Pusat, Jakarta',
    nip: 'PIM-2020-001',
  },
  {
    id: 7,
    name: 'Sinta Maharani',
    username: 'pemasaran',
    email: 'pemasaran@perusahaan.com',
    password: 'pemasaran123',
    role: 'Direktur Pemasaran',
    jabatan: 'Direktur Pemasaran',
    divisi: 'Pimpinan',
    phone: '081299001122',
    alamat: 'Kantor Pusat, Jakarta',
    nip: 'PIM-2021-002',
  },
];

function findOfflineAccount(identifier, password) {
  const normalized = identifier.trim().toLowerCase();
  let storedTeam = [];
  let customPasswords = {};
  try {
    storedTeam = JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY) || '[]');
  } catch {
    storedTeam = [];
  }
  try {
    customPasswords = JSON.parse(localStorage.getItem('sihadir_account_passwords_v1') || '{}');
  } catch {
    customPasswords = {};
  }

  const byIdentity = new Map();
  for (const acc of SEEDED_ACCOUNTS) {
    byIdentity.set((acc.email || acc.username || '').toLowerCase(), { ...acc });
  }
  for (const item of storedTeam) {
    const key = (item.email || item.username || '').toLowerCase();
    if (!key) continue;
    const prev = byIdentity.get(key) || {};
    byIdentity.set(key, {
      ...prev,
      ...item,
      password: item.password || prev.password,
    });
  }

  const merged = Array.from(byIdentity.values());
  const match = merged.find(acc => {
    const emailKey = (acc.email || '').toLowerCase();
    const userKey = (acc.username || '').toLowerCase();
    const idMatch = userKey === normalized || emailKey === normalized;
    if (!idMatch) return false;
    const expectedPass = customPasswords[emailKey] || acc.password || 'password123';
    return expectedPass === password;
  });
  if (!match) return null;
  const { password: _removed, ...safeUser } = match;
  return safeUser;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function Spinner() {
  return (
    <svg className="auth-spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.28" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export default function AuthPage({ onLogin }) {
  const [screen, setScreen] = useState('login');

  // LOGIN
  const rememberedUser = localStorage.getItem('rememberedUser') || '';
  const [loginUserInput, setLoginUserInput] = useState(rememberedUser);
  const [loginPass, setLoginPass] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedUser));
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // LUPA PASSWORD
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  // OTP
  const [otp, setOtp] = useState(['', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState('');
  const [timer, setTimer] = useState(60);
  const [otpVersion, setOtpVersion] = useState(0);

  const otpInputs = useRef([]);

  // TIMER OTP
  useEffect(() => {
    if (screen !== 'otp') return undefined;

    const interval = setInterval(() => {
      setTimer(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [screen, otpVersion]);

  // LOGIN (terhubung ke database Laravel /api/login)
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    const username = loginUserInput.trim();
    if (!username || !loginPass) {
      setLoginError('Username/email dan password wajib diisi.');
      return;
    }

    setLoginLoading(true);
    try {
      const user = await loginUser(username, loginPass);
      if (rememberMe) {
        localStorage.setItem('rememberedUser', username);
      } else {
        localStorage.removeItem('rememberedUser');
      }
      setLoginLoading(false);
      onLogin(user);
    } catch (err) {
      if (err instanceof TypeError) {
        const fallbackUser = findOfflineAccount(username, loginPass);
        if (fallbackUser) {
          if (rememberMe) {
            localStorage.setItem('rememberedUser', username);
          } else {
            localStorage.removeItem('rememberedUser');
          }
          setLoginLoading(false);
          onLogin(fallbackUser);
          return;
        }
        setLoginError('Server offline & akun tidak cocok. Gunakan akun Tim (sabrina / password123) atau Pimpinan (pimpinan / pimpinan123).');
      } else {
        setLoginError(err.message || 'Username/email atau password salah.');
      }
      setLoginLoading(false);
    }
  };

  // LUPA PASSWORD
  const handleForgot = async (e) => {
    e.preventDefault();
    setForgotError('');

    const email = forgotEmail.trim();
    if (!email) {
      setForgotError('Alamat email wajib diisi.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setForgotError('Format email tidak valid.');
      return;
    }

    setForgotLoading(true);
    try {
      await forgotPasswordApi(email);
    } catch (err) {
      if (!(err instanceof TypeError)) {
        setForgotError(err.message || 'Email tidak ditemukan.');
        setForgotLoading(false);
        return;
      }
      await delay(300);
    }

    setForgotLoading(false);
    setForgotEmail(email);
    setOtp(['', '', '', '']);
    setOtpError('');
    setOtpSuccess('');
    setTimer(60);
    setOtpVersion(prev => prev + 1);
    setScreen('otp');

    setTimeout(() => {
      otpInputs.current[0]?.focus();
    }, 120);
  };

  // INPUT OTP
  const handleOtpChange = (idx, value) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[idx] = value.slice(-1);
    setOtp(next);
    if (value && idx < 3) {
      otpInputs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKey = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpInputs.current[idx - 1]?.focus();
    }
  };

  // VERIFIKASI OTP
  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setOtpError('');
    setOtpSuccess('');

    const code = otp.join('');
    if (code.length !== 4) {
      setOtpError('Masukkan 4 digit kode OTP.');
      return;
    }

    setOtpLoading(true);
    try {
      await verifyOtpApi(forgotEmail, code);
      setOtpSuccess('Verifikasi berhasil! Mengarahkan ke halaman login...');
      setOtpLoading(false);
      setTimeout(() => {
        setScreen('login');
        setForgotEmail('');
        setLoginPass('');
        setOtpSuccess('');
      }, 900);
    } catch (err) {
      if (err instanceof TypeError && code === OTP_CORRECT) {
        setOtpSuccess('Verifikasi berhasil! Mengarahkan ke halaman login...');
        setOtpLoading(false);
        setTimeout(() => {
          setScreen('login');
          setForgotEmail('');
          setLoginPass('');
          setOtpSuccess('');
        }, 900);
        return;
      }
      setOtpError(
        err instanceof TypeError
          ? 'Kode OTP salah. Gunakan kode demo: 1234'
          : err.message || 'Kode OTP salah. Gunakan kode demo: 1234'
      );
      setOtpLoading(false);
    }
  };

  // KIRIM ULANG OTP
  const handleResend = () => {
    if (timer > 0) return;
    setOtp(['', '', '', '']);
    setOtpError('');
    setOtpSuccess('');
    setTimer(60);
    setOtpVersion(prev => prev + 1);
    setTimeout(() => {
      otpInputs.current[0]?.focus();
    }, 100);
  };

  return (
    <div className="auth-screen">
      <div className="auth-shell">

        {/* ================= SHOWCASE KIRI ================= */}
        <aside className="auth-showcase" aria-hidden="true">
          <div className="showcase-top">
            <div className="showcase-brand">
              <div className="showcase-brand-mark company-logo-wrap">
                <img src={logoInit} alt="Logo PT Init Solusi Digital" />
              </div>
              <div>
                <div className="showcase-brand-name">PT Init Solusi Digital</div>
                <div className="showcase-brand-tag">SiHadir · Sistem Informasi Kehadiran</div>
              </div>
            </div>
            <span className="showcase-badge">v2.0</span>
          </div>

          <div className="showcase-hero">
            <h2>Sistem Kehadiran &amp; Aktivitas Tim dan Pimpinan</h2>
            <p>
              Hadir tepat waktu, catat pergerakan harian, kelola laporan kerja, dan pantau
              evaluasi kinerja PT Init Solusi Digital secara terintegrasi.
            </p>
          </div>

          <div className="showcase-card">
            <div className="showcase-card-head">
              <span className="showcase-live-dot" />
              <span>Akses Tim &amp; Pimpinan</span>
            </div>

            <ul className="showcase-features">
              <li>
                <span className="showcase-check sky">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span>Absensi Selfie, Scan QR &amp; Lokasi GPS Real-time</span>
              </li>
              <li>
                <span className="showcase-check mint">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span>Izin Keluar &amp; Kunjungan Kerja Lapangan</span>
              </li>
              <li>
                <span className="showcase-check pink">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span>Ringkasan &amp; Riwayat Kehadiran Otomatis</span>
              </li>
            </ul>
          </div>

          <div className="showcase-footer">
            <span>© 2026 PT Init Solusi Digital · Sistem Informasi Kehadiran</span>
          </div>
        </aside>

        {/* ================= PANEL FORM KANAN ================= */}
        <section className="auth-panel">
          <div className="auth-mobile-brand">
            <div className="auth-mobile-brand-mark company-logo-wrap">
              <img src={logoInit} alt="Logo PT Init Solusi Digital" />
            </div>
            <span>PT Init Solusi Digital</span>
          </div>

          {/* ================= LOGIN ================= */}
          {screen === 'login' && (
            <div className="auth-panel-inner login-card" key="login">
              <div className="login-profile-icon company-logo-wrap">
                <img src={logoInit} alt="Logo PT Init Solusi Digital" />
              </div>

              <div className="login-welcome-pill">
                <span className="login-pill-dot" />
                <span>Tim &amp; Pimpinan · PT Init Solusi Digital</span>
              </div>

              <h1 className="login-heading">Selamat Datang Kembali!</h1>
              <p className="login-subheading">
                Masuk menggunakan akun Tim atau Pimpinan untuk mengakses sistem kehadiran dan aktivitas kerja.
              </p>

              {loginError && (
                <div className="auth-error" role="alert">
                  <AlertIcon />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLogin}>
                <label className="login-field-label" htmlFor="login-user">
                  Username atau Email
                </label>
                <div className="login-input-group">
                  <span className="login-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.2 0-7.5 2.1-7.5 5v1.5h15V19c0-2.9-3.3-5-7.5-5Z" />
                    </svg>
                  </span>
                  <input
                    id="login-user"
                    type="text"
                    placeholder="Masukkan Username atau Email"
                    value={loginUserInput}
                    onChange={e => setLoginUserInput(e.target.value)}
                    autoComplete="username"
                    autoFocus
                  />
                </div>

                <label className="login-field-label" htmlFor="login-pass">
                  Password
                </label>
                <div className="login-input-group">
                  <span className="login-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Zm3 9.7V19h-2v-2.3a2 2 0 1 1 2 0Z" />
                    </svg>
                  </span>
                  <input
                    id="login-pass"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Masukkan password"
                    value={loginPass}
                    onChange={e => setLoginPass(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-eye"
                    onClick={() => setShowPass(prev => !prev)}
                    aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                    title={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPass ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-6.5 0-10-8-10-8a19.77 19.77 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a19.74 19.74 0 0 1-2.16 3.19" />
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                        <line x1="2" y1="2" x2="22" y2="22" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 12s3.5-8 10-8 10 8 10 8-3.5 8-10 8-10-8-10-8Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="login-options">
                  <label>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                    />
                    <span>Ingat Saya</span>
                  </label>

                  <button
                    type="button"
                    className="login-forgot"
                    onClick={() => {
                      setScreen('forgot');
                      setForgotError('');
                      setForgotEmail('');
                    }}
                  >
                    Lupa Password?
                  </button>
                </div>

                <button type="submit" className="login-submit" disabled={loginLoading}>
                  {loginLoading ? (
                    <>
                      <Spinner />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Masuk</span>
                  )}
                </button>

                <div className="auth-demo-bar">
                  <span className="auth-demo-label">Isi cepat akun demo:</span>
                  <div className="auth-demo-actions">
                    <button
                      type="button"
                      className="auth-demo-btn"
                      onClick={() => {
                        setLoginUserInput('sabrina');
                        setLoginPass('password123');
                        setLoginError('');
                      }}
                    >
                      Tim (sabrina)
                    </button>
                    <button
                      type="button"
                      className="auth-demo-btn auth-demo-btn-pimpinan"
                      onClick={() => {
                        setLoginUserInput('pimpinan');
                        setLoginPass('pimpinan123');
                        setLoginError('');
                      }}
                    >
                      Direktur Utama (pimpinan)
                    </button>
                    <button
                      type="button"
                      className="auth-demo-btn auth-demo-btn-pimpinan"
                      onClick={() => {
                        setLoginUserInput('pemasaran');
                        setLoginPass('pemasaran123');
                        setLoginError('');
                      }}
                    >
                      Direktur Pemasaran (pemasaran)
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* ================= LUPA PASSWORD ================= */}
          {screen === 'forgot' && (
            <div className="auth-panel-inner" key="forgot">
              <div className="auth-panel-topbar">
                <button type="button" className="auth-back" onClick={() => setScreen('login')}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  <span>Kembali ke Login</span>
                </button>
                <span className="auth-step-pill">Langkah 1 / 2</span>
              </div>

              <div className="auth-logo">
                <div className="auth-logo-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                  </svg>
                </div>
              </div>

              <h2 className="auth-title">Lupa Password?</h2>
              <p className="auth-subtitle">
                Masukkan email yang terdaftar. Kami akan mengirimkan 4 digit kode OTP untuk verifikasi akun Anda.
              </p>

              {forgotError && (
                <div className="auth-error" role="alert">
                  <AlertIcon />
                  <span>{forgotError}</span>
                </div>
              )}

              <form onSubmit={handleForgot}>
                <div className="auth-form-group">
                  <label htmlFor="forgot-email">Alamat Email</label>
                  <div className="auth-input-wrap">
                    <input
                      id="forgot-email"
                      className="auth-input"
                      type="email"
                      placeholder="nama@perusahaan.com"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      autoComplete="email"
                      autoFocus
                    />
                    <span className="auth-input-icon" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                      </svg>
                    </span>
                  </div>
                </div>

                <button type="submit" className="auth-btn" disabled={forgotLoading}>
                  {forgotLoading ? (
                    <>
                      <Spinner />
                      <span>Mengirim OTP...</span>
                    </>
                  ) : (
                    <span>Kirim Kode OTP</span>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ================= VERIFIKASI OTP ================= */}
          {screen === 'otp' && (
            <div className="auth-panel-inner" key="otp">
              <div className="auth-panel-topbar">
                <button type="button" className="auth-back" onClick={() => setScreen('forgot')}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  <span>Ubah Email</span>
                </button>
                <span className="auth-step-pill">Langkah 2 / 2</span>
              </div>

              <div className="auth-logo">
                <div className="auth-logo-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>
              </div>

              <h2 className="auth-title">Verifikasi OTP</h2>
              <p className="auth-subtitle">
                Kode 4 digit telah dikirim ke{' '}
                <strong style={{ color: 'var(--text)' }}>{forgotEmail}</strong>.
              </p>

              {otpError && (
                <div className="auth-error" role="alert">
                  <AlertIcon />
                  <span>{otpError}</span>
                </div>
              )}

              {otpSuccess && (
                <div className="auth-success" role="status">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>{otpSuccess}</span>
                </div>
              )}

              <form onSubmit={handleOtpVerify}>
                <p className="otp-hint">Masukkan 4 digit kode OTP:</p>

                <div className="otp-row">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => { otpInputs.current[i] = el; }}
                      className="otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => handleOtpKey(i, e)}
                      aria-label={`Digit OTP ${i + 1}`}
                    />
                  ))}
                </div>

                <div className="otp-timer">
                  {timer > 0 ? (
                    <>
                      Kode berlaku selama{' '}
                      <span>00:{String(timer).padStart(2, '0')}</span>
                    </>
                  ) : (
                    <>
                      Kode kedaluwarsa.{' '}
                      <button type="button" className="otp-resend" onClick={handleResend}>
                        Kirim ulang
                      </button>
                    </>
                  )}
                </div>

                <button type="submit" className="auth-btn" disabled={otpLoading} style={{ marginTop: 22 }}>
                  {otpLoading ? (
                    <>
                      <Spinner />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <span>Verifikasi Kode</span>
                  )}
                </button>
              </form>

              <div className="auth-hint-box">
                Kode OTP demo: <strong>1234</strong>
              </div>
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
