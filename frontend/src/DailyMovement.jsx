import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import ConfirmModal from './ConfirmModal';
import {
  createPergerakanApi,
  deletePergerakanApi,
  fetchMyPergerakanApi,
  returnPergerakanApi,
  updatePergerakanApi,
} from './services/api';
import { getJakartaTimeHHMM, getJakartaTodayISO } from './utils/workConfig';

function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function formatTanggal(str) {
  if (!str) return '—';
  return new Date(`${str}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function nowTimeHHMM() {
  return getJakartaTimeHHMM();
}

function todayISO() {
  return getJakartaTodayISO();
}

function normalizeMovement(m) {
  const jamMulai = m.jam_mulai || m.jamMulai || '—';
  const jamSelesai = m.jam_selesai || m.jamSelesai || '—';
  const jamKembali = m.jam_kembali || m.jamKembali || '—';
  const melebihiEstimasi = Boolean(
    m.melebihi_estimasi ||
    (jamKembali && jamKembali !== '—' && jamSelesai && jamSelesai !== '—' && jamKembali > jamSelesai)
  );
  return {
    id: m.id,
    tanggal: m.tanggal,
    jenis: m.jenis,
    jamMulai,
    jamSelesai,
    jam: `${jamMulai}–${jamSelesai}`,
    kembali: jamKembali,
    alasan: m.tujuan_alasan || m.alasan || '',
    alasanTerlambat: m.alasan_terlambat || m.alasanTerlambat || '',
    status: m.status || 'Berlangsung',
    melebihiEstimasi,
    approvalStatus: m.approval_status || m.approvalStatus || (melebihiEstimasi ? 'Menunggu' : null),
    approvalNote: m.approval_note || m.approvalNote || '',
    approvedBy: m.approved_by || m.approvedBy || '',
    foto: m.foto_bukti || m.foto || null,
    fotoKembali: m.foto_kembali || m.fotoKembali || null,
  };
}

function OvertimeApprovalBadge({ item }) {
  if (!item.melebihiEstimasi && item.jenis !== 'izin_keluar') return null;
  const st = item.approvalStatus || 'Menunggu';
  if (st === 'Disetujui') {
    return (
      <span
        className="badge-pill badge-success"
        style={{ marginLeft: 6, fontSize: '0.72rem' }}
        title={item.approvedBy ? `Disetujui oleh ${item.approvedBy}` : 'Sudah di-ACC'}
      >
        ✓ Di-ACC
      </span>
    );
  }
  if (st === 'Ditolak') {
    return (
      <span
        className="badge-pill badge-danger"
        style={{ marginLeft: 6, fontSize: '0.72rem', fontWeight: 700 }}
        title={item.approvalNote ? `Ditolak: ${item.approvalNote}` : 'Tidak Di-ACC'}
      >
        ⚠ Tidak Di-ACC
      </span>
    );
  }
  return (
    <span
      className="badge-pill badge-warning"
      style={{ marginLeft: 6, fontSize: '0.72rem', fontWeight: 700, background: '#fef3c7', color: '#b45309', border: '1px solid #f59e0b' }}
      title={item.melebihiEstimasi ? 'Realisasi melebihi estimasi dan menunggu ACC Pimpinan/PIC' : 'Izin keluar menunggu ACC Pimpinan/PIC'}
    >
      ⚠ Butuh ACC
    </span>
  );
}

function ReturnModal({ target, onClose, onConfirm }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [captured, setCaptured] = useState(null);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [jamKembali, setJamKembali] = useState(() => nowTimeHHMM());
  const [alasanTerlambat, setAlasanTerlambat] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const estimasi = target?.jamSelesai && target.jamSelesai !== '—' ? target.jamSelesai : '';
  const isOvertime = Boolean(estimasi && jamKembali && jamKembali > estimasi);

  const startCamera = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      // Kamera opsional jika perangkat tidak mendukung / izin ditolak
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (target) {
      setCaptured(null);
      setJamKembali(nowTimeHHMM());
      setAlasanTerlambat('');
      setError('');
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [target, startCamera, stopCamera]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (flipHorizontal) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);
    setCaptured(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
  };

  const retake = () => {
    setCaptured(null);
    startCamera();
  };

  const handleConfirm = async () => {
    setError('');
    if (isOvertime && !alasanTerlambat.trim()) {
      setError(`Waktu kembali (${jamKembali}) melebihi estimasi (${estimasi}). Alasan keterlambatan wajib diisi.`);
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm({
        jam_kembali: jamKembali,
        foto_kembali: captured || null,
        alasan_terlambat: isOvertime ? alasanTerlambat.trim() : '',
      });
    } catch (err) {
      setError(err.message || 'Gagal mencatat kembali ke kantor.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!target) return null;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <button type="button" className="modal-close" onClick={onClose}>✕</button>
        <h3 className="modal-title">Kembali ke Kantor</h3>
        <p className="modal-subtitle">
          {target.alasan} {estimasi ? `· Estimasi kembali: ${estimasi} WIB` : ''}
        </p>

        <div className="profile-form-group">
          <label>Jam Realisasi Kembali *</label>
          <input
            type="time"
            className="profile-input"
            value={jamKembali}
            onChange={e => {
              setJamKembali(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        {isOvertime && (
          <div
            style={{
              background: '#fef3c7',
              border: '1px solid #f59e0b',
              borderRadius: 10,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <div style={{ fontWeight: 700, color: '#b45309', fontSize: '0.85rem', marginBottom: 6 }}>
              ⚠ Waktu realisasi ({jamKembali}) melebihi estimasi ({estimasi})
            </div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#78350f', marginBottom: 4 }}>
              Alasan Melebihi Estimasi (Wajib Diisi) *
            </label>
            <textarea
              rows={2}
              className="profile-input"
              placeholder="Jelaskan alasan keterlambatan kembali ke kantor..."
              value={alasanTerlambat}
              onChange={e => {
                setAlasanTerlambat(e.target.value);
                if (error) setError('');
              }}
            />
          </div>
        )}

        <div className="profile-form-group">
          <label>Foto Bukti Kembali (Kamera)</label>
          {captured ? (
            <>
              <img src={captured} alt="Preview foto kembali" className="preview-img" />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ width: '100%', marginBottom: 8 }}
                onClick={retake}
              >
                Ambil Ulang
              </button>
            </>
          ) : (
            <div className="camera-box">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  transform: flipHorizontal ? 'scaleX(-1)' : 'none',
                }}
              />
              {!cameraActive && (
                <div className="camera-overlay">
                  <p>Menyiapkan kamera (opsional jika tidak tersedia)...</p>
                </div>
              )}
              {cameraActive && <div className="camera-frame" />}
            </div>
          )}

          {cameraActive && !captured && (
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setFlipHorizontal(v => !v)}
              >
                {flipHorizontal ? 'Orientasi: Dibalik' : 'Normal'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={capture}
              >
                Ambil Foto
              </button>
            </div>
          )}
        </div>

        {error && <div className="pim-error-text" style={{ marginBottom: 10 }}>{error}</div>}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleConfirm}>
            {submitting ? 'Menyimpan...' : 'Konfirmasi Kembali'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CameraModal({ open, onClose, onCapture, title }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [captured, setCaptured] = useState(null);
  const [flipHorizontal, setFlipHorizontal] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        alert('Browser tidak mendukung akses kamera.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      alert('Tidak dapat mengakses kamera. Periksa izin kamera browser.');
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (open) {
      setCaptured(null);
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (flipHorizontal) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);
    setCaptured(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
  };

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <button type="button" className="modal-close" onClick={onClose}>✕</button>
        <h3 className="modal-title">{title}</h3>
        <p className="modal-subtitle">Ambil foto melalui kamera sebagai bukti aktivitas</p>

        {captured ? (
          <>
            <img src={captured} alt="Preview foto" className="preview-img" />
            <button
              type="button"
              className="btn btn-outline"
              style={{ width: '100%', marginBottom: 10 }}
              onClick={() => { setCaptured(null); startCamera(); }}
            >
              Ambil Ulang
            </button>
          </>
        ) : (
          <div className="camera-box">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                transform: flipHorizontal ? 'scaleX(-1)' : 'none',
              }}
            />
            {!cameraActive && (
              <div className="camera-overlay">
                <p>Menyiapkan kamera...</p>
              </div>
            )}
            {cameraActive && <div className="camera-frame" />}
          </div>
        )}

        {cameraActive && !captured && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
            <button type="button" className="btn btn-outline" onClick={() => setFlipHorizontal(v => !v)}>
              {flipHorizontal ? 'Orientasi: Dibalik' : 'Normal (Non-Mirror)'}
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={capture}>
              Ambil Foto
            </button>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!captured}
            onClick={() => { onCapture(captured); onClose(); }}
          >
            Gunakan Foto Ini
          </button>
        </div>
      </div>
    </div>
  );
}

function FormModal({ open, onClose, onSubmit, title, subtitle, fields, cameraLabel, submitLabel, initialData = null }) {
  const [form, setForm] = useState({});
  const [foto, setFoto] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setForm({
          tanggal: initialData.tanggal || todayISO(),
          jamMulai: initialData.jamMulai !== '—' ? initialData.jamMulai : '',
          jamSelesai: initialData.jamSelesai !== '—' ? initialData.jamSelesai : '',
          alasan: initialData.alasan || '',
          tujuan: initialData.alasan || '',
        });
        setFoto(initialData.foto || null);
      } else {
        setForm({ tanggal: todayISO() });
        setFoto(null);
      }
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleChange = (name, value) => {
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    for (const field of fields) {
      if (field.required && !form[field.name]) {
        alert(`${field.label} wajib diisi.`);
        return;
      }
    }
    await onSubmit({ ...form, foto });
    onClose();
  };

  return (
    <>
      <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="modal-box">
          <button type="button" className="modal-close" onClick={onClose}>✕</button>
          <h3 className="modal-title">{title}</h3>
          {subtitle && <p className="modal-subtitle">{subtitle}</p>}

          <form onSubmit={handleSubmit}>
            {fields.map(field => (
              <div className="profile-form-group" key={field.name}>
                <label>{field.label}</label>
                {field.type === 'textarea' ? (
                  <textarea
                    className="profile-input"
                    rows={3}
                    style={{ resize: 'vertical' }}
                    placeholder={field.placeholder || ''}
                    required={field.required}
                    value={form[field.name] || ''}
                    onChange={e => handleChange(field.name, e.target.value)}
                  />
                ) : (
                  <input
                    className="profile-input"
                    type={field.type || 'text'}
                    placeholder={field.placeholder || ''}
                    required={field.required}
                    value={form[field.name] || ''}
                    onChange={e => handleChange(field.name, e.target.value)}
                  />
                )}
              </div>
            ))}

            <div className="profile-form-group">
              <label>{cameraLabel || 'Foto Bukti'}</label>
              {foto ? (
                <div>
                  <img
                    src={foto}
                    alt="Foto bukti"
                    className="preview-img"
                    style={{ maxHeight: 190, objectFit: 'cover' }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={() => setCameraOpen(true)}>
                      Ambil Ulang
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFoto(null)}>
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="btn btn-outline" style={{ width: '100%' }} onClick={() => setCameraOpen(true)}>
                  Buka Kamera
                </button>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
              <button type="submit" className="btn btn-primary">{submitLabel || 'Simpan'}</button>
            </div>
          </form>
        </div>
      </div>

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={setFoto}
        title="Ambil Foto Bukti"
      />
    </>
  );
}

export default function DailyMovement() {
  const [activeTab, setActiveTab] = useState('izin');
  const [movements, setMovements] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    fetchMyPergerakanApi(currentUser)
      .then(res => {
        if (!active) return;
        const rows = Array.isArray(res?.movements) ? res.movements : [];
        setMovements(rows.map(normalizeMovement));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const izin = useMemo(
    () => movements.filter(m => m.jenis === 'izin_keluar'),
    [movements]
  );
  const kunjungan = useMemo(
    () => movements.filter(m => m.jenis === 'kunjungan_kerja'),
    [movements]
  );

  const summary = useMemo(() => {
    const aktif = movements.filter(m => m.status !== 'Selesai').length;
    const selesai = movements.filter(m => m.status === 'Selesai').length;
    return {
      totalIzin: izin.length,
      totalKunjungan: kunjungan.length,
      sedangDiluar: aktif,
      selesai,
    };
  }, [movements, izin.length, kunjungan.length]);

  const handleSaveMovement = async (jenis, data) => {
    const currentUser = getCurrentUser();
    const payload = {
      tanggal: data.tanggal,
      jenis,
      jam_mulai: data.jamMulai,
      jam_selesai: data.jamSelesai,
      tujuan_alasan: data.alasan || data.tujuan || '',
      foto_bukti: data.foto || null,
    };

    try {
      if (editingItem) {
        const res = await updatePergerakanApi(editingItem.id, currentUser, payload);
        if (res?.movement) {
          const updated = normalizeMovement(res.movement);
          setMovements(prev => prev.map(m => (m.id === editingItem.id ? updated : m)));
          setFeedback({ type: 'success', text: res.message || 'Aktivitas berhasil diperbarui.' });
        }
        setEditingItem(null);
        return;
      }

      const res = await createPergerakanApi(currentUser, payload);
      if (res?.movement) {
        setMovements(prev => [normalizeMovement(res.movement), ...prev]);
        setFeedback({ type: 'success', text: res.message || 'Aktivitas berhasil disimpan.' });
        return;
      }
    } catch (err) {
      if (!(err instanceof TypeError)) {
        setFeedback({ type: 'error', text: err.message || 'Gagal menyimpan pergerakan.' });
        return;
      }
    }

    if (editingItem) {
      setMovements(prev => prev.map(m => (m.id === editingItem.id ? normalizeMovement({ ...m, ...payload }) : m)));
      setEditingItem(null);
    } else {
      setMovements(prev => [normalizeMovement({ id: Date.now(), ...payload, status: jenis === 'izin_keluar' ? 'Di Luar Kantor' : 'Berlangsung', approval_status: jenis === 'izin_keluar' ? 'Menunggu' : null }), ...prev]);
    }
  };

  const handleDeleteMovement = async () => {
    if (!deleteTarget) return;
    const currentUser = getCurrentUser();
    try {
      await deletePergerakanApi(deleteTarget.id, currentUser);
      setMovements(prev => prev.filter(m => m.id !== deleteTarget.id));
      setFeedback({ type: 'success', text: 'Data pergerakan berhasil dihapus.' });
    } catch (err) {
      if (err instanceof TypeError) {
        setMovements(prev => prev.filter(m => m.id !== deleteTarget.id));
      } else {
        setFeedback({ type: 'error', text: err.message || 'Gagal menghapus data pergerakan.' });
      }
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleConfirmReturn = async (payload) => {
    if (!returnTarget) return;
    const currentUser = getCurrentUser();
    const res = await returnPergerakanApi(returnTarget.id, currentUser, payload);
    if (res?.movement) {
      const updated = normalizeMovement(res.movement);
      setMovements(prev => prev.map(item => (item.id === returnTarget.id ? updated : item)));
      setFeedback({ type: 'success', text: res.message || 'Jam kembali berhasil dicatat.' });
    }
    setReturnTarget(null);
  };

  const fieldsIzin = [
    { name: 'tanggal', label: 'Tanggal', type: 'date', required: true },
    { name: 'jamMulai', label: 'Jam Keluar', type: 'time', required: true },
    { name: 'jamSelesai', label: 'Estimasi Kembali', type: 'time', required: true },
    { name: 'alasan', label: 'Alasan / Keperluan', type: 'textarea', required: true, placeholder: 'Tuliskan keperluan izin keluar...' },
  ];

  const fieldsKunjungan = [
    { name: 'tanggal', label: 'Tanggal Kunjungan', type: 'date', required: true },
    { name: 'tujuan', label: 'Lokasi / Tujuan Kunjungan', type: 'text', required: true, placeholder: 'Contoh: Klien A — Sudirman' },
    { name: 'jamMulai', label: 'Jam Berangkat', type: 'time', required: true },
    { name: 'jamSelesai', label: 'Estimasi Kembali', type: 'time', required: true },
  ];

  const activeList = activeTab === 'izin' ? izin : kunjungan;

  return (
    <div className="page-body laporan-page">
      <div className="laporan-top-card card">
        <div className="laporan-top-left">
          <div className="laporan-title-row">
            <h2>Pergerakan Harian</h2>
            <span className="badge-pill badge-primary">Izin Keluar &amp; Kunjungan</span>
          </div>
          <p className="laporan-subtitle">
            Catat aktivitas izin keluar, kunjungan kerja, estimasi kembali, serta alasan jika realisasi melebihi estimasi.
          </p>
        </div>

                        <button type="button" className="btn btn-primary btn-lg" onClick={() => { setEditingItem(null); setShowForm(true); }}>
          + {activeTab === 'izin' ? 'Ajukan Izin Keluar' : 'Tambah Kunjungan'}
        </button>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-danger' : 'alert-success'}`} style={{ marginBottom: 12 }}>
          <span>{feedback.text}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFeedback({ type: '', text: '' })}>✕</button>
        </div>
      )}

      <div className="laporan-summary-strip">
        <div className="laporan-sum-pill lavender">
          <span className="num">{summary.totalIzin}</span>
          <span className="lbl">Izin Keluar</span>
        </div>
        <div className="laporan-sum-pill sky">
          <span className="num">{summary.totalKunjungan}</span>
          <span className="lbl">Kunjungan Kerja</span>
        </div>
        <div className="laporan-sum-pill peach">
          <span className="num">{summary.sedangDiluar}</span>
          <span className="lbl">Sedang di Luar</span>
        </div>
        <div className="laporan-sum-pill mint">
          <span className="num">{summary.selesai}</span>
          <span className="lbl">Sudah Kembali</span>
        </div>
      </div>

      <div className="dm-tabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`dm-tab ${activeTab === 'izin' ? 'active' : ''}`}
          onClick={() => setActiveTab('izin')}
        >
          Izin Keluar ({izin.length})
        </button>
        <button
          type="button"
          className={`dm-tab ${activeTab === 'kunjungan' ? 'active' : ''}`}
          onClick={() => setActiveTab('kunjungan')}
        >
          Kunjungan Kerja ({kunjungan.length})
        </button>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              {activeTab === 'izin' ? 'Riwayat Izin Keluar' : 'Riwayat Kunjungan Kerja'}
            </h3>
            <p className="card-subtitle">
              Aktivitas yang melebihi estimasi kembali membutuhkan ACC dari Pimpinan atau PIC Tim
            </p>
          </div>
          <span className="badge-pill badge-muted">{activeList.length} Catatan</span>
        </div>
        <div className="card-body">
          <div className="data-table-wrap">
            {activeList.length === 0 ? (
              <div className="empty-state">
                <p>Belum ada data {activeTab === 'izin' ? 'izin keluar' : 'kunjungan kerja'}.</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Bukti</th>
                    <th>Tanggal</th>
                    <th>{activeTab === 'izin' ? 'Jam (Estimasi)' : 'Berangkat – Estimasi'}</th>
                    <th>Realisasi Kembali</th>
                    <th>{activeTab === 'izin' ? 'Alasan' : 'Tujuan'}</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {activeList.map(item => (
                    <tr key={item.id}>
                      <td>
                        {item.foto ? (
                          <button
                            type="button"
                            className="pgj-doc-chip"
                            onClick={() => setPhotoPreview({ src: item.foto, title: activeTab === 'izin' ? 'Foto Izin Keluar' : 'Foto Kunjungan Kerja' })}
                          >
                            Lihat Foto
                          </button>
                        ) : (
                          <div className="td-photo-placeholder">—</div>
                        )}
                      </td>
                      <td>{formatTanggal(item.tanggal)}</td>
                      <td>{item.jam}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                          <strong>{item.kembali}</strong>
                          <OvertimeApprovalBadge item={item} />
                        </div>
                        {item.alasanTerlambat && (
                          <div style={{ fontSize: '0.75rem', color: '#92400e', marginTop: 3 }}>
                            Alasan telat: {item.alasanTerlambat}
                          </div>
                        )}
                        {item.approvalStatus === 'Ditolak' && item.approvalNote && (
                          <div style={{ fontSize: '0.75rem', color: '#b91c1c', marginTop: 2 }}>
                            Catatan: {item.approvalNote}
                          </div>
                        )}
                      </td>
                      <td style={{ maxWidth: 240 }}>{item.alasan}</td>
                      <td>
                        <span
                          className={`badge-pill ${
                            item.status === 'Selesai' || item.status === 'Disetujui'
                              ? 'badge-success'
                              : 'badge-warning'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {item.status !== 'Selesai' ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setReturnTarget(item)}
                              >
                                Kembali ke Kantor
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => { setEditingItem(item); setShowForm(true); }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setDeleteTarget(item)}
                              >
                                Hapus
                              </button>
                            </>
                          ) : item.fotoKembali ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setPhotoPreview({ src: item.fotoKembali, title: 'Foto Kembali ke Kantor' })}
                            >
                              Bukti Kembali
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tercatat</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      <FormModal
        open={showForm}
        onClose={() => { setShowForm(false); setEditingItem(null); }}
        onSubmit={data => handleSaveMovement(activeTab === 'izin' ? 'izin_keluar' : 'kunjungan_kerja', data)}
        title={editingItem
          ? (activeTab === 'izin' ? 'Edit Izin Keluar' : 'Edit Kunjungan Kerja')
          : (activeTab === 'izin' ? 'Ajukan Izin Keluar' : 'Tambah Kunjungan Kerja')}
        subtitle="Lengkapi formulir beserta estimasi waktu kembali"
        fields={activeTab === 'izin' ? fieldsIzin : fieldsKunjungan}
        cameraLabel={activeTab === 'izin' ? 'Foto Bukti Izin Keluar' : 'Foto Lokasi Kunjungan'}
        submitLabel={editingItem ? 'Simpan Perubahan' : 'Simpan Aktivitas'}
        initialData={editingItem}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Aktivitas?"
        message="Apakah Anda yakin ingin menghapus data pergerakan ini?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMovement}
      />

      <ReturnModal
        target={returnTarget}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleConfirmReturn}
      />

      {photoPreview && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setPhotoPreview(null)}>
          <div className="modal-box">
            <button type="button" className="modal-close" onClick={() => setPhotoPreview(null)}>✕</button>
            <h3 className="modal-title">{photoPreview.title}</h3>
            <img src={photoPreview.src} alt={photoPreview.title} className="preview-img" style={{ marginTop: 12 }} />
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setPhotoPreview(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
