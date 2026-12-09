import { useEffect, useMemo, useRef, useState } from 'react';
import ConfirmModal from './ConfirmModal';
import {
  createPengajuanApi,
  deletePengajuanApi,
  fetchMyPengajuanApi,
  updatePengajuanApi,
} from './services/api';

function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizePengajuanItem(r) {
  return {
    id: r.id,
    jenis: r.jenis,
    tanggalMulai: r.tanggal_mulai || r.tanggalMulai,
    tanggalSelesai: r.tanggal_selesai || r.tanggalSelesai,
    jamMulai: r.jam_mulai || r.jamMulai || '',
    jamSelesai: r.jam_selesai || r.jamSelesai || '',
    alasan: r.alasan || '',
    dokumen: r.dokumen || null,
    status: r.status || 'Menunggu',
    alasanPenolakan: r.alasan_penolakan || r.alasanPenolakan || '',
    createdAt: r.created_at || r.createdAt || '',
  };
}

const JENIS_OPTIONS = [
  { id: 'Cuti',  label: 'Cuti',  tone: 'lavender', hint: 'Cuti tahunan, melahirkan, atau keperluan khusus' },
  { id: 'Izin',  label: 'Izin',  tone: 'sky',      hint: 'Izin keperluan pribadi atau keluarga mendesak' },
  { id: 'Sakit', label: 'Sakit', tone: 'pink',     hint: 'Istirahat karena kondisi kesehatan kurang baik' },
];

const INITIAL_PENGAJUAN = [
  {
    id: 'pgj-1',
    jenis: 'Cuti',
    tanggalMulai: '2026-12-02',
    tanggalSelesai: '2026-12-04',
    alasan: 'Menghadiri acara pernikahan keluarga di luar kota.',
    dokumen: null,
    status: 'Menunggu',
    alasanPenolakan: '',
    createdAt: '2026-11-27',
  },
  {
    id: 'pgj-2',
    jenis: 'Sakit',
    tanggalMulai: '2026-11-10',
    tanggalSelesai: '2026-11-10',
    alasan: 'Demam tinggi dan disarankan dokter untuk beristirahat 1 hari.',
    dokumen: { name: 'surat-dokter-klinik.pdf', size: '245 KB', type: 'application/pdf', dataUrl: null },
    status: 'Disetujui',
    alasanPenolakan: '',
    createdAt: '2026-11-10',
  },
  {
    id: 'pgj-3',
    jenis: 'Izin',
    tanggalMulai: '2026-11-08',
    tanggalSelesai: '2026-11-08',
    alasan: 'Mengurus perpanjangan dokumen kependudukan di kantor kecamatan.',
    dokumen: null,
    status: 'Disetujui',
    alasanPenolakan: '',
    createdAt: '2026-11-07',
  },
  {
    id: 'pgj-4',
    jenis: 'Cuti',
    tanggalMulai: '2026-10-20',
    tanggalSelesai: '2026-10-22',
    alasan: 'Rencana liburan keluarga ke Bandung.',
    dokumen: null,
    status: 'Ditolak',
    alasanPenolakan: 'Tanggal tersebut bertepatan dengan jadwal rilis sistem ke klien, silakan ajukan ulang di minggu berikutnya.',
    createdAt: '2026-10-15',
  },
];

function loadPengajuan() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_PENGAJUAN;
}

function calcDays(start, end) {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? diff : 0;
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getStatusBadge(status) {
  if (status === 'Disetujui') return 'badge-success';
  if (status === 'Ditolak') return 'badge-danger';
  return 'badge-warning';
}

function getJenisTone(jenis) {
  if (jenis === 'Sakit') return 'pink';
  if (jenis === 'Izin') return 'sky';
  return 'lavender';
}

export default function PengajuanPage() {
  const fileRef = useRef(null);
  const [todayISO] = useState(() => new Date().toISOString().slice(0, 10));

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [filterJenis, setFilterJenis] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [previewDoc, setPreviewDoc] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [confirmCancelItem, setConfirmCancelItem] = useState(null);

  const [form, setForm] = useState({
    jenis: 'Cuti',
    tanggalMulai: todayISO,
    tanggalSelesai: todayISO,
    jamMulai: '08:00',
    jamSelesai: '17:00',
    alasan: '',
    dokumen: null,
  });

  useEffect(() => {
    let active = true;
    const currentUser = getCurrentUser();
    if (!currentUser) {
      setLoading(false);
      return;
    }
    fetchMyPengajuanApi(currentUser)
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.requests) ? res.requests : [];
        setList(rows.map(normalizePengajuanItem));
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({ type: 'error', text: err.message || 'Gagal memuat riwayat pengajuan.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const menunggu = list.filter(x => x.status === 'Menunggu').length;
    const disetujui = list.filter(x => x.status === 'Disetujui').length;
    const ditolak = list.filter(x => x.status === 'Ditolak').length;
    const cutiDipakai = list
      .filter(x => x.jenis === 'Cuti' && x.status === 'Disetujui')
      .reduce((sum, x) => sum + calcDays(x.tanggalMulai, x.tanggalSelesai), 0);
    const sisaCuti = Math.max(0, 12 - cutiDipakai);
    return { menunggu, disetujui, ditolak, sisaCuti };
  }, [list]);

  const filtered = useMemo(
    () =>
      list.filter(item => {
        const matchJenis = filterJenis === 'Semua' || item.jenis === filterJenis;
        const matchStatus = filterStatus === 'Semua' || item.status === filterStatus;
        return matchJenis && matchStatus;
      }),
    [list, filterJenis, filterStatus]
  );

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKB = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        setForm(prev => ({
          ...prev,
          dokumen: { name: file.name, size: sizeLabel, type: file.type, dataUrl: reader.result },
        }));
      };
      reader.readAsDataURL(file);
    } else {
      setForm(prev => ({
        ...prev,
        dokumen: { name: file.name, size: sizeLabel, type: file.type, dataUrl: null },
      }));
    }
  };

  const resetForm = () => {
    setForm({
      jenis: 'Cuti',
      tanggalMulai: todayISO,
      tanggalSelesai: todayISO,
      jamMulai: '08:00',
      jamSelesai: '17:00',
      alasan: '',
      dokumen: null,
    });
    setEditingId(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleEditItem = (item) => {
    setEditingId(item.id);
    setForm({
      jenis: item.jenis,
      tanggalMulai: item.tanggalMulai,
      tanggalSelesai: item.tanggalSelesai,
      jamMulai: item.jamMulai || '08:00',
      jamSelesai: item.jamSelesai || '17:00',
      alasan: item.alasan,
      dokumen: item.dokumen || null,
    });
    setShowForm(true);
    setFeedback({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.tanggalMulai || !form.tanggalSelesai) {
      setFeedback({ type: 'error', text: 'Tanggal mulai dan tanggal selesai wajib diisi.' });
      return;
    }
    if (form.tanggalSelesai < form.tanggalMulai) {
      setFeedback({ type: 'error', text: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' });
      return;
    }
    if (!form.alasan.trim()) {
      setFeedback({ type: 'error', text: 'Alasan pengajuan wajib diisi.' });
      return;
    }

    const currentUser = getCurrentUser();
    const payload = {
      jenis: form.jenis,
      tanggal_mulai: form.tanggalMulai,
      tanggal_selesai: form.tanggalSelesai,
      jam_mulai: form.jamMulai || null,
      jam_selesai: form.jamSelesai || null,
      alasan: form.alasan.trim(),
      dokumen: form.dokumen,
      remove_dokumen: editingId ? !form.dokumen : false,
    };

    try {
      if (editingId) {
        const res = await updatePengajuanApi(editingId, currentUser, payload);
        const updated = normalizePengajuanItem(res.request);
        setList(prev => prev.map(item => (item.id === editingId ? updated : item)));
        setFeedback({
          type: 'success',
          text: `Pengajuan ${updated.jenis} berhasil diperbarui.`,
        });
      } else {
        const res = await createPengajuanApi(currentUser, payload);
        const created = normalizePengajuanItem(res.request);
        setList(prev => [created, ...prev]);
        setFeedback({
          type: 'success',
          text: `Pengajuan ${created.jenis} berhasil dikirim dan menunggu pemeriksaan Pimpinan.`,
        });
      }
      resetForm();
      setShowForm(false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menyimpan pengajuan.' });
    }
  };

  const handleCancelSubmission = async (id) => {
    const currentUser = getCurrentUser();
    try {
      await deletePengajuanApi(id, currentUser);
      setList(prev => prev.filter(item => item.id !== id));
      setFeedback({ type: 'success', text: 'Pengajuan yang masih menunggu berhasil dibatalkan dan dihapus.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal membatalkan pengajuan.' });
    }
  };

  const durationDays = calcDays(form.tanggalMulai, form.tanggalSelesai);

  return (
    <div className="page-body pengajuan-page">
      {/* Header */}
      <div className="laporan-top-card card">
        <div className="laporan-top-left">
          <div className="laporan-title-row">
            <h2>Pengajuan Cuti, Izin &amp; Sakit</h2>
          </div>
          <p className="laporan-subtitle">
            Ajukan permohonan cuti, izin, atau sakit lengkap dengan alasan serta dokumen pendukung (opsional) untuk diperiksa oleh Pimpinan.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => {
            setShowForm(v => !v);
            setFeedback({ type: '', text: '' });
          }}
        >
          {showForm ? 'Tutup Form' : '+ Buat Pengajuan'}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="laporan-summary-strip">
        <div className="laporan-sum-pill lavender">
          <span className="num">{stats.sisaCuti}</span>
          <span className="lbl">Sisa Kuota Cuti (Hari)</span>
        </div>
        <div className="laporan-sum-pill peach">
          <span className="num">{stats.menunggu}</span>
          <span className="lbl">Menunggu Persetujuan</span>
        </div>
        <div className="laporan-sum-pill mint">
          <span className="num">{stats.disetujui}</span>
          <span className="lbl">Disetujui</span>
        </div>
        <div className="laporan-sum-pill sky">
          <span className="num">{stats.ditolak}</span>
          <span className="lbl">Ditolak</span>
        </div>
      </div>

      {feedback.text && (
        <div className={`profil-alert ${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {/* Create Pengajuan Form */}
      {showForm && (
        <section className="card pgj-form-card">
          <div className="card-header" style={{ padding: 0, marginBottom: 18 }}>
            <div>
              <h3 className="card-title">Formulir Pengajuan Baru</h3>
              <p className="card-subtitle">Pilih jenis pengajuan, tanggal, alasan, dan lampirkan dokumen jika diperlukan</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="pgj-form">
            {/* Jenis selector */}
            <div className="profile-form-group" style={{ marginBottom: 0 }}>
              <label>Jenis Pengajuan *</label>
              <div className="pgj-jenis-grid">
                {JENIS_OPTIONS.map(opt => {
                  const active = form.jenis === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`pgj-jenis-btn ${opt.tone} ${active ? 'active' : ''}`}
                      onClick={() => setForm(prev => ({ ...prev, jenis: opt.id }))}
                    >
                      <span className="pgj-jenis-title">{opt.label}</span>
                      <span className="pgj-jenis-hint">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dates */}
            <div className="pgj-date-row">
              <div className="profile-form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="pgj-start">Tanggal Mulai *</label>
                <input
                  id="pgj-start"
                  className="profile-input"
                  type="date"
                  required
                  value={form.tanggalMulai}
                  onChange={e =>
                    setForm(prev => ({
                      ...prev,
                      tanggalMulai: e.target.value,
                      tanggalSelesai:
                        prev.tanggalSelesai < e.target.value ? e.target.value : prev.tanggalSelesai,
                    }))
                  }
                />
              </div>

              <div className="profile-form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="pgj-end">Tanggal Selesai *</label>
                <input
                  id="pgj-end"
                  className="profile-input"
                  type="date"
                  required
                  min={form.tanggalMulai}
                  value={form.tanggalSelesai}
                  onChange={e => setForm(prev => ({ ...prev, tanggalSelesai: e.target.value }))}
                />
              </div>

              <div className="pgj-duration-box">
                <span className="lbl">Durasi</span>
                <span className="val">{durationDays} Hari</span>
              </div>
            </div>

            <div className="pgj-date-row">
              <div className="profile-form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="pgj-jam-start">Dari Jam</label>
                <input
                  id="pgj-jam-start"
                  className="profile-input"
                  type="time"
                  value={form.jamMulai}
                  onChange={e => setForm(prev => ({ ...prev, jamMulai: e.target.value }))}
                />
              </div>

              <div className="profile-form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="pgj-jam-end">Sampai Jam</label>
                <input
                  id="pgj-jam-end"
                  className="profile-input"
                  type="time"
                  value={form.jamSelesai}
                  onChange={e => setForm(prev => ({ ...prev, jamSelesai: e.target.value }))}
                />
              </div>
            </div>

            {/* Alasan */}
            <div className="profile-form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="pgj-alasan">Alasan / Keterangan *</label>
              <textarea
                id="pgj-alasan"
                className="profile-input"
                rows={3}
                required
                placeholder={`Jelaskan alasan pengajuan ${form.jenis.toLowerCase()} Anda secara singkat dan jelas...`}
                value={form.alasan}
                onChange={e => setForm(prev => ({ ...prev, alasan: e.target.value }))}
              />
            </div>

            {/* Dokumen Pendukung (Opsional) */}
            <div className="profile-form-group" style={{ marginBottom: 0 }}>
              <label>
                Dokumen Pendukung <span className="pgj-optional-tag">(Opsional)</span>
              </label>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
                className="profil-file-input"
                onChange={handleFileChange}
              />

              {form.dokumen ? (
                <div className="pgj-file-attached">
                  <div className="pgj-file-meta">
                    <span className="pgj-file-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                    </span>
                    <div>
                      <strong>{form.dokumen.name}</strong>
                      <span>{form.dokumen.size}</span>
                    </div>
                  </div>
                  <div className="pgj-file-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => fileRef.current?.click()}
                    >
                      Ganti File
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setForm(prev => ({ ...prev, dokumen: null }));
                        if (fileRef.current) fileRef.current.value = '';
                      }}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="pgj-upload-drop"
                  onClick={() => fileRef.current?.click()}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>Unggah surat dokter / lampiran pendukung (PDF, JPG, PNG — Opsional)</span>
                </button>
              )}
            </div>

            <div className="laporan-form-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
              >
                Batal
              </button>
              <button type="submit" className="btn btn-primary">
                Kirim Pengajuan
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter & List */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Riwayat Pengajuan Saya</h3>
            <p className="card-subtitle">Pantau status persetujuan dan catatan Pimpinan atas setiap pengajuan Anda</p>
          </div>
          <span className="badge-pill badge-muted">{filtered.length} Pengajuan</span>
        </div>

        <div className="card-body">
          <div className="pgj-filters-bar">
            <div className="absen-filter-row" style={{ marginBottom: 0 }}>
              {['Semua', 'Cuti', 'Izin', 'Sakit'].map(j => (
                <button
                  key={j}
                  type="button"
                  className={`filter-chip ${filterJenis === j ? 'active' : ''}`}
                  onClick={() => setFilterJenis(j)}
                >
                  {j}
                </button>
              ))}
            </div>

            <select
              className="laporan-date-input"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              aria-label="Filter status pengajuan"
            >
              <option value="Semua">Semua Status</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Ditolak">Ditolak</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <p>Belum ada data pengajuan untuk filter yang dipilih.</p>
            </div>
          ) : (
            <div className="pgj-list">
              {filtered.map(item => {
                const days = calcDays(item.tanggalMulai, item.tanggalSelesai);
                const sameDay = item.tanggalMulai === item.tanggalSelesai;
                const dateLabel = sameDay
                  ? formatDateShort(item.tanggalMulai)
                  : `${formatDateShort(item.tanggalMulai)} – ${formatDateShort(item.tanggalSelesai)}`;

                return (
                  <div className="pgj-item-card" key={item.id}>
                    <div className="pgj-item-top">
                      <div className="pgj-item-badges">
                        <span className={`pgj-type-pill ${getJenisTone(item.jenis)}`}>
                          {item.jenis}
                        </span>
                        <span className="pgj-date-text">
                          {dateLabel} · <strong>{days} hari</strong>
                        </span>
                      </div>
                      <div className="pgj-item-right">
                        <span className={`badge-pill ${getStatusBadge(item.status)}`}>
                          {item.status}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setDetailItem(item)}
                        >
                          Lihat Detail
                        </button>
                        {item.status === 'Menunggu' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleEditItem(item)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmCancelItem(item)}
                            >
                              Batalkan
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="pgj-item-reason">{item.alasan}</p>

                    <div className="pgj-item-foot">
                      <span>Diajukan: {formatDateShort(item.createdAt)}</span>
                      {item.dokumen ? (
                        <button
                          type="button"
                          className="pgj-doc-chip"
                          onClick={() => setPreviewDoc(item.dokumen)}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                          </svg>
                          <span>{item.dokumen.name} ({item.dokumen.size})</span>
                        </button>
                      ) : (
                        <span className="pgj-no-doc">Tanpa dokumen pendukung</span>
                      )}
                    </div>

                    {item.status === 'Ditolak' && item.alasanPenolakan && (
                      <div className="pgj-reject-note">
                        <strong>Alasan Penolakan Pimpinan:</strong> {item.alasanPenolakan}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Detail Pengajuan Modal */}
      {detailItem && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDetailItem(null)}>
          <div className="modal-box">
            <button type="button" className="modal-close" onClick={() => setDetailItem(null)}>✕</button>
            <h3 className="modal-title">Detail Pengajuan</h3>
            <p className="modal-subtitle">Diajukan pada {formatDateShort(detailItem.createdAt)}</p>

            <div className="today-info-list">
              {[
                ['Jenis Pengajuan', detailItem.jenis],
                ['Tanggal Mulai', formatDateShort(detailItem.tanggalMulai)],
                ['Tanggal Selesai', formatDateShort(detailItem.tanggalSelesai)],
                ['Durasi', `${calcDays(detailItem.tanggalMulai, detailItem.tanggalSelesai)} Hari`],
                ['Status', detailItem.status],
                ['Alasan / Keterangan', detailItem.alasan],
              ].map(([lbl, val]) => (
                <div className="today-info-row" key={lbl} style={{ padding: '10px 0', alignItems: 'flex-start', gap: 14 }}>
                  <span className="today-info-label" style={{ flexShrink: 0 }}>{lbl}</span>
                  <span className="today-info-val" style={{ textAlign: 'right' }}>{val}</span>
                </div>
              ))}
            </div>

            {detailItem.status === 'Ditolak' && detailItem.alasanPenolakan && (
              <div className="pgj-reject-note" style={{ marginTop: 12 }}>
                <strong>Alasan Penolakan Pimpinan:</strong> {detailItem.alasanPenolakan}
              </div>
            )}

            <div style={{ marginTop: 14 }}>
              <p style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 6 }}>Dokumen Pendukung:</p>
              {detailItem.dokumen ? (
                detailItem.dokumen.dataUrl ? (
                  <img src={detailItem.dokumen.dataUrl} alt={detailItem.dokumen.name} className="preview-img" />
                ) : (
                  <div className="pgj-doc-placeholder" style={{ padding: '18px 16px' }}>
                    <p>File terlampir: <strong>{detailItem.dokumen.name}</strong> ({detailItem.dokumen.size})</p>
                  </div>
                )
              ) : (
                <p className="pgj-no-doc" style={{ fontSize: '0.85rem' }}>Tidak ada dokumen pendukung yang dilampirkan.</p>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setDetailItem(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setPreviewDoc(null)}>
          <div className="modal-box">
            <button type="button" className="modal-close" onClick={() => setPreviewDoc(null)}>✕</button>
            <h3 className="modal-title">Dokumen Pendukung</h3>
            <p className="modal-subtitle">{previewDoc.name} ({previewDoc.size})</p>
            {previewDoc.dataUrl ? (
              previewDoc.type?.startsWith('image/') ? (
                <img src={previewDoc.dataUrl} alt={previewDoc.name} className="preview-img" />
              ) : previewDoc.type === 'application/pdf' ? (
                <iframe
                  src={previewDoc.dataUrl}
                  title={previewDoc.name}
                  style={{ width: '100%', height: '65vh', border: '1px solid #e2e8f0', borderRadius: 8 }}
                />
              ) : (
                <div className="pgj-doc-placeholder">
                  <p>File terlampir: <strong>{previewDoc.name}</strong></p>
                  <a href={previewDoc.dataUrl} download={previewDoc.name} className="btn btn-primary" style={{ marginTop: 8 }}>
                    Unduh Dokumen
                  </a>
                </div>
              )
            ) : (
              <div className="pgj-doc-placeholder">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <p>File terlampir: <strong>{previewDoc.name}</strong></p>
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setPreviewDoc(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmCancelItem)}
        title="Hapus Pengajuan?"
        message={
          confirmCancelItem
            ? `Apakah Anda yakin ingin membatalkan & menghapus pengajuan ${confirmCancelItem.jenis} tanggal ${formatDateShort(confirmCancelItem.tanggalMulai)}?`
            : ''
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        danger
        onCancel={() => setConfirmCancelItem(null)}
        onConfirm={() => {
          if (confirmCancelItem) {
            handleCancelSubmission(confirmCancelItem.id);
          }
          setConfirmCancelItem(null);
        }}
      />
    </div>
  );
}
