import { useRef, useState } from 'react';
import { changePasswordApi } from './services/api';
import AccountQrCard from './AccountQrCard';

const EyeIcon = ({ open }) =>
  open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    </svg>
  );

export default function ProfilPage({ profile, onSaveProfile, onBackHome }) {
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name:    profile.name    || '',
    phone:   profile.phone   || '',
    email:   profile.email   || '',
    alamat:  profile.alamat  || '',
    divisi:  profile.divisi  || '',
    jabatan: profile.jabatan || '',
    photo:   profile.photo   || null,
  });

  const [profileStatus, setProfileStatus] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw] = useState({
    current: false,
    newPw: false,
    confirm: false,
  });
  const [pwStatus, setPwStatus] = useState({ type: '', text: '' });
  const [savingPw, setSavingPw] = useState(false);

  const initials = (form.name || profile.name || 'U')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileStatus({ type: 'error', text: 'File foto harus berupa gambar (JPG, PNG, atau WebP).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm(prev => ({ ...prev, photo: reader.result }));
      setProfileStatus({ type: '', text: '' });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setProfileStatus({ type: 'error', text: 'Nama lengkap dan email wajib diisi.' });
      return;
    }
    setSavingProfile(true);
    setProfileStatus({ type: '', text: '' });
    try {
      await onSaveProfile({
        ...profile,
        name:    form.name.trim(),
        phone:   form.phone.trim(),
        email:   form.email.trim(),
        alamat:  form.alamat.trim(),
        divisi:  form.divisi.trim(),
        jabatan: form.jabatan.trim(),
        role:    form.jabatan.trim() || profile.role,
        photo:   form.photo,
      });
      setProfileStatus({ type: 'success', text: 'Perubahan profil berhasil disimpan ke database.' });
    } catch (err) {
      setProfileStatus({ type: 'error', text: err.message || 'Gagal menyimpan perubahan profil.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelProfile = () => {
    setForm({
      name:    profile.name    || '',
      phone:   profile.phone   || '',
      email:   profile.email   || '',
      alamat:  profile.alamat  || '',
      divisi:  profile.divisi  || '',
      jabatan: profile.jabatan || '',
      photo:   profile.photo   || null,
    });
    setProfileStatus({ type: '', text: '' });
    onBackHome?.();
  };

  const handleSubmitPassword = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword) {
      setPwStatus({ type: 'error', text: 'Masukkan password saat ini terlebih dahulu.' });
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwStatus({ type: 'error', text: 'Password baru minimal 6 karakter.' });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwStatus({ type: 'error', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }
    setSavingPw(true);
    setPwStatus({ type: '', text: '' });
    try {
      await changePasswordApi({
        id: profile.id,
        email: profile.email,
        current_password: pwForm.currentPassword,
        new_password: pwForm.newPassword,
        new_password_confirmation: pwForm.confirmPassword,
      });
      try {
        const stored = JSON.parse(localStorage.getItem('sihadir_account_passwords_v1') || '{}');
        if (profile.email) stored[profile.email.toLowerCase()] = pwForm.newPassword;
        localStorage.setItem('sihadir_account_passwords_v1', JSON.stringify(stored));
      } catch {
        // ignore storage quota errors
      }
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwStatus({ type: 'success', text: 'Password berhasil diperbarui di database.' });
    } catch (err) {
      if (err instanceof TypeError) {
        try {
          const storedPw = JSON.parse(localStorage.getItem('sihadir_account_passwords_v1') || '{}');
          const storedTeam = JSON.parse(localStorage.getItem('sihadir_team_members_v1') || '[]');
          const emailKey = (profile.email || '').toLowerCase();
          const teamMatch = Array.isArray(storedTeam)
            ? storedTeam.find(m => (m.email || '').toLowerCase() === emailKey)
            : null;
          const fallbackDefault = (profile.role || '').toLowerCase() === 'pimpinan' ? 'pimpinan123' : 'password123';
          const expectedCurrent = storedPw[emailKey] || teamMatch?.password || fallbackDefault;
          if (pwForm.currentPassword !== expectedCurrent) {
            setPwStatus({ type: 'error', text: 'Password saat ini tidak sesuai.' });
            return;
          }
          if (emailKey) storedPw[emailKey] = pwForm.newPassword;
          localStorage.setItem('sihadir_account_passwords_v1', JSON.stringify(storedPw));
          if (teamMatch) {
            const nextTeam = storedTeam.map(m =>
              (m.email || '').toLowerCase() === emailKey ? { ...m, password: pwForm.newPassword } : m
            );
            localStorage.setItem('sihadir_team_members_v1', JSON.stringify(nextTeam));
          }
        } catch {
          // ignore storage quota errors
        }
        setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setPwStatus({ type: 'success', text: 'Password diperbarui (mode lokal, server backend belum aktif).' });
      } else {
        setPwStatus({ type: 'error', text: err.message || 'Gagal memperbarui password.' });
      }
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="page-body profil-page">
      {/* Breadcrumb */}
      <nav className="profil-breadcrumb" aria-label="Breadcrumb">
        <button type="button" className="profil-crumb-link" onClick={onBackHome}>
          Home
        </button>
        <span className="profil-crumb-sep">&gt;</span>
        <span className="profil-crumb-current">Profil</span>
      </nav>

      {/* Card 1: Informasi Profil */}
      <section className="card profil-card">
        <div className="profil-card-header">
          <div className="profil-header-icon" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.87 0-8 1.94-8 5.5V21h16v-1.5c0-3.56-4.13-5.5-8-5.5z" />
            </svg>
          </div>
          <div>
            <h2 className="profil-card-title">Informasi Profil</h2>
            <p className="profil-card-sub">Kelola data profil dan akun anda di sini</p>
          </div>
        </div>

        <form onSubmit={handleSubmitProfile} className="profil-info-layout">
          {/* Left: Photo + Ubah Foto */}
          <div className="profil-photo-col">
            <div className="profil-photo-circle">
              {form.photo ? (
                <img src={form.photo} alt={form.name || 'Foto Profil'} />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="profil-file-input"
              onChange={handlePhotoChange}
            />
            <button
              type="button"
              className="profil-btn-primary profil-photo-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              <span>Ubah Foto</span>
            </button>
          </div>

          {/* Right: 2-Column Form Fields */}
          <div className="profil-fields-col">
            <div className="profil-fields-grid">
              <div className="profil-field">
                <label htmlFor="profil-name">Nama Lengkap</label>
                <input
                  id="profil-name"
                  className="profil-pill-input"
                  type="text"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Masukkan nama lengkap"
                />
              </div>

              <div className="profil-field">
                <label htmlFor="profil-phone">No. Telepon</label>
                <input
                  id="profil-phone"
                  className="profil-pill-input"
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Contoh: 088809474295"
                />
              </div>

              <div className="profil-field">
                <label htmlFor="profil-email">Email</label>
                <input
                  id="profil-email"
                  className="profil-pill-input"
                  type="email"
                  value={form.email}
                  onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="nama@perusahaan.com"
                />
              </div>

              <div className="profil-field">
                <label htmlFor="profil-alamat">Alamat</label>
                <input
                  id="profil-alamat"
                  className="profil-pill-input"
                  type="text"
                  value={form.alamat}
                  onChange={e => setForm(prev => ({ ...prev, alamat: e.target.value }))}
                  placeholder="Masukkan alamat lengkap"
                />
              </div>

              <div className="profil-field">
                <label htmlFor="profil-divisi">Divisi</label>
                <input
                  id="profil-divisi"
                  className="profil-pill-input"
                  type="text"
                  value={form.divisi}
                  onChange={e => setForm(prev => ({ ...prev, divisi: e.target.value }))}
                  placeholder="Contoh: Developer"
                />
              </div>

              <div className="profil-field">
                <label htmlFor="profil-jabatan">Jabatan</label>
                <input
                  id="profil-jabatan"
                  className="profil-pill-input"
                  type="text"
                  value={form.jabatan}
                  onChange={e => setForm(prev => ({ ...prev, jabatan: e.target.value }))}
                  placeholder="Contoh: Staff Developer"
                />
              </div>

              {profile.bergabung_sejak && (
                <div className="profil-field">
                  <label>Bergabung Sejak</label>
                  <input
                    className="profil-pill-input"
                    type="text"
                    value={profile.bergabung_sejak}
                    readOnly
                    style={{ opacity: 0.8 }}
                  />
                </div>
              )}

              {profile.asal_instansi && (
                <div className="profil-field">
                  <label>Asal Instansi / Sekolah / Kampus</label>
                  <input
                    className="profil-pill-input"
                    type="text"
                    value={profile.asal_instansi}
                    readOnly
                    style={{ opacity: 0.8 }}
                  />
                </div>
              )}
            </div>

            {profileStatus.text && (
              <div className={`profil-alert ${profileStatus.type}`}>
                {profileStatus.text}
              </div>
            )}

            <div className="profil-actions">
              <button type="submit" className="profil-btn-primary profil-btn-save" disabled={savingProfile}>
                {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
              <button type="button" className="profil-btn-secondary" onClick={handleCancelProfile} disabled={savingProfile}>
                Batal
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Card 2: Ganti Password */}
      <section className="card profil-card">
        <div className="profil-pw-header">
          <h2 className="profil-card-title">Ganti Password</h2>
          <p className="profil-card-sub">Perangkat lain otomatis keluar saat password diganti</p>
        </div>

        <form onSubmit={handleSubmitPassword} className="profil-pw-form">
          <div className="profil-field">
            <label htmlFor="pw-current">Password Saat Ini</label>
            <div className="profil-input-wrap">
              <input
                id="pw-current"
                className="profil-pill-input has-toggle"
                type={showPw.current ? 'text' : 'password'}
                value={pwForm.currentPassword}
                onChange={e => setPwForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                placeholder="Masukkan password saat ini"
              />
              <button
                type="button"
                className="profil-eye-btn"
                onClick={() => setShowPw(s => ({ ...s, current: !s.current }))}
                aria-label="Tampilkan atau sembunyikan password saat ini"
              >
                <EyeIcon open={showPw.current} />
              </button>
            </div>
          </div>

          <div className="profil-pw-bottom-row">
            <div className="profil-field">
              <label htmlFor="pw-new">Password Baru</label>
              <div className="profil-input-wrap">
                <input
                  id="pw-new"
                  className="profil-pill-input has-toggle"
                  type={showPw.newPw ? 'text' : 'password'}
                  value={pwForm.newPassword}
                  onChange={e => setPwForm(prev => ({ ...prev, newPassword: e.target.value }))}
                  placeholder="Masukkan password baru"
                />
                <button
                  type="button"
                  className="profil-eye-btn"
                  onClick={() => setShowPw(s => ({ ...s, newPw: !s.newPw }))}
                  aria-label="Tampilkan atau sembunyikan password baru"
                >
                  <EyeIcon open={showPw.newPw} />
                </button>
              </div>
              <span className="profil-hint">Minimal 6 karakter</span>
            </div>

            <div className="profil-field">
              <label htmlFor="pw-confirm">Konfirmasi Password Baru</label>
              <div className="profil-input-wrap">
                <input
                  id="pw-confirm"
                  className="profil-pill-input has-toggle"
                  type={showPw.confirm ? 'text' : 'password'}
                  value={pwForm.confirmPassword}
                  onChange={e => setPwForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  placeholder="Ulangi password baru"
                />
                <button
                  type="button"
                  className="profil-eye-btn"
                  onClick={() => setShowPw(s => ({ ...s, confirm: !s.confirm }))}
                  aria-label="Tampilkan atau sembunyikan konfirmasi password baru"
                >
                  <EyeIcon open={showPw.confirm} />
                </button>
              </div>
            </div>
          </div>

          <div className="profil-pw-actions">
            <button type="submit" className="profil-btn-primary profil-pw-submit" disabled={savingPw}>
              {savingPw ? 'Menyimpan...' : 'Simpan Password'}
            </button>
          </div>

          {pwStatus.text && (
            <div className={`profil-alert ${pwStatus.type}`}>
              {pwStatus.text}
            </div>
          )}
        </form>
      </section>

      <section className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">QR Code Absensi Akun</h3>
            <p className="card-subtitle">Unduh atau scan QR Code ini pada halaman Absensi untuk melakukan presensi</p>
          </div>
        </div>
        <div className="card-body">
          <AccountQrCard user={profile} />
        </div>
      </section>
    </div>
  );
}
