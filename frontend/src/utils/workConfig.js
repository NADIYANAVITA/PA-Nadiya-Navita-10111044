export const SETTINGS_STORAGE_KEY = 'sihadir_settings_v1';
export const DIVISIONS_STORAGE_KEY = 'sihadir_divisions_v1';
export const TEAM_STORAGE_KEY = 'sihadir_team_members_v1';
export const TIM_NOTIF_STORAGE_KEY = 'sihadir_tim_notifs_v1';
export const PIMPINAN_NOTIF_STORAGE_KEY = 'sihadir_pimpinan_notifs_v1';
export const NOTIF_EVENT = 'sihadir_notifications_updated';

export const DEFAULT_SETTINGS = {
  jam_masuk: '09:00',
  jam_pulang: '17:00',
  tim_weekday_masuk: '09:00',
  tim_weekday_pulang: '17:00',
  tim_saturday_masuk: '09:00',
  tim_saturday_pulang: '14:00',
  pkl_weekday_masuk: '09:00',
  pkl_weekday_pulang: '15:00',
  pkl_saturday_masuk: '09:00',
  pkl_saturday_pulang: '12:00',
  batas_telat_menit: 0,
  batas_lembur_menit: 15,
  kuota_cuti_tahunan: 12,
  nama_kantor: 'Kantor Pusat PT Init Solusi Digital',
  latitude: '-6.743926855855042',
  longitude: '108.55097666587776',
  radius_meter: 50,
  periode_evaluasi: 'Desember 2026',
};

export const DEFAULT_DIVISIONS = [
  { id: 1, name: 'Developer', positions: ['Leader', 'Anggota'], is_leadership: false },
  { id: 2, name: 'Marketing', positions: ['Leader', 'Anggota'], is_leadership: false },
  { id: 3, name: 'Creative Design', positions: ['Leader', 'Anggota'], is_leadership: false },
  { id: 4, name: 'Lainnya', positions: ['PKL', 'Magang'], is_leadership: false },
  { id: 5, name: 'Pimpinan', positions: ['Direktur Utama', 'Direktur Pemasaran'], is_leadership: true },
];

export function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadCachedSettings() {
  return { ...DEFAULT_SETTINGS, ...readStorageJson(SETTINGS_STORAGE_KEY, {}) };
}

export function saveCachedSettings(settings) {
  writeStorageJson(SETTINGS_STORAGE_KEY, { ...DEFAULT_SETTINGS, ...settings });
}

export function loadCachedDivisions() {
  const saved = readStorageJson(DIVISIONS_STORAGE_KEY, null);
  return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_DIVISIONS;
}

export function saveCachedDivisions(list) {
  writeStorageJson(DIVISIONS_STORAGE_KEY, list);
}

export function isPklMember(user) {
  const haystack = `${user?.divisi || ''} ${user?.jabatan || ''} ${user?.role || ''}`.toLowerCase();
  return haystack.includes('pkl') || haystack.includes('magang');
}

export function toMinutes(hhmm = '09:00') {
  const [h, m] = String(hhmm).split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function getScheduleForDate(user, dateInput = new Date(), settingsInput = null) {
  const settings = { ...DEFAULT_SETTINGS, ...(settingsInput || loadCachedSettings()) };
  const dateObj = dateInput instanceof Date ? dateInput : new Date(`${dateInput}T12:00:00`);
  const isSaturday = dateObj.getDay() === 6;
  const isPkl = isPklMember(user);

  const jamMasuk = isPkl
    ? (isSaturday ? settings.pkl_saturday_masuk : settings.pkl_weekday_masuk)
    : (isSaturday ? settings.tim_saturday_masuk : settings.tim_weekday_masuk);

  const jamPulang = isPkl
    ? (isSaturday ? settings.pkl_saturday_pulang : settings.pkl_weekday_pulang)
    : (isSaturday ? settings.tim_saturday_pulang : settings.tim_weekday_pulang);

  return {
    group: isPkl ? 'PKL/Magang' : 'Tim',
    day_type: isSaturday ? 'Sabtu' : 'Senin–Jumat',
    jam_masuk: jamMasuk || '09:00',
    jam_pulang: jamPulang || (isPkl ? '15:00' : '17:00'),
    batas_telat_menit: Number(settings.batas_telat_menit ?? 0),
    batas_lembur_menit: Number(settings.batas_lembur_menit ?? 15),
  };
}

export function evaluateClockInStatus(actualHHMM, schedule) {
  const actual = toMinutes(actualHHMM);
  const limit = toMinutes(schedule.jam_masuk) + Number(schedule.batas_telat_menit || 0);
  return actual <= limit ? 'Tepat Waktu' : 'Terlambat';
}

export function evaluateClockOutStatus(actualHHMM, schedule) {
  const actual = toMinutes(actualHHMM);
  const targetEnd = toMinutes(schedule.jam_pulang);
  const overtimeLimit = targetEnd + Number(schedule.batas_lembur_menit || 15);
  if (actual < targetEnd) return 'Pulang Lebih Awal';
  if (actual > overtimeLimit) return 'Lembur';
  return 'Tepat Waktu';
}

export function isLeadershipRole(role = '') {
  const normalized = String(role).trim().toLowerCase();
  return normalized === 'pimpinan' || normalized === 'direktur utama' || normalized === 'direktur pemasaran';
}

export function isMarketingScopeMember(member) {
  const div = String(member?.divisi || '').toLowerCase();
  return div.includes('marketing') || div.includes('pemasaran');
}

export function pushLocalTimNotification(notif) {
  const list = readStorageJson(TIM_NOTIF_STORAGE_KEY, []);
  const entry = {
    id: notif.id || Date.now(),
    target_role: 'Tim',
    user_id: notif.user_id || null,
    email: notif.email || null,
    tipe: notif.tipe || 'aktivitas',
    judul: notif.judul,
    pesan: notif.pesan,
    detail: notif.detail || '',
    target_link: notif.target_link || 'Dashboard',
    is_read: false,
    created_at: new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
  writeStorageJson(TIM_NOTIF_STORAGE_KEY, [entry, ...list].slice(0, 40));
  window.dispatchEvent(new Event(NOTIF_EVENT));
}

export function getJakartaTodayISO(date = new Date()) {
  try {
    return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  } catch {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
  }
}

export function getJakartaTimeHHMM(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const h = parts.find(p => p.type === 'hour')?.value || '00';
    const m = parts.find(p => p.type === 'minute')?.value || '00';
    return `${h}:${m}`;
  } catch {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
}

export function formatJakartaTopbarClock(date = new Date()) {
  const datePart = date.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const h = parts.find(p => p.type === 'hour')?.value || '00';
  const m = parts.find(p => p.type === 'minute')?.value || '00';
  const s = parts.find(p => p.type === 'second')?.value || '00';
  return `${datePart} · ${h}:${m}:${s} WIB`;
}

export function buildUserQrPayload(user) {
  if (!user) return '';
  const id = user.id ?? '';
  const nip = user.nip || user.username || user.email || '';
  const username = user.username || user.email || '';
  return `SIHADIR-QR|${id}|${nip}|${username}|${user.name || 'User'}`;
}

export function formatJakartaClockOnly(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const h = parts.find(p => p.type === 'hour')?.value || '00';
    const m = parts.find(p => p.type === 'minute')?.value || '00';
    const s = parts.find(p => p.type === 'second')?.value || '00';
    return `${h}:${m}:${s}`;
  } catch {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
  }
}

export const THEME_STORAGE_KEY = 'sihadir_theme_mode_v1';

export function getStoredThemeMode() {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'light' || val === 'dark' || val === 'system' ? val : 'light';
  } catch {
    return 'light';
  }
}

export function resolveTheme(mode) {
  if (mode === 'dark' || mode === 'light') return mode;
  try {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyThemeMode(mode) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  const resolved = resolveTheme(mode);
  document.documentElement.setAttribute('data-theme', resolved);
  return resolved;
}
