import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AccountQrCard from './AccountQrCard';
import ConfirmModal from './ConfirmModal';
import DocumentPreviewModal from './DocumentPreviewModal';
import ProfilPage from './ProfilPage';
import TopbarUserControls from './TopbarUserControls';
import logoInit from './assets/logo-init.webp';
import {
  createDivisionApi,
  createRoleApi,
  createTeamApi,
  decidePengajuanApi,
  decidePimpinanPergerakanApi,
  decideWfaRequestApi,
  deleteDivisionApi,
  deleteEvaluasiApi,
  deleteRoleApi,
  deleteTeamApi,
  fetchDivisionsApi,
  fetchNotificationsApi,
  fetchPimpinanDashboardApi,
  fetchPimpinanEvaluasiApi,
  fetchPimpinanLaporanApi,
  fetchPimpinanPengajuanApi,
  fetchPimpinanPergerakanApi,
  fetchPimpinanPresensiApi,
  fetchRolesApi,
  fetchSettingsApi,
  fetchTeamApi,
  fetchWfaRequestsApi,
  readAllNotificationsApi,
  storeEvaluasiApi,
  updateDivisionApi,
  updateEvaluasiApi,
  updateSettingsApi,
  updateTeamApi,
  assignPicApi,
} from './services/api';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_SETTINGS,
  PIMPINAN_NOTIF_STORAGE_KEY,
  TEAM_STORAGE_KEY,
  evaluateClockOutStatus,
  getJakartaTodayISO,
  getScheduleForDate,
  isMarketingScopeMember,
  loadCachedDivisions,
  loadCachedSettings,
  pushLocalTimNotification,
  readStorageJson,
  saveCachedDivisions,
  saveCachedSettings,
  writeStorageJson,
} from './utils/workConfig';
import './App.css';

const EVAL_STORAGE_KEY = 'sihadir_evaluations_v1';
const WFA_REQUESTS_KEY = 'sihadir_wfa_requests_v1';
const PENGAJUAN_STORAGE_KEY = 'sihadir_pimpinan_pengajuan_v1';

const INDICATORS = [
  { key: 'kedisiplinan', label: 'Kedisiplinan Kehadiran', tone: 'mint' },
  { key: 'kesesuaian', label: 'Kesesuaian Rencana & Realisasi', tone: 'sky' },
  { key: 'penyelesaian', label: 'Penyelesaian Pekerjaan', tone: 'lavender' },
  { key: 'inisiatif', label: 'Inisiatif Kerja', tone: 'peach' },
  { key: 'laporan', label: 'Kelengkapan Laporan Harian', tone: 'pink' },
];

const DEFAULT_TEAM = [
  {
    id: 1,
    name: 'Sabrina Kalesya',
    username: 'sabrina',
    email: 'sabrina@perusahaan.com',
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
    role: 'Tim',
    jabatan: 'PKL / Magang',
    divisi: 'Lainnya',
    phone: '085711223344',
    alamat: 'Jl. Margonda Raya, Depok',
    nip: 'LAI-2026-005',
  },
];

const TODAY_ISO = getJakartaTodayISO();

const DEFAULT_PRESENSI = [
  {
    id: 101,
    user_id: 1,
    name: 'Sabrina Kalesya',
    divisi: 'Developer',
    jabatan: 'Leader',
    tanggal: TODAY_ISO,
    masuk: '08:54',
    keluar: '17:05',
    tipe: 'WFO',
    metode: 'Selfie',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Tepat Waktu',
    status_pulang: 'Tepat Waktu',
    keterlambatan_alasan: null,
    foto: null,
    foto_keluar: null,
  },
  {
    id: 102,
    user_id: 2,
    name: 'Rizky Pratama',
    divisi: 'Creative Design',
    jabatan: 'Anggota',
    tanggal: TODAY_ISO,
    masuk: '08:56',
    keluar: '—',
    tipe: 'WFO',
    pulang_tipe: 'WFA',
    wfa_jam_request: '16:45',
    wfa_alasan: 'Melanjutkan finalisasi desain banner klien dari rumah.',
    wfa_status: 'Menunggu Persetujuan',
    metode: 'Selfie',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Tepat Waktu',
    keterlambatan_alasan: null,
    foto: null,
    foto_keluar: null,
  },
  {
    id: 103,
    user_id: 3,
    name: 'Aulia Rahma',
    divisi: 'Marketing',
    jabatan: 'Anggota',
    tanggal: TODAY_ISO,
    masuk: '09:14',
    keluar: '—',
    tipe: 'WFO',
    pulang_tipe: 'WFA',
    wfa_jam_request: '16:50',
    wfa_alasan: 'Meeting online lanjutan bersama prospek klien sore.',
    wfa_status: 'Menunggu Persetujuan',
    metode: 'Selfie',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Terlambat',
    keterlambatan_alasan: 'Kepadatan lalu lintas pagi hari',
    foto: null,
    foto_keluar: null,
  },
  {
    id: 104,
    user_id: 4,
    name: 'Nadia Kusuma',
    divisi: 'Marketing',
    jabatan: 'Leader',
    tanggal: TODAY_ISO,
    masuk: '08:50',
    keluar: '17:05',
    tipe: 'WFO',
    metode: 'Selfie',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Tepat Waktu',
    status_pulang: 'Tepat Waktu',
    keterlambatan_alasan: null,
    foto: null,
    foto_keluar: null,
  },
];

const DEFAULT_WFA_REQUESTS = [
  {
    id: 102,
    user_id: 2,
    email: 'rizky@perusahaan.com',
    name: 'Rizky Pratama',
    divisi: 'Creative Design',
    jabatan: 'Anggota',
    tanggal: TODAY_ISO,
    masuk: '08:56',
    keluar: '—',
    wfa_jam_request: '16:45',
    wfa_alasan: 'Melanjutkan finalisasi desain banner klien dari rumah.',
    wfa_status: 'Menunggu Persetujuan',
    wfa_catatan_penolakan: null,
    foto_keluar: null,
  },
  {
    id: 103,
    user_id: 3,
    email: 'aulia@perusahaan.com',
    name: 'Aulia Rahma',
    divisi: 'Marketing',
    jabatan: 'Anggota',
    tanggal: TODAY_ISO,
    masuk: '09:14',
    keluar: '—',
    wfa_jam_request: '16:50',
    wfa_alasan: 'Meeting online lanjutan bersama prospek klien sore.',
    wfa_status: 'Menunggu Persetujuan',
    wfa_catatan_penolakan: null,
    foto_keluar: null,
  },
];

const DEFAULT_PERGERAKAN = [
  {
    id: 201,
    user_id: 2,
    name: 'Rizky Pratama',
    divisi: 'Creative Design',
    tanggal: TODAY_ISO,
    jenis: 'kunjungan_kerja',
    jam_mulai: '10:15',
    jam_selesai: '13:00',
    jam_kembali: '12:52',
    tujuan_alasan: 'Kunjungan desain UI ke Klien PT Nusantara',
    status: 'Selesai',
    foto_bukti: null,
    foto_kembali: null,
  },
  {
    id: 202,
    user_id: 3,
    name: 'Aulia Rahma',
    divisi: 'Marketing',
    tanggal: TODAY_ISO,
    jenis: 'kunjungan_kerja',
    jam_mulai: '13:30',
    jam_selesai: '15:30',
    jam_kembali: '—',
    tujuan_alasan: 'Presentasi proposal campaign klien B2B',
    status: 'Berlangsung',
    foto_bukti: null,
    foto_kembali: null,
  },
];

const DEFAULT_PENGAJUAN = [
  {
    id: 301,
    user_id: 3,
    email: 'aulia@perusahaan.com',
    name: 'Aulia Rahma',
    divisi: 'Marketing',
    jenis: 'Cuti',
    tanggal_mulai: '2026-12-10',
    tanggal_selesai: '2026-12-12',
    alasan: 'Keperluan acara keluarga di luar kota',
    dokumen: { name: 'surat-cuti-aulia.pdf', size: '124 KB', type: 'application/pdf', dataUrl: '' },
    status: 'Menunggu',
    alasan_penolakan: null,
    created_at: TODAY_ISO,
  },
  {
    id: 302,
    user_id: 2,
    email: 'rizky@perusahaan.com',
    name: 'Rizky Pratama',
    divisi: 'Creative Design',
    jenis: 'Izin',
    tanggal_mulai: '2026-12-08',
    tanggal_selesai: '2026-12-08',
    alasan: 'Izin kontrol kesehatan gigi terjadwal',
    dokumen: null,
    status: 'Menunggu',
    alasan_penolakan: null,
    created_at: TODAY_ISO,
  },
];

const DEFAULT_LAPORAN = [
  {
    id: 401,
    user_id: 1,
    name: 'Sabrina Kalesya',
    divisi: 'Developer',
    tanggal: TODAY_ISO,
    title: 'Sinkronisasi API Presensi & Jadwal Kerja',
    description: 'Menyelesaikan endpoint login, profil, jadwal kerja, dan pengajuan pulang WFA.',
    source: 'Rencana Hari Ini',
    status: 'Selesai',
    progress_note: 'Sudah diuji dan berjalan normal.',
  },
  {
    id: 402,
    user_id: 4,
    name: 'Nadia Kusuma',
    divisi: 'Marketing',
    tanggal: TODAY_ISO,
    title: 'Penyusunan Strategi Campaign Q1',
    description: 'Menyusun target leads dan materi pitch dek klien korporasi.',
    source: 'Rencana Hari Ini',
    status: 'Dalam Proses',
    progress_note: 'Menunggu review akhir Direktur Pemasaran.',
  },
  {
    id: 403,
    user_id: 3,
    name: 'Aulia Rahma',
    divisi: 'Marketing',
    tanggal: TODAY_ISO,
    title: 'Follow-up Prospek Klien Sektor Retail',
    description: 'Mengirimkan penawaran kerja sama dan menjadwalkan demo produk.',
    source: 'Rencana Hari Ini',
    status: 'Belum Selesai',
    progress_note: 'Menunggu konfirmasi jadwal presentasi.',
  },
];

const DEFAULT_EVALUATIONS = [
  {
    id: 501,
    user_id: 1,
    email: 'sabrina@perusahaan.com',
    name: 'Sabrina Kalesya',
    divisi: 'Developer',
    periode: 'November 2026',
    tanggal: '2026-11-30',
    evaluator: 'Hendra Wijaya (Direktur Utama)',
    scores: {
      kedisiplinan: 5,
      kesesuaian: 5,
      penyelesaian: 4,
      inisiatif: 5,
      laporan: 4,
    },
    catatan: 'Konsisten menyelesaikan integrasi sistem absensi dan laporan tepat waktu.',
    peningkatan: 'Tingkatkan dokumentasi teknis untuk setiap rilis fitur.',
  },
  {
    id: 502,
    user_id: 3,
    email: 'aulia@perusahaan.com',
    name: 'Aulia Rahma',
    divisi: 'Marketing',
    periode: 'November 2026',
    tanggal: '2026-11-30',
    evaluator: 'Sinta Maharani (Direktur Pemasaran)',
    scores: {
      kedisiplinan: 4,
      kesesuaian: 5,
      penyelesaian: 4,
      inisiatif: 5,
      laporan: 4,
    },
    catatan: 'Proaktif melakukan pendekatan ke prospek baru dan menjaga konversi tim Marketing.',
    peningkatan: 'Perketat kedisiplinan jam datang pagi.',
  },
];

const DEFAULT_NOTIFICATIONS = [
  {
    id: 1,
    tipe: 'wfa',
    judul: 'Pengajuan Pulang WFA Baru',
    pesan: 'Aulia Rahma mengajukan absen pulang WFA pukul 16:50 WIB.',
    detail: 'Alasan: Meeting online lanjutan bersama prospek klien sore.',
    is_read: false,
    created_at: 'Hari ini · 16:50',
  },
  {
    id: 2,
    tipe: 'pengajuan',
    judul: 'Pengajuan Cuti Baru',
    pesan: 'Aulia Rahma mengajukan cuti tanggal 2026-12-10 s.d. 2026-12-12.',
    detail: 'Keperluan acara keluarga di luar kota',
    is_read: false,
    created_at: 'Hari ini · 08:40',
  },
  {
    id: 3,
    tipe: 'evaluasi',
    judul: 'Periode Evaluasi Desember 2026',
    pesan: 'Pengisian evaluasi bulanan anggota tim dibuka hingga akhir bulan.',
    detail: '',
    is_read: true,
    created_at: 'Kemarin · 09:00',
  },
];


const PIMPINAN_MENU = [
  { id: 'Dashboard', label: 'Dashboard' },
  { id: 'Data Tim', label: 'Data Tim' },
  { id: 'Presensi Tim', label: 'Presensi Tim' },
  { id: 'Persetujuan Absen Pulang', label: 'Persetujuan Pulang' },
  { id: 'Pergerakan Harian', label: 'Pergerakan Harian' },
  { id: 'Pengajuan', label: 'Pengajuan' },
  { id: 'Monitoring Laporan', label: 'Monitoring Laporan' },
  { id: 'Evaluasi Tim', label: 'Evaluasi Tim' },
  { id: 'Pengaturan', label: 'Pengaturan' },
];

const PIMPINAN_TITLES = {
  Dashboard: 'Dashboard Pimpinan',
  'Data Tim': 'Manajemen Data Tim',
  'Presensi Tim': 'Monitoring Presensi Tim',
  'Persetujuan Absen Pulang': 'Persetujuan Absen Pulang',
  'Pergerakan Harian': 'Pergerakan Harian Tim',
  Pengajuan: 'Persetujuan Pengajuan',
  'Monitoring Laporan': 'Monitoring Laporan Harian',
  'Evaluasi Tim': 'Evaluasi Kinerja Tim',
  Pengaturan: 'Pengaturan Jam Kerja & Divisi',
  Profil: 'Profil Pimpinan',
};

const PIMPINAN_ICONS = {
  Dashboard: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z" />
    </svg>
  ),
  'Data Tim': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  'Presensi Tim': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M8 2v4M16 2v4M3 10h18" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  ),
  'Persetujuan Absen Pulang': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  'Pergerakan Harian': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  Pengajuan: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M16.5 11.5 11 17l-2.5.5.5-2.5 5.5-5.5a1.4 1.4 0 0 1 2 2z" />
    </svg>
  ),
  'Monitoring Laporan': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  ),
  'Evaluasi Tim': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  Pengaturan: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.82 1 1.48 1.05H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
};

function getInitials(name = 'Pimpinan') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('');
}

function generateNextNip(members = [], divisi = '') {
  const cleanDiv = (divisi || '').trim().toLowerCase();
  const presetPrefixes = {
    developer: 'DEV',
    marketing: 'MKT',
    'creative design': 'CRE',
    design: 'CRE',
    lainnya: 'LAI',
    pimpinan: 'PIM',
    finance: 'FIN',
    hrd: 'HRD',
  };
  let prefix = presetPrefixes[cleanDiv];
  if (!prefix) {
    const letters = (divisi || '').replace(/[^a-zA-Z]/g, '').toUpperCase();
    prefix = letters.length >= 2 ? letters.slice(0, 3).padEnd(3, 'X') : 'TIM';
  }

  const maxSeq = members.reduce((max, item) => {
    const match = String(item?.nip || '').match(/(\d+)$/);
    const num = match ? Number(match[1]) : 0;
    return Number.isFinite(num) && num > max ? num : max;
  }, members.length);

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${nextSeq}`;
}

function statusPillClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('tepat') || s.includes('setuju') || s.includes('selesai')) return 'pim-pill pim-pill-mint';
  if (s.includes('terlambat') || s.includes('tolak') || s.includes('belum') || s.includes('lebih awal')) return 'pim-pill pim-pill-pink';
  if (s.includes('menunggu') || s.includes('proses') || s.includes('berlangsung') || s.includes('lembur')) return 'pim-pill pim-pill-peach';
  return 'pim-pill pim-pill-lavender';
}

function PasswordInput({ value, onChange, placeholder, required = false, minLength }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="pim-pw-wrap">
      <input
        type={visible ? 'text' : 'password'}
        className="profile-input"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
      />
      <button
        type="button"
        className="pim-pw-toggle"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
      >
        {visible ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

function getClockOutRequestStatus(item) {
  return (
    item.request_status ||
    (item.request_type === 'WFO_LEBIH_AWAL'
      ? item.early_leave_status
      : item.wfa_status) ||
    'Menunggu Persetujuan'
  );
}
export default function PimpinanApp({ user, onLogout }) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const [profile, setProfile] = useState(() => ({
    id: user?.id || 6,
    name: user?.name || 'Hendra Wijaya',
    email: user?.email || 'pimpinan@perusahaan.com',
    username: user?.username || 'pimpinan',
    role: user?.role || 'Pimpinan',
    jabatan: user?.jabatan || 'Direktur Utama',
    divisi: user?.divisi || 'Pimpinan',
    phone: user?.phone || '081234567890',
    alamat: user?.alamat || 'Kantor Pusat, Jakarta',
    nip: user?.nip || 'PIM-2020-001',
    photo: user?.photo || '',
  }));

  const viewerRole = profile.role || 'Pimpinan';
  const isMarketingDirector = viewerRole.toLowerCase() === 'direktur pemasaran';
  const roleLabelShort = isMarketingDirector ? 'DIREKTUR PEMASARAN' : 'DIREKTUR UTAMA';

  const [toast, setToast] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(() =>
    readStorageJson(PIMPINAN_NOTIF_STORAGE_KEY, DEFAULT_NOTIFICATIONS)
  );

  // Core Pimpinan data states
  const [dashStats, setDashStats] = useState({
    total_tim: DEFAULT_TEAM.length,
    hadir_hari_ini: 4,
    terlambat_hari_ini: 1,
    pengajuan_menunggu: 2,
    wfa_menunggu: 2,
    pergerakan_aktif: 1,
  });
  const [recentLate, setRecentLate] = useState([]);
  const [activities, setActivities] = useState([]);

  const [divisions, setDivisions] = useState(() => loadCachedDivisions());
  const [divisionModalOpen, setDivisionModalOpen] = useState(false);
  const [editingDivision, setEditingDivision] = useState(null);
  const [divisionForm, setDivisionForm] = useState({ name: '', positionsText: '' });
  const [divisionFormError, setDivisionFormError] = useState('');
  const [divisionToDelete, setDivisionToDelete] = useState(null);

  const [teamList, setTeamList] = useState(() => readStorageJson(TEAM_STORAGE_KEY, DEFAULT_TEAM));
  const [picOptions, setPicOptions] = useState([]);
  const [teamSearch, setTeamSearch] = useState('');
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    username: '',
    email: '',
    jabatan: '',
    divisi: '',
    phone: '',
    nip: '',
    bergabung_sejak: '',
    asal_instansi: '',
    alamat: '',
    role: 'Tim',
    is_active: true,
    pic_id: '',
    password: '',
    password_confirmation: '',
  });
  const [rolesList, setRolesList] = useState([
    { id: 1, name: 'Tim' },
    { id: 2, name: 'Pimpinan' },
    { id: 3, name: 'Direktur' },
  ]);
  const [newRoleName, setNewRoleName] = useState('');
  const [showAddRole, setShowAddRole] = useState(false);
  const [memberFormError, setMemberFormError] = useState('');
  const [nipManuallyEdited, setNipManuallyEdited] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const [presensiList, setPresensiList] = useState([]);
  const [presensiFilter, setPresensiFilter] = useState('Semua');
  const [presensiSearch, setPresensiSearch] = useState('');

  const [wfaRequests, setWfaRequests] = useState([]);
  const [wfaFilter, setWfaFilter] = useState('Semua');
  const [rejectWfaTarget, setRejectWfaTarget] = useState(null);
  const [rejectWfaReason, setRejectWfaReason] = useState('');
  const [rejectWfaError, setRejectWfaError] = useState('');

  const [pergerakanList, setPergerakanList] = useState([]);
  const [pergerakanFilter, setPergerakanFilter] = useState('Semua');
  const [rejectPergerakanTarget, setRejectPergerakanTarget] = useState(null);
  const [rejectPergerakanReason, setRejectPergerakanReason] = useState('');
  const [rejectPergerakanError, setRejectPergerakanError] = useState('');

  const [pengajuanList, setPengajuanList] = useState([]);
  const [pengajuanFilter, setPengajuanFilter] = useState('Semua');
  const [rejectModalTarget, setRejectModalTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  const [laporanList, setLaporanList] = useState([]);
  const [laporanDate, setLaporanDate] = useState('');
  const [laporanMemberFilter, setLaporanMemberFilter] = useState('Semua');

  const [evaluations, setEvaluations] = useState(() => readStorageJson(EVAL_STORAGE_KEY, DEFAULT_EVALUATIONS));
  const [editingEvalId, setEditingEvalId] = useState(null);
  const [evalToDelete, setEvalToDelete] = useState(null);
  const [evalForm, setEvalForm] = useState({
    user_id: '',
    periode: 'Desember 2026',
    catatan: '',
    peningkatan: '',
  });
  const [evalDivision, setEvalDivision] = useState('');

  const [settings, setSettings] = useState(() => loadCachedSettings());
  const [previewMedia, setPreviewMedia] = useState(null);

  const notifyToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast(current => (current === msg ? '' : current));
    }, 3200);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [
          dashRes,
          teamRes,
          presRes,
          wfaRes,
          mvRes,
          pgjRes,
          lapRes,
          evalRes,
          divRes,
          setRes,
          notifRes,
        ] = await Promise.allSettled([
          fetchPimpinanDashboardApi(viewerRole),
          fetchTeamApi('', viewerRole),
          fetchPimpinanPresensiApi(viewerRole),
          fetchWfaRequestsApi(viewerRole),
          fetchPimpinanPergerakanApi(viewerRole),
          fetchPimpinanPengajuanApi(viewerRole),
          fetchPimpinanLaporanApi('', viewerRole),
          fetchPimpinanEvaluasiApi(viewerRole),
          fetchDivisionsApi(),
          fetchSettingsApi(),
          fetchNotificationsApi(viewerRole),
        ]);

        if (!active) return;

        if (dashRes.status === 'fulfilled' && dashRes.value?.stats) {
          setDashStats(dashRes.value.stats);
          setRecentLate(dashRes.value.recent_late || []);
          setActivities(dashRes.value.activities || []);
        }
        if (teamRes.status === 'fulfilled' && Array.isArray(teamRes.value?.members)) {
          setTeamList(teamRes.value.members);
          setPicOptions(teamRes.value.pic_options || []);
          if (!isMarketingDirector) {
            writeStorageJson(TEAM_STORAGE_KEY, teamRes.value.members);
          }
        }
        if (presRes.status === 'fulfilled' && Array.isArray(presRes.value?.records)) {
          setPresensiList(presRes.value.records);
        }
        if (wfaRes.status === 'fulfilled' && Array.isArray(wfaRes.value?.requests)) {
          setWfaRequests(wfaRes.value.requests);
          if (!isMarketingDirector) {
            writeStorageJson(WFA_REQUESTS_KEY, wfaRes.value.requests);
          }
        }
        if (mvRes.status === 'fulfilled' && Array.isArray(mvRes.value?.movements)) {
          setPergerakanList(mvRes.value.movements);
        }
        if (pgjRes.status === 'fulfilled' && Array.isArray(pgjRes.value?.requests)) {
          setPengajuanList(pgjRes.value.requests);
          if (!isMarketingDirector) {
            writeStorageJson(PENGAJUAN_STORAGE_KEY, pgjRes.value.requests);
          }
        } else {
          const cachedPgj = readStorageJson(PENGAJUAN_STORAGE_KEY, null);
          if (Array.isArray(cachedPgj)) setPengajuanList(cachedPgj);
        }
        if (lapRes.status === 'fulfilled' && Array.isArray(lapRes.value?.reports)) {
          setLaporanList(lapRes.value.reports);
        }
        if (evalRes.status === 'fulfilled' && Array.isArray(evalRes.value?.evaluations)) {
          setEvaluations(evalRes.value.evaluations);
          if (!isMarketingDirector) {
            writeStorageJson(EVAL_STORAGE_KEY, evalRes.value.evaluations);
          }
        }
        if (divRes.status === 'fulfilled' && Array.isArray(divRes.value?.divisions) && divRes.value.divisions.length > 0) {
          setDivisions(divRes.value.divisions);
          saveCachedDivisions(divRes.value.divisions);
        }
        if (setRes.status === 'fulfilled' && setRes.value?.settings) {
          const next = { ...DEFAULT_SETTINGS, ...setRes.value.settings };
          setSettings(next);
          saveCachedSettings(next);
        }
        if (notifRes.status === 'fulfilled' && Array.isArray(notifRes.value?.notifications)) {
          setNotifications(notifRes.value.notifications);
          writeStorageJson(PIMPINAN_NOTIF_STORAGE_KEY, notifRes.value.notifications);
        }
      } catch {
        // Offline fallback uses state initialized from defaults / localStorage
      }
    };

    load();
    const syncWfa = () => {
      const localWfa = readStorageJson(WFA_REQUESTS_KEY, null);
      if (Array.isArray(localWfa)) setWfaRequests(localWfa);
    };
    window.addEventListener('sihadir_wfa_updated', syncWfa);
    return () => {
      active = false;
      window.removeEventListener('sihadir_wfa_updated', syncWfa);
    };
  }, [isMarketingDirector, viewerRole]);

  // Scoped datasets so Direktur Pemasaran and Direktur Utama have distinct role & data
  const scopedTeam = useMemo(
    () => (isMarketingDirector ? teamList.filter(isMarketingScopeMember) : teamList),
    [isMarketingDirector, teamList]
  );

  const scopedPresensi = useMemo(
    () => (isMarketingDirector ? presensiList.filter(isMarketingScopeMember) : presensiList),
    [isMarketingDirector, presensiList]
  );

  const scopedWfaRequests = useMemo(
    () => (isMarketingDirector ? wfaRequests.filter(isMarketingScopeMember) : wfaRequests),
    [isMarketingDirector, wfaRequests]
  );

  const scopedPergerakan = useMemo(
    () => (isMarketingDirector ? pergerakanList.filter(isMarketingScopeMember) : pergerakanList),
    [isMarketingDirector, pergerakanList]
  );

  const scopedPengajuan = useMemo(
    () => (isMarketingDirector ? pengajuanList.filter(isMarketingScopeMember) : pengajuanList),
    [isMarketingDirector, pengajuanList]
  );

  const scopedLaporan = useMemo(
    () => (isMarketingDirector ? laporanList.filter(isMarketingScopeMember) : laporanList),
    [isMarketingDirector, laporanList]
  );

  const scopedEvaluations = useMemo(
    () => (isMarketingDirector ? evaluations.filter(isMarketingScopeMember) : evaluations),
    [isMarketingDirector, evaluations]
  );

  const derivedStats = useMemo(() => {
    const waitingStatuses = ['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'];
    const waitingCount = scopedPengajuan.filter(p => waitingStatuses.includes(p.status)).length;
    const waitingWfaCount = scopedWfaRequests.filter(w => w.wfa_status === 'Menunggu Persetujuan').length;
    const activeMvCount = scopedPergerakan.filter(m => m.status === 'Berlangsung' || m.status === 'Di Luar Kantor').length;
    return {
      total_tim: scopedTeam.length || dashStats.total_tim,
      hadir_hari_ini: scopedPresensi.filter(p => p.tanggal === TODAY_ISO).length || dashStats.hadir_hari_ini,
      terlambat_hari_ini: scopedPresensi.filter(p => p.tanggal === TODAY_ISO && p.status === 'Terlambat').length,
      pengajuan_menunggu: waitingCount,
      wfa_menunggu: waitingWfaCount,
      pergerakan_aktif: activeMvCount,
    };
  }, [dashStats.hadir_hari_ini, dashStats.total_tim, scopedPengajuan, scopedPergerakan, scopedPresensi, scopedTeam.length, scopedWfaRequests]);

  const displayedLate = useMemo(() => {
    if (recentLate.length > 0 && !isMarketingDirector) return recentLate;
    return scopedPresensi
      .filter(r => r.status === 'Terlambat')
      .slice(0, 5)
      .map(r => ({
        id: r.id,
        name: r.name,
        divisi: r.divisi,
        tanggal: r.tanggal,
        masuk: r.masuk,
        tipe: r.tipe,
        alasan: r.keterlambatan_alasan || 'Tidak ada keterangan',
      }));
  }, [isMarketingDirector, recentLate, scopedPresensi]);

  const displayedActivities = useMemo(() => {
    if (activities.length > 0 && !isMarketingDirector) return activities;
    return [
      ...scopedPresensi.slice(0, 3).map(r => ({
        tone: r.status === 'Terlambat' ? 'peach' : 'mint',
        text: `${r.name} absen masuk (${r.tipe}) pukul ${r.masuk} WIB`,
        time: `${r.tanggal} · ${r.status}`,
      })),
      ...scopedWfaRequests.slice(0, 2).map(w => ({
        tone: 'lavender',
        text: `${w.name} mengajukan pulang WFA pukul ${w.wfa_jam_request} WIB`,
        time: `${w.tanggal} · ${w.wfa_status}`,
      })),
    ];
  }, [activities, isMarketingDirector, scopedPresensi, scopedWfaRequests]);

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.is_read).length,
    [notifications]
  );

  const initials = getInitials(profile.name);

  const selectMenu = (id) => {
    setActiveMenu(id);
    setSidebarOpen(false);
    setNotifOpen(false);
  };

  /* ================= HANDLERS: NOTIFIKASI ================= */
  const handleMarkAllRead = async () => {
    const updated = notifications.map(n => ({ ...n, is_read: true }));
    setNotifications(updated);
    writeStorageJson(PIMPINAN_NOTIF_STORAGE_KEY, updated);
    try {
      await readAllNotificationsApi(viewerRole);
    } catch {
      // ignore offline
    }
    notifyToast('Semua notifikasi ditandai sudah dibaca.');
  };

  /* ================= HANDLERS: DIVISI & JABATAN DINAMIS ================= */
  const getPositionsForDivision = useCallback((divisionName) => {
    const found = divisions.find(d => d.name.toLowerCase() === String(divisionName || '').toLowerCase());
    return Array.isArray(found?.positions) && found.positions.length > 0 ? found.positions : ['Anggota'];
  }, [divisions]);

  const openAddDivision = () => {
    setEditingDivision(null);
    setDivisionForm({ name: '', positionsText: 'Leader, Anggota' });
    setDivisionFormError('');
    setDivisionModalOpen(true);
  };

  const openEditDivision = (div) => {
    setEditingDivision(div);
    setDivisionForm({
      name: div.name,
      positionsText: Array.isArray(div.positions) ? div.positions.join(', ') : '',
    });
    setDivisionFormError('');
    setDivisionModalOpen(true);
  };

  const handleSaveDivision = async (e) => {
    e.preventDefault();
    setDivisionFormError('');
    const name = divisionForm.name.trim();
    const positions = Array.from(
      new Set(
        divisionForm.positionsText
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
      )
    );

    if (!name) {
      setDivisionFormError('Nama divisi wajib diisi.');
      return;
    }
    if (positions.length === 0) {
      setDivisionFormError('Masukkan minimal 1 jabatan (pisahkan dengan koma).');
      return;
    }

    const payload = {
      name,
      positions,
      is_leadership: name.toLowerCase() === 'pimpinan',
    };

    try {
      if (editingDivision) {
        const res = await updateDivisionApi(editingDivision.id, payload);
        const updated = res.division || { ...editingDivision, ...payload };
        const nextList = divisions.map(d => (d.id === editingDivision.id ? updated : d));
        setDivisions(nextList);
        saveCachedDivisions(nextList);
        notifyToast(`Divisi ${updated.name} berhasil diperbarui.`);
      } else {
        const res = await createDivisionApi(payload);
        const created = res.division || { id: Date.now(), ...payload };
        const nextList = [...divisions, created];
        setDivisions(nextList);
        saveCachedDivisions(nextList);
        notifyToast(`Divisi ${created.name} berhasil ditambahkan.`);
      }
      setDivisionModalOpen(false);
    } catch (err) {
      if (err instanceof TypeError) {
        if (editingDivision) {
          const updated = { ...editingDivision, ...payload };
          const nextList = divisions.map(d => (d.id === editingDivision.id ? updated : d));
          setDivisions(nextList);
          saveCachedDivisions(nextList);
          notifyToast(`Divisi ${updated.name} diperbarui (mode lokal).`);
        } else {
          const created = { id: Date.now(), ...payload };
          const nextList = [...divisions, created];
          setDivisions(nextList);
          saveCachedDivisions(nextList);
          notifyToast(`Divisi ${created.name} ditambahkan (mode lokal).`);
        }
        setDivisionModalOpen(false);
      } else {
        setDivisionFormError(err.message || 'Gagal menyimpan divisi.');
      }
    }
  };

  const handleConfirmDeleteDivision = async () => {
    if (!divisionToDelete) return;
    const targetId = divisionToDelete.id;
    try {
      await deleteDivisionApi(targetId);
    } catch (err) {
      if (!(err instanceof TypeError)) {
        notifyToast(err.message || 'Gagal menghapus divisi.');
        setDivisionToDelete(null);
        return;
      }
    }
    const nextList = divisions.filter(d => d.id !== targetId);
    const finalList = nextList.length > 0 ? nextList : DEFAULT_DIVISIONS;
    setDivisions(finalList);
    saveCachedDivisions(finalList);
    setDivisionToDelete(null);
    notifyToast('Divisi berhasil dihapus.');
  };

  /* ================= HANDLERS: DATA TIM ================= */
  const selectableDivisions = useMemo(
    () => (divisions.length > 0 ? divisions : DEFAULT_DIVISIONS),
    [divisions]
  );

  const openAddMember = () => {
    const defaultDiv = isMarketingDirector
      ? (selectableDivisions.find(d => d.name.toLowerCase().includes('marketing'))?.name || 'Marketing')
      : (selectableDivisions[0]?.name || 'Developer');
    const defaultPos = getPositionsForDivision(defaultDiv)[0] || 'Anggota';

    setEditingMember(null);
    setMemberFormError('');
    setNipManuallyEdited(false);
    setMemberForm({
      name: '',
      username: '',
      email: '',
      jabatan: defaultPos,
      divisi: defaultDiv,
      phone: '',
      nip: generateNextNip(teamList, defaultDiv),
      bergabung_sejak: TODAY_ISO,
      asal_instansi: '',
      alamat: '',
      role: 'Tim',
      is_active: true,
      pic_id: '',
      password: '',
      password_confirmation: '',
    });
    setMemberModalOpen(true);
  };

  useEffect(() => {
    fetchRolesApi()
      .then(res => {
        if (Array.isArray(res?.roles) && res.roles.length > 0) {
          setRolesList(res.roles);
        }
      })
      .catch(() => {});
  }, []);

  const handleAddRole = async () => {
    const trimmed = newRoleName.trim();
    if (!trimmed) return;
    try {
      const res = await createRoleApi({ name: trimmed });
      if (res?.role) {
        setRolesList(prev => [...prev, res.role]);
        setMemberForm(prev => ({ ...prev, role: res.role.name }));
        setNewRoleName('');
        setShowAddRole(false);
        notifyToast(`Role "${res.role.name}" berhasil ditambahkan.`);
      }
    } catch (err) {
      notifyToast(err.message || 'Gagal menambahkan role.');
    }
  };

  const openEditMember = (member) => {
    setEditingMember(member);
    setMemberFormError('');
    setNipManuallyEdited(true);
    setMemberForm({
      name: member.name || '',
      username: member.username || '',
      email: member.email || '',
      jabatan: member.jabatan || '',
      divisi: member.divisi || '',
      phone: member.phone || '',
      nip: member.nip || generateNextNip(teamList, member.divisi || ''),
      bergabung_sejak: member.bergabung_sejak || '',
      asal_instansi: member.asal_instansi || '',
      alamat: member.alamat || '',
      role: member.role || 'Tim',
      is_active: member.is_active !== undefined ? Boolean(member.is_active) : true,
      pic_id: member.pic_id ? String(member.pic_id) : '',
      password: '',
      password_confirmation: '',
    });
    setMemberModalOpen(true);
  };

  
  const handleSaveMember = async (e) => {
    e.preventDefault();
    setMemberFormError('');

    if (
      !memberForm.name.trim() ||
      !memberForm.username.trim() ||
      !memberForm.email.trim() ||
      !memberForm.divisi.trim() ||
      !memberForm.jabatan.trim()
    ) {
      setMemberFormError('Nama, username, email, divisi, dan jabatan wajib diisi.');
      return;
    }

    if (!editingMember) {
      if (memberForm.password.length < 6) {
        setMemberFormError('Password awal minimal 6 karakter.');
        return;
      }
      if (memberForm.password !== memberForm.password_confirmation) {
        setMemberFormError('Konfirmasi password awal tidak cocok.');
        return;
      }
    }

    const payload = {
      name: memberForm.name.trim(),
      username: memberForm.username.trim(),
      email: memberForm.email.trim(),
      divisi: memberForm.divisi.trim(),
      jabatan: memberForm.jabatan.trim(),
      phone: memberForm.phone.trim(),
      nip: memberForm.nip.trim(),
      bergabung_sejak: memberForm.bergabung_sejak.trim(),
      asal_instansi: memberForm.asal_instansi.trim(),
      alamat: memberForm.alamat.trim(),
      role: memberForm.role || 'Tim',
      is_active: Boolean(memberForm.is_active),
      pic_id: memberForm.pic_id ? Number(memberForm.pic_id) : null,
      ...(!editingMember ? { password: memberForm.password } : {}),
    };

    const selectedPicObj = picOptions.find(p => String(p.id) === String(memberForm.pic_id));

    try {
      if (editingMember) {
        const res = await updateTeamApi(editingMember.id, payload);
        const updatedMember = {
          ...(res.member || { ...editingMember, ...payload }),
          nip: res.member?.nip || payload.nip || editingMember.nip,
          pic_id: res.member?.pic_id ?? payload.pic_id,
          pic_name: res.member?.pic_name || selectedPicObj?.name || null,
        };
        const nextList = teamList.map(m =>
          m.id === editingMember.id ? updatedMember : m
        );
        setTeamList(nextList);
        writeStorageJson(TEAM_STORAGE_KEY, nextList);
        notifyToast('Data anggota tim berhasil diperbarui.');
      } else {
        const res = await createTeamApi(payload);
        const createdRaw = res.member || { id: Date.now(), role: 'Tim', ...payload };
        const created = {
          ...createdRaw,
          nip: createdRaw.nip || payload.nip,
          pic_id: createdRaw.pic_id ?? payload.pic_id,
          pic_name: createdRaw.pic_name || selectedPicObj?.name || null,
        };
        const storedRecord = { ...created, password: memberForm.password };
        const nextList = [...teamList, storedRecord];
        setTeamList(nextList);
        writeStorageJson(TEAM_STORAGE_KEY, nextList);

        if (memberForm.password && created.email) {
          const pwMap = readStorageJson('sihadir_account_passwords_v1', {});
          pwMap[created.email.toLowerCase()] = memberForm.password;
          writeStorageJson('sihadir_account_passwords_v1', pwMap);
        }

        notifyToast('Anggota tim baru berhasil ditambahkan.');
      }

      setMemberModalOpen(false);
    } catch (err) {
      if (err instanceof TypeError) {
        if (editingMember) {
          const updatedMember = { ...editingMember, ...payload };
          const nextList = teamList.map(m =>
            m.id === editingMember.id ? updatedMember : m
          );
          setTeamList(nextList);
          writeStorageJson(TEAM_STORAGE_KEY, nextList);
          notifyToast('Data anggota tim diperbarui (mode lokal).');
        } else {
          const created = {
            id: Date.now(),
            role: 'Tim',
            ...payload,
          };
          const nextList = [...teamList, created];
          setTeamList(nextList);
          writeStorageJson(TEAM_STORAGE_KEY, nextList);

          if (memberForm.password && created.email) {
            const pwMap = readStorageJson('sihadir_account_passwords_v1', {});
            pwMap[created.email.toLowerCase()] = memberForm.password;
            writeStorageJson('sihadir_account_passwords_v1', pwMap);
          }

          notifyToast('Anggota tim ditambahkan (mode lokal).');
        }

        setMemberModalOpen(false);
      } else {
        setMemberFormError(err.message || 'Gagal menyimpan data tim.');
      }
    }
  };

  const handleAssignPic = async (member, picId) => {
    if (!picId) return;

    try {
      const res = await assignPicApi(member.id, Number(picId));

      const selectedPic = picOptions.find(
        pic => Number(pic.id) === Number(picId)
      );

      const updatedMember = {
        ...member,
        pic_id: Number(picId),
        pic_name: res.pic?.name || selectedPic?.name || '',
      };

      const nextList = teamList.map(m =>
        m.id === member.id ? updatedMember : m
      );

      setTeamList(nextList);
      writeStorageJson(TEAM_STORAGE_KEY, nextList);

      notifyToast('PIC berhasil ditentukan.');
    } catch (err) {
      notifyToast(err.message || 'Gagal menentukan PIC.');
    }
  };


  const handleConfirmDeleteMember = async () => {
    if (!memberToDelete) return;
    const targetId = memberToDelete.id;
    try {
      await deleteTeamApi(targetId);
    } catch (err) {
      if (!(err instanceof TypeError)) {
        notifyToast(err.message || 'Gagal menghapus anggota tim.');
        setMemberToDelete(null);
        return;
      }
    }
    const nextList = teamList.filter(m => m.id !== targetId);
    setTeamList(nextList);
    writeStorageJson(TEAM_STORAGE_KEY, nextList);
    setMemberToDelete(null);
    notifyToast('Anggota tim berhasil dihapus.');
  };

  /*
  /* ================= HANDLERS: PERSETUJUAN ABSEN PULANG ================= */

  
  const handleApproveWfa = async (reqItem) => {
    const isEarlyWfo = reqItem.request_type === 'WFO_LEBIH_AWAL';

    const jamPulang = isEarlyWfo
      ? reqItem.early_leave_request_time
      : reqItem.wfa_jam_request;

    try {
      const result = await decideWfaRequestApi(reqItem.id, {
        status: 'WFA Disetujui',
        request_type: isEarlyWfo ? 'WFO_LEBIH_AWAL' : 'WFA',
        catatan_penolakan: null,
        approved_by: `${profile.name} (${profile.jabatan})`,
      });

      const statusPulang =
        result?.status_pulang ??
        result?.attendance?.status_pulang ??
        result?.data?.status_pulang ??
        null;

      const nextWfa = wfaRequests.map(item =>
        item.id === reqItem.id
          ? {
              ...item,
              request_status: 'Disetujui',
              ...(isEarlyWfo
                ? {
                    early_leave_status: 'Disetujui',
                    early_leave_rejection_note: null,
                  }
                : {
                    wfa_status: 'WFA Disetujui',
                    wfa_catatan_penolakan: null,
                  }),
              keluar: result?.keluar ?? jamPulang,
              status_pulang: statusPulang,
            }
          : item
      );

      setWfaRequests(nextWfa);
      writeStorageJson(WFA_REQUESTS_KEY, nextWfa);
      window.dispatchEvent(new Event('sihadir_wfa_updated'));

      setPresensiList(prev =>
        prev.map(item =>
          item.id === reqItem.id
            ? {
                ...item,
                keluar: result?.keluar ?? jamPulang,
                status_pulang: statusPulang,
                ...(isEarlyWfo
                  ? { early_leave_status: 'Disetujui' }
                  : { wfa_status: 'WFA Disetujui' }),
              }
            : item
        )
      );

      pushLocalTimNotification({
        user_id: reqItem.user_id,
        email: reqItem.email,
        tipe: isEarlyWfo ? 'early_leave' : 'wfa',
        judul: isEarlyWfo
          ? 'Permohonan Pulang WFO Lebih Awal Disetujui'
          : 'Absen Pulang WFA Disetujui',
        pesan: `Pengajuan absen pulang tanggal ${reqItem.tanggal} pukul ${jamPulang} WIB telah disetujui.`,
        detail: `Disetujui oleh ${profile.name} (${profile.jabatan}).`,
        target_link: 'Absensi',
      });

      notifyToast(
        `Pengajuan pulang ${isEarlyWfo ? 'WFO lebih awal' : 'WFA'} milik ${reqItem.name} disetujui.`
      );
    } catch (err) {
      notifyToast(err.message || 'Gagal menyetujui pengajuan absen pulang.');
    }
  };

  const openRejectWfaModal = (reqItem) => {
    setRejectWfaTarget(reqItem);
    setRejectWfaReason('');
    setRejectWfaError('');
  };

  const handleSubmitWfaReject = async (e) => {
    e.preventDefault();
    if (!rejectWfaTarget) return;

    const reason = rejectWfaReason.trim();

    if (!reason) {
      setRejectWfaError('Catatan penolakan wajib diisi.');
      return;
    }

    const isEarlyWfo =
      rejectWfaTarget.request_type === 'WFO_LEBIH_AWAL';

    try {
      await decideWfaRequestApi(rejectWfaTarget.id, {
        status: 'WFA Ditolak',
        request_type: isEarlyWfo ? 'WFO_LEBIH_AWAL' : 'WFA',
        catatan_penolakan: reason,
        approved_by: `${profile.name} (${profile.jabatan})`,
      });

      const nextWfa = wfaRequests.map(item =>
        item.id === rejectWfaTarget.id
          ? {
              ...item,
              request_status: 'Ditolak',
              ...(isEarlyWfo
                ? {
                    early_leave_status: 'Ditolak',
                    early_leave_rejection_note: reason,
                  }
                : {
                    wfa_status: 'WFA Ditolak',
                    wfa_catatan_penolakan: reason,
                  }),
              keluar: '—',
              status_pulang: null,
            }
          : item
      );

      setWfaRequests(nextWfa);
      writeStorageJson(WFA_REQUESTS_KEY, nextWfa);
      window.dispatchEvent(new Event('sihadir_wfa_updated'));

      setPresensiList(prev =>
        prev.map(item =>
          item.id === rejectWfaTarget.id
            ? {
                ...item,
                keluar: '—',
                status_pulang: null,
                ...(isEarlyWfo
                  ? {
                      early_leave_status: 'Ditolak',
                      early_leave_rejection_note: reason,
                    }
                  : {
                      wfa_status: 'WFA Ditolak',
                      wfa_catatan_penolakan: reason,
                    }),
              }
            : item
        )
      );

      pushLocalTimNotification({
        user_id: rejectWfaTarget.user_id,
        email: rejectWfaTarget.email,
        tipe: isEarlyWfo ? 'early_leave' : 'wfa',
        judul: isEarlyWfo
          ? 'Permohonan Pulang WFO Lebih Awal Ditolak'
          : 'Absen Pulang WFA Ditolak',
        pesan: `Pengajuan absen pulang tanggal ${rejectWfaTarget.tanggal} ditolak.`,
        detail: `Catatan penolakan dari ${profile.name} (${profile.jabatan}): ${reason}`,
        target_link: 'Absensi',
      });

      notifyToast(
        `Pengajuan pulang ${isEarlyWfo ? 'WFO lebih awal' : 'WFA'} milik ${rejectWfaTarget.name} ditolak.`
      );

      setRejectWfaTarget(null);
      setRejectWfaReason('');
    } catch (err) {
      setRejectWfaError(
        err.message || 'Gagal menolak pengajuan absen pulang.'
      );
    }
  };

  /* ================= HANDLERS: PENGAJUAN ================= */
  const handleApprovePengajuan = async (item) => {
    try {
      await decidePengajuanApi(item.id, { status: 'Disetujui', alasan_penolakan: null });
    } catch (err) {
      if (!(err instanceof TypeError)) {
        notifyToast(err.message || 'Gagal menyetujui pengajuan.');
        return;
      }
    }
    const nextList = pengajuanList.map(p => (p.id === item.id ? { ...p, status: 'Disetujui', alasan_penolakan: null } : p));
    setPengajuanList(nextList);
    if (!isMarketingDirector) {
      writeStorageJson(PENGAJUAN_STORAGE_KEY, nextList);
    }
    pushLocalTimNotification({
      user_id: item.user_id,
      email: item.email,
      tipe: 'pengajuan',
      judul: `Pengajuan ${item.jenis} Disetujui`,
      pesan: `Pengajuan ${item.jenis} (${item.tanggal_mulai} s.d. ${item.tanggal_selesai}) telah disetujui oleh ${profile.jabatan}.`,
      detail: `Alasan pengajuan: ${item.alasan}`,
      target_link: 'Pengajuan',
    });
    notifyToast(`Pengajuan ${item.jenis} milik ${item.name} disetujui.`);
  };

  const openRejectModal = (item) => {
    setRejectModalTarget(item);
    setRejectReason('');
    setRejectError('');
  };

  const handleSubmitReject = async (e) => {
    e.preventDefault();
    if (!rejectModalTarget) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setRejectError('Alasan penolakan wajib diisi sebelum menolak pengajuan.');
      return;
    }

    try {
      await decidePengajuanApi(rejectModalTarget.id, {
        status: 'Ditolak',
        alasan_penolakan: reason,
      });
    } catch (err) {
      if (!(err instanceof TypeError)) {
        setRejectError(err.message || 'Gagal menolak pengajuan.');
        return;
      }
    }

    const nextList = pengajuanList.map(p =>
      p.id === rejectModalTarget.id ? { ...p, status: 'Ditolak', alasan_penolakan: reason } : p
    );
    setPengajuanList(nextList);
    if (!isMarketingDirector) {
      writeStorageJson(PENGAJUAN_STORAGE_KEY, nextList);
    }
    pushLocalTimNotification({
      user_id: rejectModalTarget.user_id,
      email: rejectModalTarget.email,
      tipe: 'pengajuan',
      judul: `Pengajuan ${rejectModalTarget.jenis} Ditolak`,
      pesan: `Pengajuan ${rejectModalTarget.jenis} (${rejectModalTarget.tanggal_mulai} s.d. ${rejectModalTarget.tanggal_selesai}) ditolak oleh ${profile.jabatan}.`,
      detail: `Alasan penolakan: ${reason}`,
      target_link: 'Pengajuan',
    });
    notifyToast(`Pengajuan ${rejectModalTarget.jenis} milik ${rejectModalTarget.name} ditolak.`);
    setRejectModalTarget(null);
    setRejectReason('');
  };

  /* ================= HANDLERS: APPROVAL PERGERAKAN MELEBIHI ESTIMASI ================= */
  const handleApprovePergerakan = async (item) => {
    try {
      const res = await decidePimpinanPergerakanApi(item.id, {
        approval_status: 'Disetujui',
        approved_by: `${profile.name} (${profile.jabatan})`,
      });
      setPergerakanList(prev =>
        prev.map(m =>
          m.id === item.id
            ? { ...m, approval_status: 'Disetujui', approved_by: res.approved_by || profile.name, approval_note: null }
            : m
        )
      );
      notifyToast(`Pergerakan milik ${item.name} disetujui.`);
    } catch (err) {
      notifyToast(err.message || 'Gagal menyetujui pergerakan.');
    }
  };

  const handleSubmitRejectPergerakan = async (e) => {
    e.preventDefault();
    if (!rejectPergerakanTarget) return;
    const reason = rejectPergerakanReason.trim();
    if (!reason) {
      setRejectPergerakanError('Alasan penolakan wajib diisi.');
      return;
    }
    try {
      const res = await decidePimpinanPergerakanApi(rejectPergerakanTarget.id, {
        approval_status: 'Ditolak',
        approval_note: reason,
        approved_by: `${profile.name} (${profile.jabatan})`,
      });
      setPergerakanList(prev =>
        prev.map(m =>
          m.id === rejectPergerakanTarget.id
            ? { ...m, approval_status: 'Ditolak', approval_note: reason, approved_by: res.approved_by || profile.name }
            : m
        )
      );
      notifyToast(`Pergerakan milik ${rejectPergerakanTarget.name} ditolak.`);
      setRejectPergerakanTarget(null);
      setRejectPergerakanReason('');
      setRejectPergerakanError('');
    } catch (err) {
      setRejectPergerakanError(err.message || 'Gagal menolak pergerakan.');
    }
  };

  /* ================= HANDLERS: EVALUASI TIM ================= */
  const handleSubmitEvaluation = async (e) => {
    e.preventDefault();
    if (!evalForm.catatan.trim()) {
      notifyToast('Catatan evaluasi wajib diisi.');
      return;
    }
    const targetMember = evalDivisionMembers.find(m => String(m.id) === String(activeEvalMemberId)) || evalDivisionMembers[0] || null;
    if (!targetMember) {
      notifyToast('Pilih divisi yang memiliki anggota tim terlebih dahulu.');
      return;
    }
    const payload = {
      user_id: Number(targetMember?.id || evalForm.user_id),
      periode: evalForm.periode.trim() || settings.periode_evaluasi,
      catatan: evalForm.catatan.trim(),
      peningkatan: evalForm.peningkatan.trim(),
      evaluator_name: `${profile.name} (${profile.jabatan})`,
    };

    let savedEval = {
      id: Date.now(),
      user_id: payload.user_id,
      name: targetMember?.name || 'Anggota Tim',
      email: targetMember?.email || '',
      divisi: targetMember?.divisi || '—',
      periode: payload.periode,
      tanggal: TODAY_ISO,
      evaluator: payload.evaluator_name,
      catatan: payload.catatan,
      peningkatan: payload.peningkatan,
    };

    try {
      if (editingEvalId) {
        const res = await updateEvaluasiApi(editingEvalId, {
          periode: payload.periode,
          catatan: payload.catatan,
          peningkatan: payload.peningkatan,
        });
        const updatedEval = res?.evaluation
          ? { ...res.evaluation, email: targetMember?.email || '' }
          : { ...savedEval, id: editingEvalId };
        const nextEvals = evaluations.map(ev => (ev.id === editingEvalId ? updatedEval : ev));
        setEvaluations(nextEvals);
        writeStorageJson(EVAL_STORAGE_KEY, nextEvals);
        setEditingEvalId(null);
        setEvalDivision('');
        setEvalForm(prev => ({ ...prev, user_id: '', catatan: '', peningkatan: '' }));
        notifyToast('Catatan evaluasi berhasil diperbarui.');
        return;
      }

      const res = await storeEvaluasiApi(payload);
      if (res.evaluation) {
        savedEval = { ...res.evaluation, email: targetMember?.email || '' };
      }
    } catch (err) {
      if (!(err instanceof TypeError)) {
        notifyToast(err.message || 'Gagal menyimpan evaluasi.');
        return;
      }
    }

    const nextEvals = [savedEval, ...evaluations];
    setEvaluations(nextEvals);
    writeStorageJson(EVAL_STORAGE_KEY, nextEvals);

    pushLocalTimNotification({
      user_id: savedEval.user_id,
      email: savedEval.email,
      tipe: 'evaluasi',
      judul: `Evaluasi Kinerja ${savedEval.periode}`,
      pesan: `${profile.name} (${profile.jabatan}) memberikan catatan evaluasi baru untuk periode ${savedEval.periode}.`,
      detail: `${savedEval.catatan}${savedEval.peningkatan ? ` · Fokus peningkatan: ${savedEval.peningkatan}` : ''}`,
      target_link: 'Evaluasi',
    });

    setEvalDivision('');
    setEvalForm(prev => ({ ...prev, user_id: '', catatan: '', peningkatan: '' }));
    notifyToast(`Catatan evaluasi untuk ${savedEval.name} berhasil dikirim.`);
  };

  const handleEditEvaluation = (ev) => {
    setEditingEvalId(ev.id);
    const evaluationMember = scopedTeam.find(m => String(m.id) === String(ev.user_id));
    setEvalDivision(ev.divisi || evaluationMember?.divisi || evalDivisionOptions[0] || '');
    setEvalForm({
      user_id: String(ev.user_id || activeEvalMemberId),
      periode: ev.periode || settings.periode_evaluasi,
      catatan: ev.catatan || '',
      peningkatan: ev.peningkatan || '',
    });
  };

  const handleConfirmDeleteEvaluation = async () => {
    if (!evalToDelete) return;
    try {
      await deleteEvaluasiApi(evalToDelete.id);
    } catch (err) {
      if (!(err instanceof TypeError)) {
        notifyToast(err.message || 'Gagal menghapus catatan evaluasi.');
        setEvalToDelete(null);
        return;
      }
    }
    const nextEvals = evaluations.filter(ev => ev.id !== evalToDelete.id);
    setEvaluations(nextEvals);
    writeStorageJson(EVAL_STORAGE_KEY, nextEvals);
    if (editingEvalId === evalToDelete.id) {
      setEditingEvalId(null);
      setEvalForm(prev => ({ ...prev, catatan: '', peningkatan: '' }));
    }
    notifyToast('Catatan evaluasi berhasil dihapus.');
    setEvalToDelete(null);
  };

  /* ================= HANDLERS: PENGATURAN ================= */
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const payload = {
      jam_masuk: settings.tim_weekday_masuk,
      jam_pulang: settings.tim_weekday_pulang,
      tim_weekday_masuk: settings.tim_weekday_masuk,
      tim_weekday_pulang: settings.tim_weekday_pulang,
      tim_saturday_masuk: settings.tim_saturday_masuk,
      tim_saturday_pulang: settings.tim_saturday_pulang,
      pkl_weekday_masuk: settings.pkl_weekday_masuk,
      pkl_weekday_pulang: settings.pkl_weekday_pulang,
      pkl_saturday_masuk: settings.pkl_saturday_masuk,
      pkl_saturday_pulang: settings.pkl_saturday_pulang,
      batas_telat_menit: Number(settings.batas_telat_menit),
      batas_lembur_menit: Number(settings.batas_lembur_menit),
      kuota_cuti_tahunan: Number(settings.kuota_cuti_tahunan),
      nama_kantor: settings.nama_kantor,
      latitude: Number(settings.latitude),
      longitude: Number(settings.longitude),
      radius_meter: Number(settings.radius_meter),
      periode_evaluasi: settings.periode_evaluasi,
    };

    try {
      const res = await updateSettingsApi(payload);
      if (res.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...res.settings };
        setSettings(merged);
        saveCachedSettings(merged);
      }
      notifyToast('Pengaturan jam kerja dan sistem berhasil disimpan.');
    } catch (err) {
      if (err instanceof TypeError) {
        saveCachedSettings(payload);
        notifyToast('Pengaturan jam kerja disimpan di perangkat (mode offline).');
      } else {
        notifyToast(err.message || 'Gagal menyimpan pengaturan.');
      }
    }
  };

  /* ================= FILTERED VIEWS ================= */
  const filteredTeam = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return scopedTeam;
    return scopedTeam.filter(m =>
      [m.name, m.email, m.divisi, m.jabatan, m.nip]
        .filter(Boolean)
        .some(val => val.toLowerCase().includes(q))
    );
  }, [scopedTeam, teamSearch]);

  const filteredPresensi = useMemo(() => {
    const q = presensiSearch.trim().toLowerCase();
    return scopedPresensi.filter(r => {
      if (presensiFilter === 'WFO' && r.tipe !== 'WFO') return false;
      if (presensiFilter === 'WFA' && r.tipe !== 'WFA') return false;
      if (presensiFilter === 'Terlambat' && r.status !== 'Terlambat') return false;
      if (q && !`${r.name} ${r.divisi} ${r.lokasi}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [presensiFilter, presensiSearch, scopedPresensi]);

  function getClockOutRequestStatus(item) {
  const status =
    item.request_status ||
    (item.request_type === 'WFO_LEBIH_AWAL'
      ? item.early_leave_status
      : item.wfa_status) ||
    'Menunggu Persetujuan';

  if (status === 'WFA Disetujui') return 'Disetujui';
  if (status === 'WFA Ditolak') return 'Ditolak';

  return status;
  }

  const filteredWfaRequests = useMemo(() => {
    if (wfaFilter === 'Semua') return scopedWfaRequests;

    return scopedWfaRequests.filter(
      item => getClockOutRequestStatus(item) === wfaFilter
    );
  }, [scopedWfaRequests, wfaFilter]);

  const filteredPergerakan = useMemo(() => {
    if (pergerakanFilter === 'Semua') return scopedPergerakan;
    return scopedPergerakan.filter(m => m.jenis === pergerakanFilter);
  }, [pergerakanFilter, scopedPergerakan]);

  const filteredPengajuan = useMemo(() => {
    if (pengajuanFilter === 'Semua') return scopedPengajuan;
    if (pengajuanFilter === 'Menunggu') {
      return scopedPengajuan.filter(p => ['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'].includes(p.status));
    }
    return scopedPengajuan.filter(p => p.status === pengajuanFilter);
  }, [pengajuanFilter, scopedPengajuan]);

  const filteredLaporan = useMemo(() => {
    return scopedLaporan.filter(l => {
      if (laporanDate && l.tanggal !== laporanDate) return false;
      if (laporanMemberFilter !== 'Semua' && String(l.user_id) !== String(laporanMemberFilter)) return false;
      return true;
    });
  }, [laporanDate, laporanMemberFilter, scopedLaporan]);

  const laporanSummary = useMemo(() => ({
    total: filteredLaporan.length,
    selesai: filteredLaporan.filter(l => l.status === 'Selesai').length,
    proses: filteredLaporan.filter(l => l.status === 'Dalam Proses').length,
    belum: filteredLaporan.filter(l => l.status === 'Belum Selesai').length,
  }), [filteredLaporan]);

  
  const evalDivisionOptions = useMemo(
    () => [...new Set(scopedTeam.map(m => m.divisi).filter(Boolean))].sort(),
    [scopedTeam]
  );

  // Jangan pilih divisi otomatis; pengguna memilih divisi terlebih dahulu.
  const activeEvalDivision = evalDivisionOptions.includes(evalDivision)
    ? evalDivision
    : '';

  const evalDivisionMembers = useMemo(
    () => scopedTeam.filter(
      m => String(m.divisi || '') === String(activeEvalDivision)
    ),
    [scopedTeam, activeEvalDivision]
  );

  const activeEvalMemberId = useMemo(() => {
    if (evalDivisionMembers.some(m => String(m.id) === String(evalForm.user_id))) {
      return String(evalForm.user_id);
    }
    return '';
  }, [evalForm.user_id, evalDivisionMembers]);


  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR PIMPINAN / DIREKTUR */}
      <aside className={`sidebar pim-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-topbar">
          <div className="sidebar-logo-wrap" title="PT Init Solusi Digital">
            <img src={logoInit} alt="Inovasi Nasional" className="sidebar-logo-img" />
          </div>
          <span className="pim-role-chip">{roleLabelShort}</span>
        </div>

        <div
          className="sidebar-profile"
          onClick={() => selectMenu('Profil')}
          role="button"
          tabIndex={0}
          title="Profil Pimpinan"
          onKeyDown={e => {
            if (e.key === 'Enter') selectMenu('Profil');
          }}
        >
          <div className="sidebar-avatar">
            {profile.photo ? <img src={profile.photo} alt={profile.name} /> : initials}
          </div>
          <div className="sidebar-name-row">
            <span className="name">{profile.name.toUpperCase()}</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
          <div className="sidebar-email">{profile.email}</div>
        </div>

        <nav className="sidebar-nav">
          {PIMPINAN_MENU.map(item => (
            <button
              key={item.id}
              type="button"
              className={`sidebar-item ${activeMenu === item.id ? 'active' : ''}`}
              onClick={() => selectMenu(item.id)}
            >
              <span className="icon">{PIMPINAN_ICONS[item.id]}</span>
              <span className="label">{item.label}</span>
              {item.id === 'Pengajuan' && derivedStats.pengajuan_menunggu > 0 && (
                <span className="pim-menu-badge">{derivedStats.pengajuan_menunggu}</span>
              )}
              {item.id === 'Persetujuan Absen Pulang' && derivedStats.wfa_menunggu > 0 && (
              <span className="pim-menu-badge">{derivedStats.wfa_menunggu}</span>
            )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-line" />
          <button
            type="button"
            className="sidebar-logout"
            onClick={() => setConfirmLogout(true)}
          >
            <span className="icon">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              onClick={() => setSidebarOpen(prev => !prev)}
              aria-label="Buka menu navigasi"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <span className="topbar-title">
              {activeMenu === 'Dashboard'
                ? (isMarketingDirector ? 'Dashboard Direktur Pemasaran' : 'Dashboard Direktur Utama')
                : (PIMPINAN_TITLES[activeMenu] || activeMenu)}
            </span>
          </div>

          <TopbarUserControls
            profile={profile}
            subtitle={profile.jabatan || 'Pimpinan'}
            unreadCount={unreadCount}
            notifOpen={notifOpen}
            onToggleNotif={() => setNotifOpen(prev => !prev)}
            onOpenProfile={() => selectMenu('Profil')}
            onLogout={() => setConfirmLogout(true)}
            notifPopover={(
              <div className="pim-notif-popover">
                <div className="pim-notif-head">
                  <strong>Notifikasi {profile.jabatan}</strong>
                  <button type="button" className="pim-link-btn" onClick={handleMarkAllRead}>
                    Tandai dibaca
                  </button>
                </div>
                <div className="pim-notif-list">
                  {notifications.length === 0 ? (
                    <div className="pim-empty-sm">Belum ada notifikasi.</div>
                  ) : (
                    notifications.map(item => (
                      <div key={item.id} className={`pim-notif-item ${item.is_read ? '' : 'unread'}`}>
                        <div className="pim-notif-title">{item.judul}</div>
                        <div className="pim-notif-msg">{item.pesan}</div>
                        {item.detail && <div className="pim-notif-msg" style={{ opacity: 0.85 }}>{item.detail}</div>}
                        <div className="pim-notif-time">{item.created_at || 'Baru saja'}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          />
        </header>

        {toast && <div className="pim-toast">{toast}</div>}

        <div className="page-body">
          {/* ================= 1. DASHBOARD PIMPINAN / DIREKTUR ================= */}
          {activeMenu === 'Dashboard' && (
            <div className="pim-stack">
              <div className="dash-welcome">
                <div>
                  <span className="badge" style={{ marginBottom: 10 }}>
                    {isMarketingDirector ? 'Portal Direktur Pemasaran · Divisi Marketing' : 'Portal Direktur Utama · Divisi Pimpinan'}
                  </span>
                  <h2>Selamat datang, {profile.name}</h2>
                  <p>
                    {isMarketingDirector
                      ? 'Pantau kehadiran tim Marketing, persetujuan pulang WFA, pengajuan, laporan harian, dan evaluasi kinerja divisi Marketing.'
                      : 'Pantau kehadiran tim, persetujuan pulang WFA, pergerakan lapangan, pengajuan, laporan harian, hingga evaluasi kinerja secara terpusat.'}
                  </p>
                </div>
                <div className="pim-hero-actions">
                  <button type="button" className="btn btn-primary" onClick={() => selectMenu('Persetujuan WFA')}>
                    Persetujuan WFA ({derivedStats.wfa_menunggu})
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => selectMenu('Pengajuan')}>
                    Pengajuan ({derivedStats.pengajuan_menunggu})
                  </button>
                </div>
              </div>

              <div className="stat-cards">
                <div className="stat-card pastel-sky">
                  <div className="stat-label">{isMarketingDirector ? 'Anggota Tim Marketing' : 'Total Anggota Tim'}</div>
                  <div className="stat-val">{derivedStats.total_tim}</div>
                  <div className="stat-sub">Jadwal {settings.tim_weekday_masuk} – {settings.tim_weekday_pulang} WIB</div>
                </div>
                <div className="stat-card pastel-mint">
                  <div className="stat-label">Hadir Hari Ini</div>
                  <div className="stat-val">{derivedStats.hadir_hari_ini}</div>
                  <div className="stat-sub">{derivedStats.terlambat_hari_ini} terlambat tercatat</div>
                </div>
                <div className="stat-card pastel-peach">
                  <div className="stat-label">Pulang WFA Menunggu</div>
                  <div className="stat-val">{derivedStats.wfa_menunggu}</div>
                  <div className="stat-sub">Perlu persetujuan pimpinan</div>
                </div>
                <div className="stat-card pastel-lavender">
                  <div className="stat-label">Pengajuan Cuti/Izin</div>
                  <div className="stat-val">{derivedStats.pengajuan_menunggu}</div>
                  <div className="stat-sub">{derivedStats.pergerakan_aktif} aktivitas luar kantor</div>
                </div>
              </div>

              <div className="dash-row">
                <div className="card">
                  <div className="card-head">
                    <h3>Keterlambatan Terbaru</h3>
                    <button type="button" className="pim-link-btn" onClick={() => selectMenu('Presensi Tim')}>
                      Lihat Presensi
                    </button>
                  </div>
                  {displayedLate.length === 0 ? (
                    <div className="pim-empty-sm">Tidak ada keterlambatan tercatat.</div>
                  ) : (
                    <div className="pim-list-col">
                      {displayedLate.map(item => (
                        <div key={item.id} className="pim-row-card">
                          <div>
                            <strong>{item.name}</strong> · <span className="pim-muted">{item.divisi}</span>
                            <div className="pim-subline">
                              {item.tanggal} · Masuk {item.masuk} WIB ({item.tipe})
                            </div>
                            <div className="pim-reason-box">Alasan: {item.alasan}</div>
                          </div>
                          <span className="pim-pill pim-pill-pink">Terlambat</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <div className="card-head">
                    <h3>Aktivitas &amp; WFA Terbaru</h3>
                    <button type="button" className="pim-link-btn" onClick={() => selectMenu('Persetujuan WFA')}>
                      Cek WFA ({derivedStats.wfa_menunggu})
                    </button>
                  </div>
                  <div className="pim-list-col">
                    {displayedActivities.map((act, idx) => (
                      <div key={idx} className="pim-activity-item">
                        <span className={`pim-dot tone-${act.tone || 'mint'}`} />
                        <div>
                          <div className="pim-act-text">{act.text}</div>
                          <div className="pim-muted" style={{ fontSize: '0.75rem' }}>{act.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. DATA TIM ================= */}
          {activeMenu === 'Data Tim' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>{isMarketingDirector ? 'Daftar Anggota Tim Marketing' : 'Daftar Anggota Tim'}</h3>
                    <div className="card-subtitle">Kelola profil karyawan dengan pilihan Divisi &amp; Jabatan dinamis</div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={openAddMember}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    <span>Tambah Anggota Tim</span>
                  </button>
                </div>

                <div className="pim-toolbar">
                  <input
                    type="text"
                    className="profile-input pim-search"
                    placeholder="Cari nama, email, divisi, jabatan, atau ID / Kode Tim..."
                    value={teamSearch}
                    onChange={e => setTeamSearch(e.target.value)}
                  />
                  <span className="pim-pill pim-pill-sky">
                    Menampilkan {filteredTeam.length} dari {scopedTeam.length} anggota
                  </span>
                </div>

                <div className="pim-table-wrap">
                  <table className="pim-table">
                    <thead>
                      <tr>
                        <th>Anggota Tim</th>
                        <th>Divisi &amp; Jabatan</th>
                        <th>ID / Kode Tim</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Kontak</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTeam.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="pim-empty-cell">Data anggota tim tidak ditemukan.</td>
                        </tr>
                      ) : (
                        filteredTeam.map(m => (
                          <tr key={m.id}>
                            <td>
                              <div className="pim-table-user">
                                <span className="pim-table-avatar">
                                  {m.photo ? <img src={m.photo} alt={m.name} /> : getInitials(m.name)}
                                </span>
                                <div>
                                  <strong>{m.name}</strong>
                                  <div className="pim-muted" style={{ fontSize: '0.78rem' }}>
                                    @{m.username} · {m.email}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="pim-pill pim-pill-lavender">{m.divisi || '—'}</span>
                              <div className="pim-muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>{m.jabatan || '—'}</div>
                              {m.pic_name && (
                                <div className="pim-muted" style={{ fontSize: '0.74rem', marginTop: 2, color: 'var(--primary)' }}>
                                  PIC: {m.pic_name}
                                </div>
                              )}
                              {m.asal_instansi && (
                                <div className="pim-muted" style={{ fontSize: '0.74rem', marginTop: 2 }}>
                                  Instansi: {m.asal_instansi}
                                </div>
                              )}
                              {m.bergabung_sejak && (
                                <div className="pim-muted" style={{ fontSize: '0.72rem', marginTop: 2 }}>
                                  Bergabung: {m.bergabung_sejak}
                                </div>
                              )}
                            </td>
                            <td>{m.nip || '—'}</td>
                            <td><span className="pim-pill pim-pill-sky">{m.role || 'Tim'}</span></td>
                            <td>
                              <span className={`pim-pill ${m.is_active === false ? 'pim-pill-danger' : 'pim-pill-success'}`}>
                                {m.is_active === false ? 'Tidak Aktif' : 'Aktif'}
                              </span>
                            </td>
                            <td>{m.phone || '—'}</td>
                            <td>
                              <div className="pim-actions-row">
                                <button
                                  type="button"
                                  className="pim-btn-sm"
                                  onClick={() => setDetailModal({ type: 'member', data: m })}
                                >
                                  Detail
                                </button>
                                <button
                                  type="button"
                                  className="pim-btn-sm sky"
                                  onClick={() => openEditMember(m)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="pim-btn-sm danger"
                                  onClick={() => setMemberToDelete(m)}
                                >
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 3. PRESENSI TIM ================= */}
          {activeMenu === 'Presensi Tim' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Riwayat Presensi Tim</h3>
                    <div className="card-subtitle">Pantau jam masuk/pulang, status keterlambatan, pulang lebih awal/lembur, dan metode WFO/WFA</div>
                  </div>
                  <span className="pim-pill pim-pill-mint">{filteredPresensi.length} catatan</span>
                </div>

                <div className="pim-toolbar">
                  <div className="pim-chips">
                    {['Semua', 'WFO', 'WFA', 'Terlambat'].map(tab => (
                      <button
                        key={tab}
                        type="button"
                        className={`pim-chip ${presensiFilter === tab ? 'active' : ''}`}
                        onClick={() => setPresensiFilter(tab)}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="profile-input pim-search"
                    placeholder="Cari nama, divisi, atau lokasi..."
                    value={presensiSearch}
                    onChange={e => setPresensiSearch(e.target.value)}
                  />
                </div>

                <div className="pim-table-wrap">
                  <table className="pim-table">
                    <thead>
                      <tr>
                        <th>Karyawan</th>
                        <th>Tanggal</th>
                        <th>Masuk / Pulang</th>
                        <th>Metode</th>
                        <th>Lokasi &amp; Keterangan</th>
                        <th>Status</th>
                        <th>Aksi &amp; Bukti</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPresensi.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="pim-empty-cell">Tidak ada data presensi sesuai filter.</td>
                        </tr>
                      ) : (
                        filteredPresensi.map(r => (
                          <tr key={r.id}>
                            <td>
                              <strong>{r.name}</strong>
                              <div className="pim-muted" style={{ fontSize: '0.78rem' }}>{r.divisi}</div>
                            </td>
                            <td>{r.tanggal}</td>
                            <td>
                              <div>Masuk: <strong>{r.masuk}</strong></div>
                              <div className="pim-muted" style={{ fontSize: '0.78rem' }}>
                                Pulang: {r.keluar !== '—' ? r.keluar : (r.wfa_jam_request ? `Req ${r.wfa_jam_request}` : '—')}
                              </div>
                              {r.status_pulang && (
                                <span className={statusPillClass(r.status_pulang)} style={{ marginTop: 4 }}>
                                  {r.status_pulang}
                                </span>
                              )}
                            </td>
                            <td>
                              <span className="pim-pill pim-pill-sky">{r.tipe}{r.pulang_tipe ? ` → ${r.pulang_tipe}` : ''}</span>
                              <div className="pim-muted" style={{ fontSize: '0.75rem', marginTop: 3 }}>{r.metode}</div>
                            </td>
                            <td>
                              <div>{r.lokasi}</div>
                              {r.keterlambatan_alasan && (
                                <div className="pim-reason-box">Alasan telat: {r.keterlambatan_alasan}</div>
                              )}
                              {r.wfa_status && (
                                <div style={{ marginTop: 5 }}>
                                  <span className={statusPillClass(r.wfa_status)}>{r.wfa_status}</span>
                                </div>
                              )}
                            </td>
                            <td>
                              <span className={statusPillClass(r.status)}>{r.status}</span>
                            </td>
                            <td>
                              <div className="pim-actions-row">
                                <button
                                  type="button"
                                  className="pim-btn-sm"
                                  onClick={() => setDetailModal({ type: 'presensi', data: r })}
                                >
                                  Detail
                                </button>
                                <button
                                  type="button"
                                  className="pim-btn-sm sky"
                                  onClick={() => setPreviewMedia({
                                    title: `Foto Presensi Masuk — ${r.name}`,
                                    subtitle: `${r.tanggal} pukul ${r.masuk} WIB (${r.tipe} · ${r.lokasi})`,
                                    imageUrl: r.foto,
                                  })}
                                >
                                  Foto Masuk
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

         
          {/* ================= 4. PERSETUJUAN ABSEN PULANG ================= */}
          {activeMenu === 'Persetujuan Absen Pulang' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Persetujuan Absen Pulang</h3>
                    <div className="card-subtitle">
                      Persetujuan pengajuan pulang WFA dan pulang WFO lebih awal.
                    </div>
                  </div>
                  <span className="pim-pill pim-pill-peach">
                    {scopedWfaRequests.filter(
                      item => getClockOutRequestStatus(item) === 'Menunggu Persetujuan'
                    ).length} menunggu persetujuan
                  </span>
                </div>

                <div className="pim-toolbar">
                  <div className="pim-chips">
                    {['Semua', 'Menunggu Persetujuan', 'Disetujui', 'Ditolak'].map(tab => {
                      const count = tab === 'Semua'
                        ? scopedWfaRequests.length
                        : scopedWfaRequests.filter(
                            item => getClockOutRequestStatus(item) === tab
                          ).length;

                      return (
                        <button
                          key={tab}
                          type="button"
                          className={`pim-chip ${wfaFilter === tab ? 'active' : ''}`}
                          onClick={() => setWfaFilter(tab)}
                        >
                          {tab} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pim-list-col">
                  {filteredWfaRequests.length === 0 ? (
                    <div className="pim-empty-sm">
                      Belum ada pengajuan absen pulang untuk filter ini.
                    </div>
                  ) : (
                    filteredWfaRequests.map(req => {
                      const isEarlyWfo = req.request_type === 'WFO_LEBIH_AWAL';
                      const status = getClockOutRequestStatus(req);
                      const jamRequest = isEarlyWfo
                        ? req.early_leave_request_time
                        : req.wfa_jam_request;
                      const alasan = isEarlyWfo
                        ? req.early_leave_reason
                        : req.wfa_alasan;
                      const catatan = isEarlyWfo
                        ? req.early_leave_rejection_note
                        : req.wfa_catatan_penolakan;

                      return (
                        <div key={req.id} className="pim-row-card">
                          <div style={{ flex: 1 }}>
                            <div className="pim-row-head">
                              <strong>{req.name}</strong>
                              <span className="pim-pill pim-pill-lavender">
                                {req.divisi}
                              </span>
                              <span className="pim-pill pim-pill-sky">
                                {isEarlyWfo ? 'WFO Lebih Awal' : 'Pulang WFA'}
                              </span>
                              <span className={statusPillClass(status)}>
                                {status}
                              </span>
                            </div>

                            <div className="pim-subline">
                              Tanggal: <strong>{req.tanggal}</strong>
                              {' · '}
                              Masuk: <strong>{req.masuk || '—'} WIB</strong>
                              {' · '}
                              Request pulang: <strong>{jamRequest || '—'} WIB</strong>
                            </div>

                            <p className="pim-desc">
                              <strong>Alasan:</strong> {alasan || '—'}
                            </p>

                            {status === 'Disetujui' && req.keluar && (
                              <div className="pim-subline" style={{ marginTop: 6 }}>
                                Jam pulang tercatat: <strong>{req.keluar} WIB</strong>
                                {req.status_pulang ? ` (${req.status_pulang})` : ''}
                              </div>
                            )}

                            {status === 'Ditolak' && catatan && (
                              <div className="pim-reason-box">
                                Catatan Penolakan: {catatan}
                              </div>
                            )}
                          </div>

                          <div className="pim-actions-row">
                            <button
                              type="button"
                              className="pim-btn-sm"
                              onClick={() => setDetailModal({ type: 'wfa', data: req })}
                            >
                              Lihat Detail
                            </button>

                            {status === 'Menunggu Persetujuan' && (
                              <>
                                <button
                                  type="button"
                                  className="pim-btn-approve"
                                  onClick={() => handleApproveWfa(req)}
                                >
                                  Setujui
                                </button>

                                <button
                                  type="button"
                                  className="pim-btn-reject"
                                  onClick={() => openRejectWfaModal(req)}
                                >
                                  Tolak
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= 5. PERGERAKAN HARIAN ================= */}
          {activeMenu === 'Pergerakan Harian' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Pergerakan Harian Tim</h3>
                    <div className="card-subtitle">Monitor izin keluar, kunjungan kerja, jam kembali ke kantor, serta foto bukti</div>
                  </div>
                  <span className="pim-pill pim-pill-lavender">{filteredPergerakan.length} aktivitas</span>
                </div>

                <div className="pim-toolbar">
                  <div className="pim-chips">
                    {[
                      { id: 'Semua', label: 'Semua Aktivitas' },
                      { id: 'izin_keluar', label: 'Izin Keluar' },
                      { id: 'kunjungan_kerja', label: 'Kunjungan Kerja' },
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        className={`pim-chip ${pergerakanFilter === tab.id ? 'active' : ''}`}
                        onClick={() => setPergerakanFilter(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pim-table-wrap">
                  <table className="pim-table">
                    <thead>
                      <tr>
                        <th>Karyawan</th>
                        <th>Jenis</th>
                        <th>Waktu &amp; Kembali ke Kantor</th>
                        <th>Keterangan Aktivitas</th>
                        <th>Status</th>
                        <th>Aksi &amp; Bukti</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPergerakan.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="pim-empty-cell">Tidak ada aktivitas pergerakan sesuai filter.</td>
                        </tr>
                      ) : (
                        filteredPergerakan.map(m => {
                          const isOvertime = Boolean(
                            m.melebihi_estimasi ||
                            (m.jam_kembali && m.jam_kembali !== '—' && m.jam_selesai && m.jam_selesai !== '—' && m.jam_kembali > m.jam_selesai)
                          );
                          const isIzinKeluar = m.jenis === 'izin_keluar';
                          const needsAccBadge = isOvertime || isIzinKeluar;
                          const appStatus = m.approval_status || (needsAccBadge ? 'Menunggu' : null);
                          return (
                          <tr key={m.id}>
                            <td>
                              <strong>{m.name}</strong>
                              <div className="pim-muted" style={{ fontSize: '0.78rem' }}>{m.divisi} · {m.tanggal}</div>
                            </td>
                            <td>
                              <span className="pim-pill pim-pill-lavender">
                                {m.jenis === 'kunjungan_kerja' ? 'Kunjungan Kerja' : 'Izin Keluar'}
                              </span>
                            </td>
                            <td>
                              <div>Keluar: {m.jam_mulai} – {m.jam_selesai}</div>
                              <div className="pim-muted" style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                                <span>Kembali: <strong>{m.jam_kembali || 'Belum kembali'}</strong></span>
                                {needsAccBadge && appStatus === 'Disetujui' && (
                                  <span className="pim-pill pim-pill-success" style={{ fontSize: '0.7rem' }}>✓ Di-ACC</span>
                                )}
                                {needsAccBadge && appStatus === 'Ditolak' && (
                                  <span className="pim-pill pim-pill-danger" style={{ fontSize: '0.7rem', fontWeight: 700 }}>⚠ Tidak Di-ACC</span>
                                )}
                                {needsAccBadge && (!appStatus || appStatus === 'Menunggu') && (
                                  <span className="pim-pill" style={{ fontSize: '0.7rem', fontWeight: 700, background: '#fef3c7', color: '#b45309', border: '1px solid #f59e0b' }}>
                                    {isOvertime ? '⚠ Butuh ACC (Telat)' : '⚠ Butuh ACC'}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <div>{m.tujuan_alasan}</div>
                              {m.alasan_terlambat && (
                                <div className="pim-muted" style={{ fontSize: '0.76rem', color: '#92400e', marginTop: 4 }}>
                                  Alasan telat: {m.alasan_terlambat}
                                </div>
                              )}
                              {appStatus === 'Ditolak' && m.approval_note && (
                                <div className="pim-reason-box" style={{ marginTop: 4 }}>
                                  Catatan penolakan: {m.approval_note}
                                </div>
                              )}
                            </td>
                            <td>
                              <span className={statusPillClass(m.status)}>{m.status}</span>
                            </td>
                            <td>
                              <div className="pim-actions-row">
                                <button
                                  type="button"
                                  className="pim-btn-sm"
                                  onClick={() => setDetailModal({ type: 'pergerakan', data: m })}
                                >
                                  Detail
                                </button>
                                <button
                                  type="button"
                                  className="pim-btn-sm sky"
                                  onClick={() => setPreviewMedia({
                                    title: `Foto Bukti Aktivitas — ${m.name}`,
                                    subtitle: `${m.tujuan_alasan} (${m.tanggal} · ${m.jam_mulai})`,
                                    imageUrl: m.foto_bukti,
                                  })}
                                >
                                  Aktivitas
                                </button>
                                {needsAccBadge && (!appStatus || appStatus === 'Menunggu') && (
                                  <>
                                    <button
                                      type="button"
                                      className="pim-btn-approve"
                                      onClick={() => handleApprovePergerakan(m)}
                                    >
                                      Setujui
                                    </button>
                                    <button
                                      type="button"
                                      className="pim-btn-reject"
                                      onClick={() => {
                                        setRejectPergerakanTarget(m);
                                        setRejectPergerakanReason('');
                                        setRejectPergerakanError('');
                                      }}
                                    >
                                      Tolak
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 6. PENGAJUAN ================= */}
          {activeMenu === 'Pengajuan' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Persetujuan Pengajuan Cuti, Izin &amp; Sakit</h3>
                    <div className="card-subtitle">Tinjau rincian dan lampiran sebelum menyetujui atau menolak dengan alasan</div>
                  </div>
                  <span className="pim-pill pim-pill-peach">
                    {derivedStats.pengajuan_menunggu} menunggu keputusan
                  </span>
                </div>

                <div className="pim-toolbar">
                  <div className="pim-chips">
                    {['Semua', 'Menunggu', 'Disetujui', 'Ditolak'].map(tab => {
                      const count = tab === 'Semua'
                        ? scopedPengajuan.length
                        : tab === 'Menunggu'
                          ? scopedPengajuan.filter(p => ['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'].includes(p.status)).length
                          : scopedPengajuan.filter(p => p.status === tab).length;
                      return (
                        <button
                          key={tab}
                          type="button"
                          className={`pim-chip ${pengajuanFilter === tab ? 'active' : ''}`}
                          onClick={() => setPengajuanFilter(tab)}
                        >
                          {tab} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pim-list-col">
                  {filteredPengajuan.length === 0 ? (
                    <div className="pim-empty-sm">Tidak ada pengajuan untuk filter ini.</div>
                  ) : (
                    filteredPengajuan.map(item => (
                      <div key={item.id} className="pim-row-card">
                        <div style={{ flex: 1 }}>
                          <div className="pim-row-head">
                            <strong>{item.name}</strong>
                            <span className="pim-pill pim-pill-sky">{item.jenis}</span>
                            {item.pic_name && (
                              <span className="pim-pill pim-pill-lavender">PIC: {item.pic_name}</span>
                            )}
                            <span className={statusPillClass(item.status)}>{item.status}</span>
                          </div>
                          <div className="pim-subline">
                            {item.divisi} · {item.tanggal_mulai} s.d. {item.tanggal_selesai}
                          </div>
                          <p className="pim-desc">{item.alasan}</p>
                          {item.dokumen && (
                            <div style={{ marginTop: 6 }}>
                              <button
                                type="button"
                                className="pim-btn-sm"
                                onClick={() => setPreviewDoc(item.dokumen)}
                              >
                                Lihat Dokumen: {item.dokumen.name}
                              </button>
                            </div>
                          )}
                          {item.status === 'Ditolak' && item.alasan_penolakan && (
                            <div className="pim-reason-box">
                              Alasan penolakan: {item.alasan_penolakan}
                            </div>
                          )}
                        </div>

                        <div className="pim-actions-row">
                          <button
                            type="button"
                            className="pim-btn-sm"
                            onClick={() => setDetailModal({ type: 'pengajuan', data: item })}
                          >
                            Lihat Detail
                          </button>
                          {item.dokumen && (
                            <button
                              type="button"
                              className="pim-btn-sm sky"
                              onClick={() => setPreviewDoc(item.dokumen)}
                            >
                              Lampiran
                            </button>
                          )}
                          {['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'].includes(item.status) && (
                            <>
                              <button
                                type="button"
                                className="pim-btn-approve"
                                onClick={() => handleApprovePengajuan(item)}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                <span>Setujui</span>
                              </button>
                              <button
                                type="button"
                                className="pim-btn-reject"
                                onClick={() => openRejectModal(item)}
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                  <line x1="18" y1="6" x2="6" y2="18" />
                                  <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                                <span>Tolak</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= 7. MONITORING LAPORAN HARIAN ================= */}
          {activeMenu === 'Monitoring Laporan' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Monitoring Laporan Harian Tim</h3>
                    <div className="card-subtitle">Pantau rencana kegiatan, realisasi, serta progres penyelesaian tugas</div>
                  </div>
                </div>

                <div className="pim-summary-strip">
                  <div className="pim-summary-chip">
                    <span>Total Kegiatan</span>
                    <strong>{laporanSummary.total}</strong>
                  </div>
                  <div className="pim-summary-chip">
                    <span>Selesai</span>
                    <strong style={{ color: '#059669' }}>{laporanSummary.selesai}</strong>
                  </div>
                  <div className="pim-summary-chip">
                    <span>Dalam Proses</span>
                    <strong style={{ color: '#d97706' }}>{laporanSummary.proses}</strong>
                  </div>
                  <div className="pim-summary-chip">
                    <span>Belum Selesai</span>
                    <strong style={{ color: '#be123c' }}>{laporanSummary.belum}</strong>
                  </div>
                </div>

                <div className="pim-toolbar">
                  <div className="pim-filter-inline">
                    <label className="pim-inline-label">
                      Tanggal:
                      <input
                        type="date"
                        className="profile-input"
                        value={laporanDate}
                        onChange={e => setLaporanDate(e.target.value)}
                      />
                    </label>
                    <label className="pim-inline-label">
                      Anggota Tim:
                      <select
                        className="profile-input"
                        value={laporanMemberFilter}
                        onChange={e => setLaporanMemberFilter(e.target.value)}
                      >
                        <option value="Semua">Semua Anggota</option>
                        {scopedTeam.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {(laporanDate || laporanMemberFilter !== 'Semua') && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setLaporanDate('');
                        setLaporanMemberFilter('Semua');
                      }}
                    >
                      Reset Filter
                    </button>
                  )}
                </div>

                <div className="pim-list-col">
                  {filteredLaporan.length === 0 ? (
                    <div className="pim-empty-sm">Belum ada laporan harian yang sesuai filter.</div>
                  ) : (
                    filteredLaporan.map(rep => (
                      <div key={rep.id} className="pim-row-card">
                        <div style={{ flex: 1 }}>
                          <div className="pim-row-head">
                            <strong>{rep.name}</strong>
                            <span className="pim-muted" style={{ fontSize: '0.8rem' }}>{rep.divisi} · {rep.tanggal}</span>
                            <span className="pim-pill pim-pill-lavender">{rep.source || 'Rencana'}</span>
                            <span className={statusPillClass(rep.status)}>{rep.status}</span>
                          </div>
                          <div className="pim-rep-title">{rep.title}</div>
                          <p className="pim-desc">Realisasi: {rep.description || '—'}</p>
                          {rep.progress_note && (
                            <div className="pim-subline">Catatan progres: {rep.progress_note}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="pim-btn-sm"
                          onClick={() => setDetailModal({ type: 'laporan', data: rep })}
                        >
                          Lihat Detail
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= 8. EVALUASI TIM ================= */}
          {activeMenu === 'Evaluasi Tim' && (
            <div className="pim-stack">
              <div className="pim-eval-layout">
                <div className="card">
                  <div className="card-head">
                    <div>
                      <h3>Form Catatan Evaluasi Tim</h3>
                      <div className="card-subtitle">Catatan evaluasi &amp; umpan balik otomatis dikirim langsung ke akun anggota tim</div>
                    </div>
                    <span className="pim-pill pim-pill-mint">Catatan Teks</span>
                  </div>

                  <form onSubmit={handleSubmitEvaluation} className="pim-form">
                    <div className="pim-form-grid">
                      <div className="profile-form-group">
                        <label>Divisi</label>
                        <select
                          className="profile-input"
                          value={activeEvalDivision}
                          onChange={e => {
                            setEvalDivision(e.target.value);
                            // Setelah divisi dipilih, nama anggota tetap harus dipilih manual.
                            setEvalForm(prev => ({ ...prev, user_id: '' }));
                          }}
                        >
                          <option value="">{evalDivisionOptions.length ? 'Pilih divisi terlebih dahulu' : 'Belum ada divisi'}</option>
                          {evalDivisionOptions.map(division => (
                            <option key={division} value={division}>{division}</option>
                          ))}
                        </select>
                      </div>

                      <div className="profile-form-group">
                        <label>Anggota Tim</label>
                        <select
                          className="profile-input"
                          value={activeEvalMemberId}
                          disabled={!activeEvalDivision || evalDivisionMembers.length === 0}
                          onChange={e => setEvalForm(prev => ({ ...prev, user_id: e.target.value }))}
                        >
                          <option value="">
                            {!activeEvalDivision
                              ? 'Pilih divisi terlebih dahulu'
                              : evalDivisionMembers.length === 0
                                ? 'Belum ada anggota di divisi ini'
                                : 'Pilih nama anggota'}
                          </option>
                          {evalDivisionMembers.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="profile-form-group">
                        <label>Periode Evaluasi</label>
                        <input
                          type="text"
                          className="profile-input"
                          value={evalForm.periode}
                          onChange={e => setEvalForm(prev => ({ ...prev, periode: e.target.value }))}
                          placeholder="Contoh: Desember 2026"
                        />
                      </div>
                    </div>

                    <div className="profile-form-group" style={{ marginTop: 14 }}>
                      <label>Catatan Evaluasi *</label>
                      <textarea
                        rows={3}
                        className="profile-input"
                        placeholder="Tuliskan apresiasi dan umpan balik kinerja anggota tim..."
                        value={evalForm.catatan}
                        onChange={e => setEvalForm(prev => ({ ...prev, catatan: e.target.value }))}
                      />
                    </div>

                    <div className="profile-form-group">
                      <label>Fokus Peningkatan (Opsional)</label>
                      <textarea
                        rows={2}
                        className="profile-input"
                        placeholder="Saran pengembangan untuk periode berikutnya..."
                        value={evalForm.peningkatan}
                        onChange={e => setEvalForm(prev => ({ ...prev, peningkatan: e.target.value }))}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: 10 }}>
                      <button type="submit" className="btn btn-primary">
                        {editingEvalId ? 'Simpan Perubahan Evaluasi' : 'Simpan & Kirim ke Akun Tim'}
                      </button>
                      {editingEvalId && (
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => {
                            setEditingEvalId(null);
                            setEvalForm(prev => ({ ...prev, catatan: '', peningkatan: '' }));
                          }}
                        >
                          Batal Edit
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="card">
                  <div className="card-head">
                    <h3>Riwayat Evaluasi Terkirim</h3>
                    <span className="pim-pill pim-pill-lavender">{scopedEvaluations.length} catatan</span>
                  </div>

                  <div className="pim-list-col">
                    {scopedEvaluations.map(ev => (
                        <div key={ev.id} className="pim-row-card">
                          <div style={{ flex: 1 }}>
                            <div className="pim-row-head">
                              <strong>{ev.name}</strong>
                              <span className="pim-pill pim-pill-lavender">{ev.periode}</span>
                            </div>
                            <div className="pim-subline">{ev.divisi} · {ev.tanggal}</div>
                            <p className="pim-desc">{ev.catatan}</p>
                          </div>
                          <div className="pim-actions-row">
                            <button
                              type="button"
                              className="pim-btn-sm"
                              onClick={() => setDetailModal({ type: 'evaluasi', data: ev })}
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              className="pim-btn-sm sky"
                              onClick={() => handleEditEvaluation(ev)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="pim-btn-sm danger"
                              onClick={() => setEvalToDelete(ev)}
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 9. PENGATURAN (JAM KERJA & DIVISI DINAMIS) ================= */}
          {activeMenu === 'Pengaturan' && (
            <div className="pim-stack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Pengaturan Jam Kerja &amp; Validasi WFO</h3>
                    <div className="card-subtitle">Jam kerja otomatis menentukan status Terlambat, Pulang Lebih Awal, dan Lembur</div>
                  </div>
                </div>

                <form onSubmit={handleSaveSettings} className="pim-form">
                  <div className="pim-form-section-title">Jadwal Senin – Jumat (Tim &amp; PKL/Magang)</div>
                  <div className="pim-form-grid">
                    <div className="profile-form-group">
                      <label>Tim · Jam Masuk (Senin–Jumat)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.tim_weekday_masuk}
                        onChange={e => setSettings(prev => ({ ...prev, tim_weekday_masuk: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Tim · Jam Pulang (Senin–Jumat)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.tim_weekday_pulang}
                        onChange={e => setSettings(prev => ({ ...prev, tim_weekday_pulang: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>PKL/Magang · Jam Masuk (Senin–Jumat)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.pkl_weekday_masuk}
                        onChange={e => setSettings(prev => ({ ...prev, pkl_weekday_masuk: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>PKL/Magang · Jam Pulang (Senin–Jumat)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.pkl_weekday_pulang}
                        onChange={e => setSettings(prev => ({ ...prev, pkl_weekday_pulang: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="pim-form-section-title">Jadwal Hari Sabtu (Tim &amp; PKL/Magang)</div>
                  <div className="pim-form-grid">
                    <div className="profile-form-group">
                      <label>Tim · Jam Masuk (Sabtu)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.tim_saturday_masuk}
                        onChange={e => setSettings(prev => ({ ...prev, tim_saturday_masuk: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Tim · Jam Pulang (Sabtu)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.tim_saturday_pulang}
                        onChange={e => setSettings(prev => ({ ...prev, tim_saturday_pulang: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>PKL/Magang · Jam Masuk (Sabtu)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.pkl_saturday_masuk}
                        onChange={e => setSettings(prev => ({ ...prev, pkl_saturday_masuk: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>PKL/Magang · Jam Pulang (Sabtu)</label>
                      <input
                        type="time"
                        className="profile-input"
                        value={settings.pkl_saturday_pulang}
                        onChange={e => setSettings(prev => ({ ...prev, pkl_saturday_pulang: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="pim-form-section-title">Toleransi Absensi, Kuota Cuti &amp; Lokasi Kantor</div>
                  <div className="pim-form-grid">
                    <div className="profile-form-group">
                      <label>Toleransi Terlambat (Menit)</label>
                      <input
                        type="number"
                        min="0"
                        max="120"
                        className="profile-input"
                        value={settings.batas_telat_menit}
                        onChange={e => setSettings(prev => ({ ...prev, batas_telat_menit: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Ambang Hitung Lembur Setelah Jam Pulang (Menit)</label>
                      <input
                        type="number"
                        min="0"
                        max="180"
                        className="profile-input"
                        value={settings.batas_lembur_menit}
                        onChange={e => setSettings(prev => ({ ...prev, batas_lembur_menit: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Kuota Cuti Tahunan (Hari)</label>
                      <input
                        type="number"
                        min="1"
                        max="60"
                        className="profile-input"
                        value={settings.kuota_cuti_tahunan}
                        onChange={e => setSettings(prev => ({ ...prev, kuota_cuti_tahunan: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Periode Evaluasi Aktif</label>
                      <input
                        type="text"
                        className="profile-input"
                        value={settings.periode_evaluasi}
                        onChange={e => setSettings(prev => ({ ...prev, periode_evaluasi: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Nama Kantor</label>
                      <input
                        type="text"
                        className="profile-input"
                        value={settings.nama_kantor}
                        onChange={e => setSettings(prev => ({ ...prev, nama_kantor: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Radius Maksimal WFO (Meter)</label>
                      <input
                        type="number"
                        min="10"
                        max="2000"
                        className="profile-input"
                        value={settings.radius_meter}
                        onChange={e => setSettings(prev => ({ ...prev, radius_meter: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Latitude</label>
                      <input
                        type="text"
                        className="profile-input"
                        value={settings.latitude}
                        onChange={e => setSettings(prev => ({ ...prev, latitude: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Longitude</label>
                      <input
                        type="text"
                        className="profile-input"
                        value={settings.longitude}
                        onChange={e => setSettings(prev => ({ ...prev, longitude: e.target.value }))}
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ marginTop: 8 }}>
                    Simpan Pengaturan Jam Kerja
                  </button>
                </form>
              </div>

              {/* KELOLA DIVISI & JABATAN DINAMIS */}
              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Kelola Divisi &amp; Jabatan</h3>
                    <div className="card-subtitle">Tambah, ubah, atau hapus divisi dan daftar jabatan agar form karyawan selalu dinamis</div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={openAddDivision}>
                    + Tambah Divisi
                  </button>
                </div>

                <div className="pim-table-wrap">
                  <table className="pim-table">
                    <thead>
                      <tr>
                        <th>Nama Divisi</th>
                        <th>Daftar Jabatan</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectableDivisions.map(div => (
                        <tr key={div.id || div.name}>
                          <td>
                            <strong>{div.name}</strong>
                            {div.is_leadership && (
                              <span className="pim-pill pim-pill-mint" style={{ marginLeft: 8 }}>Pimpinan</span>
                            )}
                          </td>
                          <td>
                            <div className="pim-actions-row">
                              {(div.positions || []).map(pos => (
                                <span key={pos} className="pim-pill pim-pill-lavender">{pos}</span>
                              ))}
                            </div>
                          </td>
                          <td>
                            <div className="pim-actions-row">
                              <button
                                type="button"
                                className="pim-btn-sm sky"
                                onClick={() => openEditDivision(div)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="pim-btn-sm danger"
                                onClick={() => setDivisionToDelete(div)}
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 10. PROFIL PIMPINAN ================= */}
          {activeMenu === 'Profil' && (
            <ProfilPage
              profile={profile}
              onSaveProfile={updated => {
                setProfile(updated);
                localStorage.setItem('user', JSON.stringify(updated));
                notifyToast('Profil pimpinan berhasil diperbarui.');
              }}
              onBackHome={() => selectMenu('Dashboard')}
            />
          )}
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT ANGGOTA TIM (DROPDOWN DIVISI & JABATAN DINAMIS) */}
      {memberModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={e => e.target === e.currentTarget && setMemberModalOpen(false)}
        >
          <div className="modal-box" style={{ maxWidth: 640 }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setMemberModalOpen(false)}
              aria-label="Tutup modal"
            >
              ✕
            </button>

            <h3 className="modal-title">{editingMember ? 'Edit Anggota Tim' : 'Tambah Anggota Tim Baru'}</h3>
            <p className="modal-subtitle">
              {editingMember
                ? 'Perbarui data profil anggota tim. Perubahan password dilakukan langsung oleh anggota tim melalui menu Profil.'
                : 'Pilih Divisi dan Jabatan dari daftar dinamis, lalu tentukan password awal akun tim.'}
            </p>

            <form onSubmit={handleSaveMember}>
              <div className="pim-form-section-title">Informasi Akun</div>
              <div className="pim-form-grid">
                <div className="profile-form-group">
                  <label>Nama Lengkap *</label>
                  <input
                    type="text"
                    className="profile-input"
                    required
                    placeholder="Masukkan Nama Lengkap"
                    value={memberForm.name}
                    onChange={e => setMemberForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="profile-form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    className="profile-input"
                    required
                    placeholder="Masukkan Username"
                    value={memberForm.username}
                    onChange={e => setMemberForm(prev => ({ ...prev, username: e.target.value }))}
                  />
                </div>
                <div className="profile-form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    className="profile-input"
                    required
                    placeholder="Masukkan Email"
                    value={memberForm.email}
                    onChange={e => setMemberForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="profile-form-group">
                  <label>ID Tim {editingMember ? '' : ''}</label>
                  <input
                    type="text"
                    className="profile-input"
                    placeholder="Terisi otomatis (mis. DEV-2026-006)"
                    value={memberForm.nip}
                    onChange={e => {
                      setNipManuallyEdited(true);
                      setMemberForm(prev => ({ ...prev, nip: e.target.value }));
                    }}
                  />
                </div>
              </div>

              <div className="pim-form-section-title">Jabatan &amp; Kontak</div>
              <div className="pim-form-grid">
                <div className="profile-form-group">
                  <label>Divisi *</label>
                  <select
                    className="profile-input"
                    required
                    value={memberForm.divisi}
                    onChange={e => {
                      const nextDiv = e.target.value;
                      const validPositions = getPositionsForDivision(nextDiv);
                      setMemberForm(prev => ({
                        ...prev,
                        divisi: nextDiv,
                        jabatan: validPositions.includes(prev.jabatan) ? prev.jabatan : (validPositions[0] || ''),
                        ...(!editingMember && !nipManuallyEdited
                          ? { nip: generateNextNip(teamList, nextDiv) }
                          : {}),
                      }));
                    }}
                  >
                    {selectableDivisions.map(div => (
                      <option key={div.id || div.name} value={div.name}>
                        {div.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="profile-form-group">
                  <label>Jabatan *</label>
                  <select
                    className="profile-input"
                    required
                    value={memberForm.jabatan}
                    onChange={e => setMemberForm(prev => ({
                      ...prev,
                      jabatan: e.target.value
                    }))}
                  >
                    {memberForm.divisi.toLowerCase() === 'lainnya' ? (
                      <>
                        <option value="PKL">PKL</option>
                        <option value="Magang">Magang</option>
                      </>
                    ) : (
                      <>
                        <option value="">Pilih Jabatan</option>
                        {getPositionsForDivision(memberForm.divisi).map(pos => (
                          <option key={pos} value={pos}>
                            {pos}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
                <div className="profile-form-group">
                  <label>No. Telepon</label>
                  <input
                    type="text"
                    className="profile-input"
                    placeholder="Masukkan Nomor Telepon"
                    value={memberForm.phone}
                    onChange={e => setMemberForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="profile-form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label>Role *</label>
                    <button
                      type="button"
                      className="pim-link-btn"
                      style={{ fontSize: 12 }}
                      onClick={() => setShowAddRole(prev => !prev)}
                    >
                      {showAddRole ? 'Batal' : '+ Tambah Role'}
                    </button>
                  </div>
                  <select
                    className="profile-input"
                    value={memberForm.role}
                    onChange={e => setMemberForm(prev => ({ ...prev, role: e.target.value }))}
                  >
                    {rolesList.map(r => (
                      <option key={r.id || r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  {showAddRole && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <input
                        type="text"
                        className="profile-input"
                        placeholder="Nama role baru..."
                        value={newRoleName}
                        onChange={e => setNewRoleName(e.target.value)}
                      />
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleAddRole}>
                        Simpan
                      </button>
                    </div>
                  )}
                </div>
                <div className="profile-form-group">
                  <label>Status Keaktifan *</label>
                  <select
                    className="profile-input"
                    value={memberForm.is_active ? '1' : '0'}
                    onChange={e => setMemberForm(prev => ({ ...prev, is_active: e.target.value === '1' }))}
                  >
                    <option value="1">Aktif</option>
                    <option value="0">Tidak Aktif</option>
                  </select>
                </div>
                <div className="profile-form-group">
                  <label>PIC Tim</label>
                  <select
                    className="profile-input"
                    value={memberForm.pic_id}
                    onChange={e => setMemberForm(prev => ({ ...prev, pic_id: e.target.value }))}
                  >
                    <option value="">Tidak ada PIC khusus (langsung Pimpinan)</option>
                    {picOptions
                      .filter(p => !editingMember || Number(p.id) !== Number(editingMember.id))
                      .map(p => (
                        <option key={p.id} value={String(p.id)}>
                          {p.name} ({p.divisi} · {p.jabatan})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="profile-form-group">
                  <label>Bergabung Sejak</label>
                  <input
                    type="date"
                    className="profile-input"
                    value={memberForm.bergabung_sejak}
                    onChange={e => setMemberForm(prev => ({ ...prev, bergabung_sejak: e.target.value }))}
                  />
                </div>
                <div className="profile-form-group">
                  <label>
                    Asal Instansi{' '}
                    {['pkl', 'magang'].includes((memberForm.jabatan || '').toLowerCase()) ? '*' : '(Untuk PKL / Magang)'}
                  </label>
                  <input
                    type="text"
                    className="profile-input"
                    placeholder="Masukkan nama instansi"
                    value={memberForm.asal_instansi}
                    onChange={e => setMemberForm(prev => ({ ...prev, asal_instansi: e.target.value }))}
                  />
                </div>
                <div className="profile-form-group">
                  <label>Alamat</label>
                  <input
                    type="text"
                    className="profile-input"
                    placeholder="Masukkan Alamat Lengkap"
                    value={memberForm.alamat}
                    onChange={e => setMemberForm(prev => ({ ...prev, alamat: e.target.value }))}
                  />
                </div>
              </div>

              {!editingMember && (
                <>
                  <div className="pim-form-section-title">Password Akun</div>
                  <div className="pim-form-grid">
                    <div className="profile-form-group">
                      <label>Password*</label>
                      <PasswordInput
                        value={memberForm.password}
                        required
                        minLength={6}
                        placeholder="Minimal 6 karakter"
                        onChange={e => setMemberForm(prev => ({ ...prev, password: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group">
                      <label>Konfirmasi Password *</label>
                      <PasswordInput
                        value={memberForm.password_confirmation}
                        required
                        minLength={6}
                        placeholder="Ulangi password"
                        onChange={e => setMemberForm(prev => ({ ...prev, password_confirmation: e.target.value }))}
                      />
                    </div>
                  </div>
                </>
              )}

              {memberFormError && <div className="pim-error-text">{memberFormError}</div>}

              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setMemberModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingMember ? 'Simpan Perubahan' : 'Tambah Anggota Tim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT DIVISI & JABATAN */}
      {divisionModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={e => e.target === e.currentTarget && setDivisionModalOpen(false)}
        >
          <div className="modal-box" style={{ maxWidth: 480 }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setDivisionModalOpen(false)}
              aria-label="Tutup modal divisi"
            >
              ✕
            </button>
            <h3 className="modal-title">{editingDivision ? 'Edit Divisi & Jabatan' : 'Tambah Divisi Baru'}</h3>
            <p className="modal-subtitle">
              Tentukan nama divisi dan daftar jabatan yang tersedia pada dropdown tambah/edit karyawan.
            </p>
            <form onSubmit={handleSaveDivision}>
              <div className="profile-form-group">
                <label>Nama Divisi *</label>
                <input
                  type="text"
                  className="profile-input"
                  required
                  placeholder="Contoh: Finance, Operations, Lainnya"
                  value={divisionForm.name}
                  onChange={e => setDivisionForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="profile-form-group">
                <label>Daftar Jabatan (pisahkan dengan koma) *</label>
                <textarea
                  rows={3}
                  className="profile-input"
                  required
                  placeholder="Contoh: Leader, Anggota, PKL, Magang"
                  value={divisionForm.positionsText}
                  onChange={e => setDivisionForm(prev => ({ ...prev, positionsText: e.target.value }))}
                />
              </div>
              {divisionFormError && <div className="pim-error-text">{divisionFormError}</div>}
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setDivisionModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDivision ? 'Simpan Divisi' : 'Tambah Divisi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LIHAT DETAIL TERPADU */}
      {detailModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={e => e.target === e.currentTarget && setDetailModal(null)}
        >
          <div className="modal-box" style={{ maxWidth: 580 }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setDetailModal(null)}
              aria-label="Tutup detail"
            >
              ✕
            </button>

            {detailModal.type === 'member' && (
              <>
                <div className="pim-detail-hero">
                  <div className="pim-detail-avatar">
                    {detailModal.data.photo
                      ? <img src={detailModal.data.photo} alt={detailModal.data.name} />
                      : getInitials(detailModal.data.name)}
                  </div>
                  <div>
                    <h3 className="modal-title" style={{ marginBottom: 4 }}>{detailModal.data.name}</h3>
                    <div className="pim-actions-row">
                      <span className="pim-pill pim-pill-lavender">{detailModal.data.divisi || 'Tim'}</span>
                      <span className="pim-pill pim-pill-sky">{detailModal.data.jabatan || 'Anggota'}</span>
                    </div>
                  </div>
                </div>
                <div className="pim-detail-grid">
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Username</span>
                    <span className="pim-detail-value">@{detailModal.data.username}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">ID / Kode Tim</span>
                    <span className="pim-detail-value">{detailModal.data.nip || '—'}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Email</span>
                    <span className="pim-detail-value">{detailModal.data.email}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">No. Telepon</span>
                    <span className="pim-detail-value">{detailModal.data.phone || '—'}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Bergabung Sejak</span>
                    <span className="pim-detail-value">{detailModal.data.bergabung_sejak || '—'}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Asal Instansi</span>
                    <span className="pim-detail-value">{detailModal.data.asal_instansi || '—'}</span>
                  </div>
                  <div className="pim-detail-item full">
                    <span className="pim-detail-label">Alamat</span>
                    <span className="pim-detail-value">{detailModal.data.alamat || '—'}</span>
                  </div>
                </div>
                <div style={{ marginTop: 14 }}>
                  <AccountQrCard user={detailModal.data} compact />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetailModal(null)}>
                    Tutup
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const target = detailModal.data;
                      setDetailModal(null);
                      openEditMember(target);
                    }}
                  >
                    Edit Data
                  </button>
                </div>
              </>
            )}

            {detailModal.type === 'presensi' && (
              <>
                <h3 className="modal-title">Detail Presensi Tim</h3>
                <p className="modal-subtitle">{detailModal.data.name} · {detailModal.data.divisi}</p>
                <div className="pim-detail-grid">
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Tanggal</span>
                    <span className="pim-detail-value">{detailModal.data.tanggal}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Status Masuk</span>
                    <span className={statusPillClass(detailModal.data.status)}>{detailModal.data.status}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Jam Masuk</span>
                    <span className="pim-detail-value">{detailModal.data.masuk} WIB</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Jam Pulang</span>
                    <span className="pim-detail-value">
                      {detailModal.data.keluar !== '—' ? `${detailModal.data.keluar} WIB` : 'Belum pulang'}
                    </span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Metode</span>
                    <span className="pim-detail-value">{detailModal.data.tipe}{detailModal.data.pulang_tipe ? ` → ${detailModal.data.pulang_tipe}` : ''}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Status Pulang</span>
                    <span className="pim-detail-value">{detailModal.data.status_pulang || detailModal.data.wfa_status || '—'}</span>
                  </div>
                </div>
                {detailModal.data.keterlambatan_alasan && (
                  <div className="pim-reason-box">
                    Alasan Keterlambatan: {detailModal.data.keterlambatan_alasan}
                  </div>
                )}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setPreviewMedia({
                      title: `Foto Presensi Masuk — ${detailModal.data.name}`,
                      subtitle: `${detailModal.data.tanggal} · ${detailModal.data.masuk} WIB`,
                      imageUrl: detailModal.data.foto,
                    })}
                  >
                    Foto Masuk
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetailModal(null)}>
                    Tutup
                  </button>
                </div>
              </>
            )}

            
            {detailModal.type === 'wfa' && (
              <>
                {(() => {
                  const data = detailModal.data;
                  const isEarlyWfo = data.request_type === 'WFO_LEBIH_AWAL';
                  const status = getClockOutRequestStatus(data);
                  const jamRequest = isEarlyWfo
                    ? data.early_leave_request_time
                    : data.wfa_jam_request;
                  const alasan = isEarlyWfo
                    ? data.early_leave_reason
                    : data.wfa_alasan;
                  const catatan = isEarlyWfo
                    ? data.early_leave_rejection_note
                    : data.wfa_catatan_penolakan;

                  return (
                    <>
                      <h3 className="modal-title">Detail Pengajuan Absen Pulang</h3>
                      <p className="modal-subtitle">
                        {data.name} · {data.divisi}
                      </p>

                      <div className="pim-detail-grid">
                        <div className="pim-detail-item">
                          <span className="pim-detail-label">Jenis Pengajuan</span>
                          <span className="pim-detail-value">
                            {isEarlyWfo ? 'WFO Lebih Awal' : 'Pulang WFA'}
                          </span>
                        </div>

                        <div className="pim-detail-item">
                          <span className="pim-detail-label">Tanggal</span>
                          <span className="pim-detail-value">{data.tanggal}</span>
                        </div>

                        <div className="pim-detail-item">
                          <span className="pim-detail-label">Status Pengajuan</span>
                          <span className={statusPillClass(status)}>{status}</span>
                        </div>

                        <div className="pim-detail-item">
                          <span className="pim-detail-label">Jam Masuk</span>
                          <span className="pim-detail-value">
                            {data.masuk || '—'} WIB
                          </span>
                        </div>

                        <div className="pim-detail-item">
                          <span className="pim-detail-label">Jam Request Pulang</span>
                          <span className="pim-detail-value">
                            {jamRequest || '—'} WIB
                          </span>
                        </div>
                      </div>

                      <div className="pim-detail-note">
                        <strong>Alasan Pengajuan:</strong> {alasan || '—'}
                      </div>

                      {catatan && (
                        <div className="pim-reason-box">
                          Catatan Penolakan: {catatan}
                        </div>
                      )}

                      <div className="modal-actions">
                        {status === 'Menunggu Persetujuan' && (
                          <>
                            <button
                              type="button"
                              className="pim-btn-reject"
                              onClick={() => {
                                const target = data;
                                setDetailModal(null);
                                openRejectWfaModal(target);
                              }}
                            >
                              Tolak
                            </button>

                            <button
                              type="button"
                              className="pim-btn-approve"
                              onClick={() => {
                                const target = data;
                                setDetailModal(null);
                                handleApproveWfa(target);
                              }}
                            >
                              Setujui
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setDetailModal(null)}
                        >
                          Tutup
                        </button>
                      </div>
                    </>
                  );
                })()}
              </>
            )}

            {detailModal.type === 'pergerakan' && (
              <>
                <h3 className="modal-title">Detail Pergerakan Harian</h3>
                <p className="modal-subtitle">{detailModal.data.name} · {detailModal.data.divisi}</p>
                <div className="pim-detail-grid">
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Tanggal</span>
                    <span className="pim-detail-value">{detailModal.data.tanggal}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Jenis Aktivitas</span>
                    <span className="pim-detail-value">
                      {detailModal.data.jenis === 'kunjungan_kerja' ? 'Kunjungan Kerja' : 'Izin Keluar'}
                    </span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Waktu Keluar</span>
                    <span className="pim-detail-value">{detailModal.data.jam_mulai} – {detailModal.data.jam_selesai}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Kembali ke Kantor</span>
                    <span className="pim-detail-value">{detailModal.data.jam_kembali || 'Belum kembali'}</span>
                  </div>
                  <div className="pim-detail-item full">
                    <span className="pim-detail-label">Status</span>
                    <span className={statusPillClass(detailModal.data.status)}>{detailModal.data.status}</span>
                  </div>
                </div>
                <div className="pim-detail-note">
                  <strong>Keterangan Aktivitas:</strong> {detailModal.data.tujuan_alasan}
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setPreviewMedia({
                      title: `Foto Bukti Aktivitas — ${detailModal.data.name}`,
                      subtitle: detailModal.data.tujuan_alasan,
                      imageUrl: detailModal.data.foto_bukti,
                    })}
                  >
                    Lihat Foto Bukti
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetailModal(null)}>
                    Tutup
                  </button>
                </div>
              </>
            )}

            {detailModal.type === 'pengajuan' && (
              <>
                <h3 className="modal-title">Detail Pengajuan {detailModal.data.jenis}</h3>
                <p className="modal-subtitle">{detailModal.data.name} · {detailModal.data.divisi}</p>
                <div className="pim-detail-grid">
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Jenis Pengajuan</span>
                    <span className="pim-detail-value">{detailModal.data.jenis}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Status</span>
                    <span className={statusPillClass(detailModal.data.status)}>{detailModal.data.status}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Tanggal Mulai</span>
                    <span className="pim-detail-value">{detailModal.data.tanggal_mulai}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Tanggal Selesai</span>
                    <span className="pim-detail-value">{detailModal.data.tanggal_selesai}</span>
                  </div>
                </div>
                <div className="pim-detail-note">
                  <strong>Alasan Pengajuan:</strong> {detailModal.data.alasan}
                </div>
                {detailModal.data.dokumen && (
                  <div className="pim-detail-note" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <strong>Dokumen Pendukung:</strong> {detailModal.data.dokumen.name}{' '}
                      {detailModal.data.dokumen.size ? `(${detailModal.data.dokumen.size})` : ''}
                    </div>
                    <button
                      type="button"
                      className="pim-btn-sm"
                      onClick={() => setPreviewDoc(detailModal.data.dokumen)}
                    >
                      Preview Dokumen
                    </button>
                  </div>
                )}
                {detailModal.data.alasan_penolakan && (
                  <div className="pim-reason-box">
                    Alasan Penolakan: {detailModal.data.alasan_penolakan}
                  </div>
                )}
                <div className="modal-actions">
                  {['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'].includes(detailModal.data.status) && (
                    <>
                      <button
                        type="button"
                        className="pim-btn-reject"
                        onClick={() => {
                          const target = detailModal.data;
                          setDetailModal(null);
                          openRejectModal(target);
                        }}
                      >
                        Tolak
                      </button>
                      <button
                        type="button"
                        className="pim-btn-approve"
                        onClick={() => {
                          const target = detailModal.data;
                          setDetailModal(null);
                          handleApprovePengajuan(target);
                        }}
                      >
                        Setujui
                      </button>
                    </>
                  )}
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetailModal(null)}>
                    Tutup
                  </button>
                </div>
              </>
            )}

            {detailModal.type === 'laporan' && (
              <>
                <h3 className="modal-title">Detail Laporan Harian</h3>
                <p className="modal-subtitle">{detailModal.data.name} · {detailModal.data.divisi} · {detailModal.data.tanggal}</p>
                <div className="pim-detail-grid">
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Sumber Rencana</span>
                    <span className="pim-detail-value">{detailModal.data.source || 'Rencana Hari Ini'}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Status Pekerjaan</span>
                    <span className={statusPillClass(detailModal.data.status)}>{detailModal.data.status}</span>
                  </div>
                  <div className="pim-detail-item full">
                    <span className="pim-detail-label">Rencana Kegiatan</span>
                    <span className="pim-detail-value">{detailModal.data.title}</span>
                  </div>
                </div>
                <div className="pim-detail-note">
                  <strong>Realisasi:</strong> {detailModal.data.description || '—'}
                </div>
                {detailModal.data.progress_note && (
                  <div className="pim-detail-note">
                    <strong>Catatan Progres:</strong> {detailModal.data.progress_note}
                  </div>
                )}
                <div className="modal-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetailModal(null)}>
                    Tutup
                  </button>
                </div>
              </>
            )}

            {detailModal.type === 'evaluasi' && (
              <>
                <h3 className="modal-title">Detail Evaluasi Kinerja</h3>
                <p className="modal-subtitle">
                  {detailModal.data.name} · {detailModal.data.divisi} · Periode {detailModal.data.periode}
                </p>
                <div className="pim-detail-grid">
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Penilai</span>
                    <span className="pim-detail-value">{detailModal.data.evaluator || 'Pimpinan'}</span>
                  </div>
                  <div className="pim-detail-item">
                    <span className="pim-detail-label">Tanggal Catatan</span>
                    <span className="pim-detail-value">{detailModal.data.tanggal}</span>
                  </div>
                </div>
                <div className="pim-detail-note">
                  <strong>Catatan Evaluasi:</strong> {detailModal.data.catatan}
                </div>
                {detailModal.data.peningkatan && (
                  <div className="pim-detail-note">
                    <strong>Fokus Peningkatan:</strong> {detailModal.data.peningkatan}
                  </div>
                )}
                <div className="modal-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setDetailModal(null)}>
                    Tutup
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL TOLAK PENGAJUAN CUTI / IZIN */}
      {rejectModalTarget && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={e => e.target === e.currentTarget && setRejectModalTarget(null)}
        >
          <div className="modal-box" style={{ maxWidth: 480 }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setRejectModalTarget(null)}
              aria-label="Tutup modal penolakan"
            >
              ✕
            </button>
            <h3 className="modal-title">Tolak Pengajuan {rejectModalTarget.jenis}</h3>
            <p className="modal-subtitle">
              Karyawan: <strong>{rejectModalTarget.name}</strong> ({rejectModalTarget.tanggal_mulai} s.d. {rejectModalTarget.tanggal_selesai})
            </p>
            <form onSubmit={handleSubmitReject}>
              <div className="profile-form-group">
                <label>Alasan Penolakan (Wajib Diisi) *</label>
                <textarea
                  rows={3}
                  className="profile-input"
                  placeholder="Jelaskan alasan penolakan secara jelas untuk karyawan..."
                  value={rejectReason}
                  onChange={e => {
                    setRejectReason(e.target.value);
                    if (rejectError) setRejectError('');
                  }}
                />
                {rejectError && <div className="pim-error-text">{rejectError}</div>}
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setRejectModalTarget(null)}>
                  Batal
                </button>
                <button type="submit" className="pim-btn-reject">
                  Konfirmasi Penolakan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TOLAK PERGERAKAN MELEBIHI ESTIMASI */}
      {rejectPergerakanTarget && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={e => e.target === e.currentTarget && setRejectPergerakanTarget(null)}
        >
          <div className="modal-box" style={{ maxWidth: 480 }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setRejectPergerakanTarget(null)}
              aria-label="Tutup modal tolak pergerakan"
            >
              ✕
            </button>
            <h3 className="modal-title">Tolak Keterlambatan Pergerakan</h3>
            <p className="modal-subtitle">
              Karyawan: <strong>{rejectPergerakanTarget.name}</strong> (Estimasi {rejectPergerakanTarget.jam_selesai} · Kembali {rejectPergerakanTarget.jam_kembali})
            </p>
            <form onSubmit={handleSubmitRejectPergerakan}>
              <div className="profile-form-group">
                <label>Alasan Penolakan (Wajib Diisi) *</label>
                <textarea
                  rows={3}
                  className="profile-input"
                  placeholder="Jelaskan alasan penolakan..."
                  value={rejectPergerakanReason}
                  onChange={e => {
                    setRejectPergerakanReason(e.target.value);
                    if (rejectPergerakanError) setRejectPergerakanError('');
                  }}
                />
                {rejectPergerakanError && <div className="pim-error-text">{rejectPergerakanError}</div>}
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setRejectPergerakanTarget(null)}>
                  Batal
                </button>
                <button type="submit" className="pim-btn-reject">
                  Konfirmasi Penolakan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* MODAL TOLAK PENGAJUAN ABSEN PULANG */}
      {rejectWfaTarget && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={e => e.target === e.currentTarget && setRejectWfaTarget(null)}
        >
          <div className="modal-box" style={{ maxWidth: 480 }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setRejectWfaTarget(null)}
              aria-label="Tutup modal penolakan"
            >
              ✕
            </button>

            {(() => {
              const isEarlyWfo = rejectWfaTarget.request_type === 'WFO_LEBIH_AWAL';
              const jamRequest = isEarlyWfo
                ? rejectWfaTarget.early_leave_request_time
                : rejectWfaTarget.wfa_jam_request;

              return (
                <>
                  <h3 className="modal-title">Tolak Pengajuan Absen Pulang</h3>

                  <p className="modal-subtitle">
                    Karyawan: <strong>{rejectWfaTarget.name}</strong>
                    <br />
                    Jenis: <strong>{isEarlyWfo ? 'WFO Lebih Awal' : 'Pulang WFA'}</strong>
                    <br />
                    Tanggal: {rejectWfaTarget.tanggal}
                    <br />
                    Jam pengajuan: {jamRequest || '—'} WIB
                  </p>

                  <form onSubmit={handleSubmitWfaReject}>
                    <div className="profile-form-group">
                      <label>Catatan Penolakan (Wajib Diisi) *</label>
                      <textarea
                        rows={3}
                        className="profile-input"
                        placeholder="Jelaskan alasan penolakan kepada karyawan..."
                        value={rejectWfaReason}
                        onChange={e => {
                          setRejectWfaReason(e.target.value);
                          if (rejectWfaError) setRejectWfaError('');
                        }}
                      />
                      {rejectWfaError && (
                        <div className="pim-error-text">{rejectWfaError}</div>
                      )}
                    </div>

                    <div className="modal-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setRejectWfaTarget(null)}
                      >
                        Batal
                      </button>
                      <button type="submit" className="pim-btn-reject">
                        Tolak Pengajuan
                      </button>
                    </div>
                  </form>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU FOTO / LAMPIRAN */}
      {previewMedia && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setPreviewMedia(null)}>
          <div className="modal-box" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setPreviewMedia(null)}
              aria-label="Tutup pratinjau"
            >
              ✕
            </button>
            <h3 className="modal-title">{previewMedia.title}</h3>
            <p className="modal-subtitle">{previewMedia.subtitle}</p>
            {previewMedia.imageUrl ? (
              <img src={previewMedia.imageUrl} alt={previewMedia.title} className="pim-preview-img" />
            ) : (
              <div className="pim-preview-placeholder">
                <span>Bukti tercatat di sistem ({previewMedia.fileName || 'Foto/Lampiran tersimpan'}).</span>
                {previewMedia.fileDataUrl && (
                  <a
                    href={previewMedia.fileDataUrl}
                    download={previewMedia.fileName || 'lampiran'}
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 10 }}
                  >
                    Unduh Lampiran
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* KONFIRMASI HAPUS ANGGOTA TIM */}
      <ConfirmModal
        open={Boolean(memberToDelete)}
        title="Hapus Anggota Tim"
        message={`Apakah Anda yakin ingin menghapus ${memberToDelete?.name || 'anggota ini'} dari data tim?`}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        danger
        onCancel={() => setMemberToDelete(null)}
        onConfirm={handleConfirmDeleteMember}
      />

      {/* KONFIRMASI HAPUS DIVISI */}
      <ConfirmModal
        open={Boolean(divisionToDelete)}
        title="Hapus Divisi"
        message={`Apakah Anda yakin ingin menghapus divisi ${divisionToDelete?.name || ''}?`}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        danger
        onCancel={() => setDivisionToDelete(null)}
        onConfirm={handleConfirmDeleteDivision}
      />

      {/* KONFIRMASI HAPUS EVALUASI */}
      <ConfirmModal
        open={Boolean(evalToDelete)}
        title="Hapus Catatan Evaluasi"
        message={`Apakah Anda yakin ingin menghapus catatan evaluasi untuk ${evalToDelete?.name || ''}?`}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        danger
        onCancel={() => setEvalToDelete(null)}
        onConfirm={handleConfirmDeleteEvaluation}
      />

      {/* KONFIRMASI LOGOUT PIMPINAN */}
      <ConfirmModal
        open={confirmLogout}
        title="Konfirmasi Logout"
        message={`Apakah Anda yakin ingin keluar dari Portal ${profile.jabatan}?`}
        confirmLabel="Ya, Logout"
        cancelLabel="Batal"
        danger
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout?.();
        }}
      />

      {/* MODAL PREVIEW DOKUMEN PENGAJUAN */}
      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
  