import { useState, useRef, useEffect, useCallback, useMemo } from 'react';

const DUMMY_IZIN = [
  {
    id: 1,
    tanggal: '2026-11-24',
    jam: '11:00–14:00',
    kembali: '13:55',
    alasan: 'Urusan keluarga',
    status: 'Selesai',
    foto: null,
    fotoKembali: null,
  },
  {
    id: 2,
    tanggal: '2026-11-28',
    jam: '13:00–15:30',
    kembali: '—',
    alasan: 'Keperluan administrasi bank',
    status: 'Di Luar Kantor',
    foto: null,
    fotoKembali: null,
  },
];

const DUMMY_KUNJUNGAN = [
  {
    id: 1,
    tanggal: '2026-11-25',
    tujuan: 'Klien A — Sudirman',
    masuk: '09:30',
    keluar: '12:00',
    status: 'Selesai',
    foto: null,
    fotoKembali: null,
  },
  {
    id: 2,
    tanggal: '2026-11-28',
    tujuan: 'Klien B — Kuningan',
    masuk: '10:15',
    keluar: '—',
    status: 'Berlangsung',
    foto: null,
    fotoKembali: null,
  },
];

function formatTanggal(str) {
  if (!str) return '—';
  return new Date(`${str}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function nowTimeHHMM() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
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

  const retake = () => {
    setCaptured(null);
    startCamera();
  };

  const confirm = () => {
    if (!captured) return;
    onCapture(captured);
    onClose();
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
                <p>Menyiapkan kamera...</p>
              </div>
            )}
            {cameraActive && <div className="camera-frame" />}
          </div>
        )}

        {cameraActive && (
          <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setFlipHorizontal(v => !v)}
            >
              {flipHorizontal ? 'Orientasi: Dibalik' : 'Normal (Non-Mirror)'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={capture}
            >
              Ambil Foto
            </button>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <button type="button" className="btn btn-primary" disabled={!captured} onClick={confirm}>
            Gunakan Foto Ini
          </button>
        </div>
      </div>
    </div>
  );
}

function FormModal({ open, onClose, onSubmit, title, subtitle, fields, cameraLabel, submitLabel }) {
  const [form, setForm] = useState({});
  const [foto, setFoto] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({});
      setFoto(null);
    }
  }, [open]);

  if (!open) return null;

  const handleChange = (name, value) => {
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = e => {
    e.preventDefault();
    for (const field of fields) {
      if (field.required && !form[field.name]) {
        alert(`${field.label} wajib diisi.`);
        return;
      }
    }
    onSubmit({ ...form, foto });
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
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => setCameraOpen(true)}
                    >
                      Ambil Ulang
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setFoto(null)}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: '100%' }}
                  onClick={() => setCameraOpen(true)}
                >
                  Buka Kamera
                </button>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary">
                {submitLabel || 'Simpan'}
              </button>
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
  const [izin, setIzin] = useState(DUMMY_IZIN);
  const [kunjungan, setKunjungan] = useState(DUMMY_KUNJUNGAN);
  const [showForm, setShowForm] = useState(false);
  const [returnTarget, setReturnTarget] = useState(null); // { type: 'izin'|'kunjungan', id }
  const [photoPreview, setPhotoPreview] = useState(null);

  const summary = useMemo(() => {
    const aktifIzin = izin.filter(i => i.status !== 'Selesai').length;
    const aktifKunjungan = kunjungan.filter(k => k.status !== 'Selesai').length;
    const selesai =
      izin.filter(i => i.status === 'Selesai').length +
      kunjungan.filter(k => k.status === 'Selesai').length;
    return {
      totalIzin: izin.length,
      totalKunjungan: kunjungan.length,
      sedangDiluar: aktifIzin + aktifKunjungan,
      selesai,
    };
  }, [izin, kunjungan]);

  const handleAddIzin = data => {
    setIzin(prev => [
      {
        id: Date.now(),
        tanggal: data.tanggal,
        jam: `${data.jamMulai}–${data.jamSelesai}`,
        kembali: '—',
        alasan: data.alasan,
        status: 'Di Luar Kantor',
        foto: data.foto,
        fotoKembali: null,
      },
      ...prev,
    ]);
  };

  const handleAddKunjungan = data => {
    setKunjungan(prev => [
      {
        id: Date.now(),
        tanggal: data.tanggal,
        tujuan: data.tujuan,
        masuk: data.jamMasuk,
        keluar: '—',
        status: 'Berlangsung',
        foto: data.foto,
        fotoKembali: null,
      },
      ...prev,
    ]);
  };

  const handleConfirmReturn = (fotoKembali) => {
    if (!returnTarget) return;
    const jamKembali = nowTimeHHMM();
    if (returnTarget.type === 'izin') {
      setIzin(prev =>
        prev.map(item =>
          item.id === returnTarget.id
            ? { ...item, kembali: jamKembali, status: 'Selesai', fotoKembali }
            : item
        )
      );
    } else {
      setKunjungan(prev =>
        prev.map(item =>
          item.id === returnTarget.id
            ? { ...item, keluar: jamKembali, status: 'Selesai', fotoKembali }
            : item
        )
      );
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
    { name: 'jamMasuk', label: 'Jam Berangkat', type: 'time', required: true },
  ];

  return (
    <div className="page-body laporan-page">
      {/* Top Header Card */}
      <div className="laporan-top-card card">
        <div className="laporan-top-left">
          <div className="laporan-title-row">
            <h2>Pergerakan Harian</h2>
            <span className="badge-pill badge-primary">Izin Keluar &amp; Kunjungan</span>
          </div>
          <p className="laporan-subtitle">
            Catat aktivitas izin keluar, kunjungan kerja, serta bukti foto saat <strong>Kembali ke Kantor</strong> dengan jam kembali otomatis.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-lg" onClick={() => setShowForm(true)}>
          + {activeTab === 'izin' ? 'Ajukan Izin Keluar' : 'Tambah Kunjungan'}
        </button>
      </div>

      {/* Summary Strip */}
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

      {/* Tabs */}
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

      {/* Table Card */}
      {activeTab === 'izin' ? (
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Riwayat Izin Keluar</h3>
              <p className="card-subtitle">Klik &ldquo;Kembali ke Kantor&rdquo; setelah selesai beraktivitas di luar</p>
            </div>
            <span className="badge-pill badge-muted">{izin.length} Catatan</span>
          </div>
          <div className="card-body">
            <div className="data-table-wrap">
              {izin.length === 0 ? (
                <div className="empty-state">
                  <p>Belum ada data izin keluar.</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bukti</th>
                      <th>Tanggal</th>
                      <th>Jam</th>
                      <th>Kembali</th>
                      <th>Alasan</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {izin.map(item => (
                      <tr key={item.id}>
                        <td>
                          {item.foto ? (
                            <button
                              type="button"
                              className="pgj-doc-chip"
                              onClick={() => setPhotoPreview({ src: item.foto, title: 'Foto Izin Keluar' })}
                            >
                              Lihat Foto
                            </button>
                          ) : (
                            <div className="td-photo-placeholder">—</div>
                          )}
                        </td>
                        <td>{formatTanggal(item.tanggal)}</td>
                        <td>{item.jam}</td>
                        <td><strong>{item.kembali}</strong></td>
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
                          {item.status !== 'Selesai' ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setReturnTarget({ type: 'izin', id: item.id })}
                            >
                              Kembali ke Kantor
                            </button>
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Riwayat Kunjungan Kerja</h3>
              <p className="card-subtitle">Pantau lokasi tujuan dan pencatatan jam kembali ke kantor</p>
            </div>
            <span className="badge-pill badge-muted">{kunjungan.length} Catatan</span>
          </div>
          <div className="card-body">
            <div className="data-table-wrap">
              {kunjungan.length === 0 ? (
                <div className="empty-state">
                  <p>Belum ada data kunjungan kerja.</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bukti</th>
                      <th>Tanggal</th>
                      <th>Tujuan</th>
                      <th>Berangkat</th>
                      <th>Kembali</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kunjungan.map(item => (
                      <tr key={item.id}>
                        <td>
                          {item.foto ? (
                            <button
                              type="button"
                              className="pgj-doc-chip"
                              onClick={() => setPhotoPreview({ src: item.foto, title: 'Foto Kunjungan Kerja' })}
                            >
                              Lihat Foto
                            </button>
                          ) : (
                            <div className="td-photo-placeholder">—</div>
                          )}
                        </td>
                        <td>{formatTanggal(item.tanggal)}</td>
                        <td style={{ maxWidth: 220 }}>{item.tujuan}</td>
                        <td>{item.masuk}</td>
                        <td><strong>{item.keluar}</strong></td>
                        <td>
                          <span
                            className={`badge-pill ${
                              item.status === 'Selesai' ? 'badge-success' : 'badge-info'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td>
                          {item.status !== 'Selesai' ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setReturnTarget({ type: 'kunjungan', id: item.id })}
                            >
                              Kembali ke Kantor
                            </button>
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Form Modal for Izin / Kunjungan */}
      <FormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={activeTab === 'izin' ? handleAddIzin : handleAddKunjungan}
        title={activeTab === 'izin' ? 'Ajukan Izin Keluar' : 'Tambah Kunjungan Kerja'}
        subtitle="Lengkapi formulir dan ambil foto bukti melalui kamera"
        fields={activeTab === 'izin' ? fieldsIzin : fieldsKunjungan}
        cameraLabel={activeTab === 'izin' ? 'Foto Bukti Izin Keluar' : 'Foto Lokasi Kunjungan'}
        submitLabel="Simpan Aktivitas"
      />

      {/* Camera Modal for "Kembali ke Kantor" */}
      <CameraModal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        onCapture={handleConfirmReturn}
        title="Kembali ke Kantor (Jam Tercatat Otomatis)"
      />

      {/* Photo Preview Modal */}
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
