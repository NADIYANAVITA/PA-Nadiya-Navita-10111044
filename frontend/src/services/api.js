const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const TOKEN_KEY = 'auth_token';

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function authHeaders(extra = {}) {
  const token = getToken();
  return {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

function buildUserQuery(user) {
  const params = new URLSearchParams();
  if (user?.id) params.set('user_id', String(user.id));
  if (user?.email) params.set('email', user.email);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function tesKoneksi() {
  const response = await fetch(`${API_URL}/tes-koneksi`, {
    headers: authHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Koneksi database gagal.');
  }
  return data;
}

export async function loginUser(username, password) {
  const response = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Username/email atau password salah.');
  }
  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data.user;
}

export async function logoutUser(user) {
  try {
    await fetch(`${API_URL}/logout`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        user_id: user?.id || null,
        email: user?.email || null,
      }),
    });
  } catch {
    // Tetap bersihkan sesi lokal walau server backend offline
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('user');
  }
}

export async function forgotPasswordApi(email) {
  const response = await fetch(`${API_URL}/forgot-password`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal memproses lupa password.');
  }
  return data;
}

export async function verifyOtpApi(email, otp) {
  const response = await fetch(`${API_URL}/verify-otp`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email, otp }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Kode OTP tidak valid.');
  }
  return data;
}

export async function resetPasswordApi(email, token, password, password_confirmation) {
  const response = await fetch(`${API_URL}/reset-password`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      email,
      token,
      password,
      password_confirmation,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Gagal mengubah password.');
  }

  return data;
}

export async function fetchProfileApi(user) {
  const response = await fetch(`${API_URL}/profile${buildUserQuery(user)}`, {
    headers: authHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal memuat profil.');
  }
  return data.user;
}

export async function updateProfileApi(payload) {
  const response = await fetch(`${API_URL}/profile`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal memperbarui profil.');
  }
  return data.user;
}

export async function changePasswordApi(payload) {
  const response = await fetch(`${API_URL}/profile/password`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal memperbarui password.');
  }
  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data;
}

export async function fetchDashboardApi(user) {
  const response = await fetch(`${API_URL}/dashboard${buildUserQuery(user)}`, {
    headers: authHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal memuat ringkasan dashboard.');
  }
  return data;
}

export async function fetchAbsensiApi(user) {
  const response = await fetch(`${API_URL}/absensi${buildUserQuery(user)}`, {
    headers: authHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal memuat riwayat absensi.');
  }
  return data;
}

export async function submitAbsenMasukApi(payload) {
  const response = await fetch(`${API_URL}/absensi/masuk`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal menyimpan absen masuk.');
  }
  return data;
}

export async function submitAbsenPulangApi(payload) {
  const response = await fetch(`${API_URL}/absensi/pulang`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Gagal menyimpan absen pulang.');
  }
  return data;
}

async function requestJson(path, options = {}, fallbackError = 'Terjadi kesalahan pada server.') {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: authHeaders(options.body ? { 'Content-Type': 'application/json', ...(options.headers || {}) } : (options.headers || {})),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstError = data?.errors ? Object.values(data.errors).flat()[0] : '';
    throw new Error(firstError || data.message || fallbackError);
  }
  return data;
}

export function fetchEvaluasiSayaApi(user) {
  return requestJson(`/evaluasi-saya${buildUserQuery(user)}`, {}, 'Gagal memuat evaluasi.');
}

export function fetchPublicSettingsApi() {
  return requestJson('/settings', {}, 'Gagal memuat jadwal kerja.');
}

export function fetchNotificationsApi(role = 'Pimpinan', user = null) {
  const params = new URLSearchParams({ role });
  if (user?.id) params.set('user_id', String(user.id));
  if (user?.email) params.set('email', user.email);
  return requestJson(`/notifications?${params.toString()}`, {}, 'Gagal memuat notifikasi.');
}

export function readOneNotificationApi(id) {
  return requestJson(`/notifications/${id}/read`, { method: 'PUT' }, 'Gagal menandai notifikasi.');
}

export function readAllNotificationsApi(role = 'Pimpinan', user = null) {
  return requestJson(`/notifications/read-all`, {
    method: 'PUT',
    body: JSON.stringify({ role, user_id: user?.id || null }),
  }, 'Gagal menandai notifikasi.');
}

function viewerQuery(viewerRole = '', extra = {}) {
  const params = new URLSearchParams();
  if (viewerRole) params.set('viewer_role', viewerRole);
  for (const [k, v] of Object.entries(extra)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function fetchPimpinanDashboardApi(viewerRole = '') {
  return requestJson(`/pimpinan/dashboard${viewerQuery(viewerRole)}`, {}, 'Gagal memuat dashboard pimpinan.');
}

export function fetchTeamApi(q = '', viewerRole = '') {
  return requestJson(`/pimpinan/team${viewerQuery(viewerRole, { q })}`, {}, 'Gagal memuat data tim.');
}

export function createTeamApi(payload) {
  return requestJson('/pimpinan/team', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, 'Gagal menambahkan anggota tim.');
}

export function updateTeamApi(id, payload) {
  return requestJson(`/pimpinan/team/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memperbarui anggota tim.');
}

export function deleteTeamApi(id) {
  return requestJson(`/pimpinan/team/${id}`, {
    method: 'DELETE',
  }, 'Gagal menghapus anggota tim.');
}

export function updateTeamPasswordApi(id, payload) {
  return requestJson(`/pimpinan/team/${id}/password`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memperbarui password anggota tim.');
}

export function fetchPimpinanPresensiApi(viewerRole = '') {
  return requestJson(`/pimpinan/presensi${viewerQuery(viewerRole)}`, {}, 'Gagal memuat presensi tim.');
}

export function fetchWfaRequestsApi(viewerRole = '') {
  return requestJson(`/pimpinan/wfa-requests${viewerQuery(viewerRole)}`, {}, 'Gagal memuat pengajuan pulang WFA.');
}

export function decideWfaRequestApi(id, payload) {
  return requestJson(`/pimpinan/wfa-requests/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memproses keputusan pulang WFA.');
}

export function fetchPimpinanPergerakanApi(viewerRole = '') {
  return requestJson(`/pimpinan/pergerakan${viewerQuery(viewerRole)}`, {}, 'Gagal memuat pergerakan harian tim.');
}

export function fetchPimpinanPengajuanApi(viewerRole = '') {
  return requestJson(`/pimpinan/pengajuan${viewerQuery(viewerRole)}`, {}, 'Gagal memuat daftar pengajuan.');
}

export function decidePengajuanApi(id, payload) {
  return requestJson(`/pimpinan/pengajuan/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memproses keputusan pengajuan.');
}

export function fetchPimpinanLaporanApi(tanggal = '', viewerRole = '') {
  return requestJson(`/pimpinan/laporan${viewerQuery(viewerRole, { tanggal })}`, {}, 'Gagal memuat laporan harian tim.');
}

export function fetchPimpinanEvaluasiApi(viewerRole = '') {
  return requestJson(`/pimpinan/evaluasi${viewerQuery(viewerRole)}`, {}, 'Gagal memuat evaluasi tim.');
}

export function storeEvaluasiApi(payload) {
  return requestJson('/pimpinan/evaluasi', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, 'Gagal menyimpan evaluasi tim.');
}

export function updateEvaluasiApi(id, payload) {
  return requestJson(`/pimpinan/evaluasi/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memperbarui catatan evaluasi.');
}

export function deleteEvaluasiApi(id) {
  return requestJson(`/pimpinan/evaluasi/${id}`, {
    method: 'DELETE',
  }, 'Gagal menghapus catatan evaluasi.');
}

export function fetchDivisionsApi() {
  return requestJson('/pimpinan/divisions', {}, 'Gagal memuat data divisi.');
}

export function createDivisionApi(payload) {
  return requestJson('/pimpinan/divisions', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, 'Gagal menambahkan divisi.');
}

export function updateDivisionApi(id, payload) {
  return requestJson(`/pimpinan/divisions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memperbarui divisi.');
}

export function deleteDivisionApi(id) {
  return requestJson(`/pimpinan/divisions/${id}`, {
    method: 'DELETE',
  }, 'Gagal menghapus divisi.');
}

export function fetchSettingsApi() {
  return requestJson('/pimpinan/pengaturan', {}, 'Gagal memuat pengaturan.');
}

export function updateSettingsApi(payload) {
  return requestJson('/pimpinan/pengaturan', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal menyimpan pengaturan.');
}

export function fetchMyPengajuanApi(user) {
  return requestJson(`/pengajuan${buildUserQuery(user)}`, {}, 'Gagal memuat riwayat pengajuan.');
}

export function createPengajuanApi(user, payload) {
  return requestJson('/pengajuan', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal mengirim pengajuan.');
}

export function updatePengajuanApi(id, user, payload) {
  return requestJson(`/pengajuan/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal memperbarui pengajuan.');
}

export function deletePengajuanApi(id, user) {
  return requestJson(`/pengajuan/${id}${buildUserQuery(user)}`, {
    method: 'DELETE',
  }, 'Gagal menghapus pengajuan.');
}

export function fetchRolesApi() {
  return requestJson('/pimpinan/roles', {}, 'Gagal memuat daftar role.');
}

export function createRoleApi(payload) {
  return requestJson('/pimpinan/roles', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, 'Gagal menambahkan role.');
}

export function deleteRoleApi(id) {
  return requestJson(`/pimpinan/roles/${id}`, {
    method: 'DELETE',
  }, 'Gagal menghapus role.');
}

export function assignPicApi(id, picId) {
  return requestJson(`/pimpinan/team/${id}/pic`, {
    method: 'PUT',
    body: JSON.stringify({ pic_id: picId }),
  }, 'Gagal menentukan PIC.');
}

export function fetchMyPergerakanApi(user) {
  return requestJson(`/pergerakan${buildUserQuery(user)}`, {}, 'Gagal memuat pergerakan harian.');
}

export function createPergerakanApi(user, payload) {
  return requestJson('/pergerakan', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal menyimpan pergerakan harian.');
}

export function updatePergerakanApi(id, user, payload) {
  return requestJson(`/pergerakan/${id}`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal memperbarui pergerakan harian.');
}

export function deletePergerakanApi(id, user) {
  return requestJson(`/pergerakan/${id}${buildUserQuery(user)}`, {
    method: 'DELETE',
  }, 'Gagal menghapus pergerakan harian.');
}

export function returnPergerakanApi(id, user, payload) {
  return requestJson(`/pergerakan/${id}/kembali`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal mencatat kembali ke kantor.');
}

export function decidePimpinanPergerakanApi(id, payload) {
  return requestJson(`/pimpinan/pergerakan/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }, 'Gagal memproses persetujuan pergerakan.');
}

export function fetchPicApprovalsApi(user) {
  return requestJson(`/pic/approvals${buildUserQuery(user)}`, {}, 'Gagal memuat data approval PIC.');
}

export function decidePicPengajuanApi(id, user, payload) {
  return requestJson(`/pic/pengajuan/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal memproses keputusan pengajuan oleh PIC.');
}

export function decidePicWfaApi(id, user, payload) {
  return requestJson(`/pic/wfa-requests/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal memproses keputusan WFA oleh PIC.');
}

export function decidePicPergerakanApi(id, user, payload) {
  return requestJson(`/pic/pergerakan/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify({
      ...payload,
      user_id: user?.id || null,
      email: user?.email || null,
    }),
  }, 'Gagal memproses keputusan pergerakan oleh PIC.');
}

export function storePicEvaluasiApi(payload) {
  return requestJson('/pic/evaluasi', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, 'Gagal menyimpan catatan evaluasi.');
}

