import { useEffect, useMemo, useState } from 'react';
import ConfirmModal from './ConfirmModal';

const STORAGE_KEY = 'sihadir_laporan_harian_v1';
export function cekRealisasiHarian(tanggal) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const tasks = raw ? JSON.parse(raw) : [];

    const rencanaHariIni = tasks.filter(
      t =>
        t.date === tanggal &&
        (t.source === 'rencana' || t.source === 'lanjutan')
    );

    if (rencanaHariIni.length === 0) {
      return {
        bolehAbsenPulang: false,
        pesan: 'Belum ada rencana kegiatan hari ini.',
      };
    }

    const belumDiisi = rencanaHariIni.filter(
      t => !String(t.progressNote || '').trim()
    );

    return {
      bolehAbsenPulang: belumDiisi.length === 0,
      pesan:
        belumDiisi.length > 0
          ? `Masih ada ${belumDiisi.length} kegiatan yang belum diisi realisasinya.`
          : '',
    };
  } catch {
    return {
      bolehAbsenPulang: false,
      pesan: 'Gagal memeriksa realisasi kegiatan.',
    };
  }
}

const STATUS_OPTIONS = ['Belum Selesai', 'Dalam Proses', 'Selesai'];

function toISODate(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${dy}`;
}

function addDaysISO(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

function formatTanggalID(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatShortDateID(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getStatusBadgeClass(status) {
  if (status === 'Selesai') return 'badge-success';
  if (status === 'Dalam Proses') return 'badge-info';
  return 'badge-warning';
}

function createSeedTasks(todayISO) {
  const yesterdayISO = addDaysISO(todayISO, -1);
  return [
    {
      id: 'seed-y1',
      date: yesterdayISO,
      title: 'Integrasi API validasi lokasi radius 50m WFO',
      description: 'Menyambungkan koordinat kantor dari master data untuk cek radius presensi.',
      source: 'rencana',
      status: 'Selesai',
      progressNote: 'Validasi radius Haversine selesai diuji pada mode WFO dan WFA.',
      history: [],
      forwardedToDates: [],
    },
    {
      id: 'seed-y2',
      date: yesterdayISO,
      title: 'Perapihan komponen modal kamera & watermark foto',
      description: 'Menambahkan timestamp dan koordinat otomatis pada foto bukti kehadiran.',
      source: 'rencana',
      status: 'Dalam Proses',
      progressNote: 'Canvas watermark sudah jalan di Absensi, masih perlu penyesuaian posisi teks di layar mobile.',
      history: [],
      forwardedToDates: [],
    },
    {
      id: 'seed-y3',
      date: yesterdayISO,
      title: 'Penyusunan dokumen API endpoint pengajuan cuti',
      description: 'Merapikan skema request/response dan validasi kuota cuti tahunan.',
      source: 'tambahan',
      status: 'Belum Selesai',
      progressNote: 'Baru menyelesaikan daftar field input dan status persetujuan Pimpinan.',
      history: [],
      forwardedToDates: [],
    },
    {
      id: 'seed-t1',
      date: todayISO,
      title: 'Finalisasi halaman Evaluasi Saya & Laporan Harian',
      description: 'Membangun tampilan read-only evaluasi kinerja serta modul rencana dan realisasi harian.',
      source: 'rencana',
      status: 'Dalam Proses',
      progressNote: 'Struktur komponen dan alur keterhubungan rencana ke realisasi sedang diuji.',
      history: [],
      forwardedToDates: [],
    },
    {
      id: 'seed-t2',
      date: todayISO,
      title: 'Pengecekan responsivitas sidebar pada tampilan mobile',
      description: 'Memastikan drawer menu dan badge status tampil rapi di ukuran layar kecil.',
      source: 'rencana',
      status: 'Selesai',
      progressNote: 'Sudah dicek di breakpoint 768px dan 480px, drawer berjalan normal.',
      history: [],
      forwardedToDates: [],
    },
    {
      id: 'seed-t3',
      date: todayISO,
      title: 'Sinkronisasi data profil divisi dan jabatan karyawan',
      description: 'Memastikan pembaruan nama, divisi, jabatan, dan foto profil langsung ter-update.',
      source: 'rencana',
      status: 'Belum Selesai',
      progressNote: 'Form profil sudah dibuat, menunggu pengujian simpan foto dan validasi password.',
      history: [],
      forwardedToDates: [],
    },
  ];
}

function loadInitialTasks(todayISO) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore invalid localStorage
  }
  return createSeedTasks(todayISO);
}

export default function LaporanHarian() {
  const [todayISO] = useState(() => toISODate(new Date()));
  const yesterdayISO = useMemo(() => addDaysISO(todayISO, -1), [todayISO]);
  const tomorrowISO = useMemo(() => addDaysISO(todayISO, 1), [todayISO]);

  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [activeTab, setActiveTab] = useState('rencana'); // 'rencana' | 'realisasi'
  const [tasks, setTasks] = useState(() => loadInitialTasks(todayISO));

  // Add Plan form state (supports multiple activity rows in one go)
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planRows, setPlanRows] = useState([{ key: 1, title: '', description: '' }]);

  // Add Extra Activity form state (from Realisasi tab)
  const [showExtraForm, setShowExtraForm] = useState(false);
  const [extraForm, setExtraForm] = useState({
    title: '',
    description: '',
    status: 'Dalam Proses',
    progressNote: '',
  });

  // Carry-over checkbox selection on the selected date's Rencana Kegiatan
  const [selectedCarryIds, setSelectedCarryIds] = useState([]);
  const [bannerMsg, setBannerMsg] = useState('');
  const [detailTask, setDetailTask] = useState(null);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState(null);
  const [dirtyIds, setDirtyIds] = useState([]);
  const [savedTimes, setSavedTimes] = useState({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota errors
    }
  }, [tasks]);

  const prevDateISO = useMemo(() => addDaysISO(selectedDate, -1), [selectedDate]);

  // All tasks on selectedDate:
  // - Rencana tab displays planned tasks (source === 'rencana' | 'lanjutan')
  // - Realisasi tab displays ALL tasks on selectedDate (planned + extra 'tambahan')
  const dayTasks = useMemo(
    () => tasks.filter(t => t.date === selectedDate),
    [tasks, selectedDate]
  );

  const plannedTasks = useMemo(
    () => dayTasks.filter(t => t.source === 'rencana' || t.source === 'lanjutan'),
    [dayTasks]
  );

  // Unfinished tasks from the previous day (Belum Selesai / Dalam Proses) not yet forwarded to selectedDate
  const carryOverCandidates = useMemo(
    () =>
      tasks.filter(
        t =>
          t.date === prevDateISO &&
          (t.status === 'Belum Selesai' || t.status === 'Dalam Proses') &&
          !(t.forwardedToDates || []).includes(selectedDate)
      ),
    [tasks, prevDateISO, selectedDate]
  );

  // Summary counts for selectedDate
  const summary = useMemo(() => {
    const total = dayTasks.length;
    const selesai = dayTasks.filter(t => t.status === 'Selesai').length;
    const proses = dayTasks.filter(t => t.status === 'Dalam Proses').length;
    const belum = dayTasks.filter(t => t.status === 'Belum Selesai').length;
    return { total, selesai, proses, belum };
  }, [dayTasks]);

  const showFeedback = (text) => {
    setBannerMsg(text);
    setTimeout(() => setBannerMsg(''), 3500);
  };

  const handleDateChange = (newDate) => {
    if (!newDate) return;
    setSelectedDate(newDate);
    setSelectedCarryIds([]);
    setBannerMsg('');
  };

  const addPlanRow = () => {
    setPlanRows(prev => [...prev, { key: Date.now() + Math.random(), title: '', description: '' }]);
  };

  const updatePlanRow = (key, field, value) => {
    setPlanRows(prev => prev.map(r => (r.key === key ? { ...r, [field]: value } : r)));
  };

  const removePlanRow = (key) => {
    setPlanRows(prev => (prev.length > 1 ? prev.filter(r => r.key !== key) : prev));
  };

  const handleAddPlan = (e) => {
    e.preventDefault();
    const validRows = planRows.filter(r => r.title.trim());
    if (validRows.length === 0) return;

    const newTasks = validRows.map((r, idx) => ({
      id: `task-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      date: selectedDate,
      title: r.title.trim(),
      description: r.description.trim(),
      source: 'rencana',
      status: 'Belum Selesai',
      progressNote: '',
      history: [],
      forwardedToDates: [],
    }));

    setTasks(prev => [...prev, ...newTasks]);
    setPlanRows([{ key: Date.now(), title: '', description: '' }]);
    setShowPlanForm(false);
    showFeedback(
      `${newTasks.length} rencana kegiatan ditambahkan dan otomatis terhubung ke Realisasi Kegiatan.`
    );
  };

  const handleAddExtra = (e) => {
    e.preventDefault();
    if (!extraForm.title.trim()) return;
    const newTask = {
      id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: selectedDate,
      title: extraForm.title.trim(),
      description: extraForm.description.trim(),
      source: 'tambahan',
      status: extraForm.status,
      progressNote: extraForm.progressNote.trim(),
      history: [],
      forwardedToDates: [],
    };
    setTasks(prev => [...prev, newTask]);
    setExtraForm({ title: '', description: '', status: 'Dalam Proses', progressNote: '' });
    setShowExtraForm(false);
    showFeedback('Kegiatan tambahan berhasil disimpan ke data Laporan Harian.');
  };

  const updateTaskField = (id, field, value) => {
    setTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, [field]: value } : t))
    );
    setDirtyIds(prev => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleSaveRealisasiItem = (task) => {
    const timeLabel = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota errors
    }
    setDirtyIds(prev => prev.filter(x => x !== task.id));
    setSavedTimes(prev => ({ ...prev, [task.id]: timeLabel }));
    showFeedback(`Realisasi "${task.title}" berhasil disimpan (${timeLabel} WIB).`);
  };

  const handleSaveAllRealisasi = () => {
    const timeLabel = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota errors
    }
    const dayIds = dayTasks.map(t => t.id);
    setDirtyIds(prev => prev.filter(id => !dayIds.includes(id)));
    setSavedTimes(prev => {
      const next = { ...prev };
      dayIds.forEach(id => {
        next[id] = timeLabel;
      });
      return next;
    });
    showFeedback(`Seluruh realisasi kegiatan (${dayTasks.length} kegiatan) berhasil disimpan.`);
  };

  const deleteTask = (id) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const toggleCarrySelect = (id) => {
    setSelectedCarryIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleConfirmCarryOver = () => {
    if (selectedCarryIds.length === 0) return;

    const toForward = carryOverCandidates.filter(c => selectedCarryIds.includes(c.id));
    if (toForward.length === 0) return;

    const clonedTasks = toForward.map(src => {
      const prevHistory = Array.isArray(src.history) ? src.history : [];
      const snapshot = {
        date: src.date,
        title: src.title,
        status: src.status,
        progressNote: src.progressNote || 'Belum ada catatan perkembangan.',
      };
      return {
        id: `carry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: selectedDate,
        title: src.title,
        description: src.description,
        source: 'lanjutan',
        status: src.status === 'Dalam Proses' ? 'Dalam Proses' : 'Belum Selesai',
        progressNote: '',
        carriedFromId: src.id,
        carriedFromDate: src.date,
        history: [...prevHistory, snapshot],
        forwardedToDates: [],
      };
    });

    setTasks(prev => {
      const updated = prev.map(t =>
        selectedCarryIds.includes(t.id)
          ? { ...t, forwardedToDates: [...(t.forwardedToDates || []), selectedDate] }
          : t
      );
      return [...updated, ...clonedTasks];
    });

    setSelectedCarryIds([]);
    showFeedback(`${clonedTasks.length} kegiatan berhasil diteruskan ke Rencana Kegiatan ${formatShortDateID(selectedDate)} beserta riwayat sebelumnya.`);
  };

  const unfinishedTodayCount = summary.proses + summary.belum;
  const confirmButtonLabel =
    selectedDate === tomorrowISO
      ? 'Tambahkan ke Rencana Besok'
      : `Tambahkan ke Rencana (${formatShortDateID(selectedDate)})`;

  return (
    <div className="page-body laporan-page">
      {/* Top Header + Date Switcher */}
      <div className="laporan-top-card card">
        <div className="laporan-top-left">
          <div className="laporan-title-row">
            <h2>Laporan Harian</h2>
          </div>
          <p className="laporan-subtitle">
            Susun <strong>Rencana Kegiatan</strong> di awal hari dan laporkan progresnya pada <strong>Realisasi Kegiatan</strong> — keduanya terhubung otomatis untuk tanggal yang sama.
          </p>
        </div>

        <div className="laporan-date-controls">
          <div className="laporan-quick-dates" role="group" aria-label="Pilih tanggal cepat">
            {[
              { iso: yesterdayISO, label: 'Kemarin' },
              { iso: todayISO, label: 'Hari Ini' },
              { iso: tomorrowISO, label: 'Besok' },
            ].map(item => (
              <button
                key={item.iso}
                type="button"
                className={`filter-chip ${selectedDate === item.iso ? 'active' : ''}`}
                onClick={() => handleDateChange(item.iso)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input
            type="date"
            className="laporan-date-input"
            value={selectedDate}
            onChange={e => handleDateChange(e.target.value)}
            aria-label="Pilih tanggal laporan"
          />
        </div>
      </div>

      {/* Summary Strip */}
      <div className="laporan-summary-strip">
        <div className="laporan-sum-pill lavender">
          <span className="num">{summary.total}</span>
          <span className="lbl">Total Kegiatan</span>
        </div>
        <div className="laporan-sum-pill mint">
          <span className="num">{summary.selesai}</span>
          <span className="lbl">Selesai</span>
        </div>
        <div className="laporan-sum-pill sky">
          <span className="num">{summary.proses}</span>
          <span className="lbl">Dalam Proses</span>
        </div>
        <div className="laporan-sum-pill peach">
          <span className="num">{summary.belum}</span>
          <span className="lbl">Belum Selesai</span>
        </div>
      </div>

      {/* Section Switcher + Active Date Badge */}
      <div className="laporan-toolbar">
        <div className="dm-tabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`dm-tab ${activeTab === 'rencana' ? 'active' : ''}`}
            onClick={() => setActiveTab('rencana')}
          >
            Rencana Kegiatan ({plannedTasks.length})
          </button>
          <button
            type="button"
            className={`dm-tab ${activeTab === 'realisasi' ? 'active' : ''}`}
            onClick={() => setActiveTab('realisasi')}
          >
            Realisasi Kegiatan ({dayTasks.length})
          </button>
        </div>

        <div className="laporan-active-date">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <path d="M8 2v4M16 2v4M3 10h18" />
          </svg>
          <span>{formatTanggalID(selectedDate)}</span>
        </div>
      </div>

      {bannerMsg && (
        <div className="laporan-feedback" role="status">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* ===================== TAB A: RENCANA KEGIATAN ===================== */}
      {activeTab === 'rencana' && (
        <div className="laporan-stack">
          {/* Main Rencana Card (termasuk kegiatan lanjutan dari hari sebelumnya) */}
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Daftar Rencana Kegiatan</h3>
                <p className="card-subtitle">
                  Semua rencana yang disimpan otomatis tampil di tab Realisasi Kegiatan pada tanggal yang sama.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowPlanForm(v => !v)}
              >
                {showPlanForm ? 'Tutup Form' : '+ Tambah Rencana Kegiatan'}
              </button>
            </div>

            <div className="card-body">
              {showPlanForm && (
                <form onSubmit={handleAddPlan} className="laporan-inline-form">
                  <div className="laporan-form-head-row">
                    <div className="laporan-form-title" style={{ marginBottom: 0 }}>
                      Tambah Rencana Kegiatan ({planRows.length} kegiatan)
                    </div>
                  </div>

                  <div className="laporan-multi-rows">
                    {planRows.map((row, idx) => (
                      <div className="laporan-multi-row" key={row.key}>
                        <div className="laporan-multi-row-badge">#{idx + 1}</div>
                        <div className="laporan-form-grid" style={{ flex: 1 }}>
                          <div className="profile-form-group" style={{ marginBottom: 0 }}>
                            <label htmlFor={`plan-title-${row.key}`}>Nama / Judul Kegiatan *</label>
                            <input
                              id={`plan-title-${row.key}`}
                              className="profile-input"
                              type="text"
                              required
                              placeholder="Contoh: Review PR modul pengajuan cuti"
                              value={row.title}
                              onChange={e => updatePlanRow(row.key, 'title', e.target.value)}
                            />
                          </div>
                          <div className="profile-form-group" style={{ marginBottom: 0 }}>
                            <label htmlFor={`plan-desc-${row.key}`}>Deskripsi / Target Kegiatan</label>
                            <input
                              id={`plan-desc-${row.key}`}
                              className="profile-input"
                              type="text"
                              placeholder="Contoh: Pastikan validasi kuota sesuai"
                              value={row.description}
                              onChange={e => updatePlanRow(row.key, 'description', e.target.value)}
                            />
                          </div>
                        </div>
                        {planRows.length > 1 && (
                          <button
                            type="button"
                            className="laporan-del-btn"
                            style={{ marginTop: 22 }}
                            title="Hapus baris kegiatan"
                            aria-label="Hapus baris kegiatan"
                            onClick={() => removePlanRow(row.key)}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="laporan-form-actions-split">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={addPlanRow}
                    >
                      + Tambah Kegiatan
                    </button>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setShowPlanForm(false);
                          setPlanRows([{ key: Date.now(), title: '', description: '' }]);
                        }}
                      >
                        Batal
                      </button>
                      <button type="submit" className="btn btn-primary btn-sm">
                        Simpan {planRows.length > 1 ? `${planRows.length} Rencana` : 'Rencana'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Kegiatan Belum Selesai / Dalam Proses dari hari sebelumnya (tinggal ceklis di Rencana Kegiatan) */}
              {carryOverCandidates.length > 0 && (
                <div className="laporan-carry-card" style={{ borderRadius: 16, border: '1px solid #f6dcb8', marginBottom: 20 }}>
                  <div className="laporan-carry-head">
                    <div>
                      <span className="laporan-carry-pill">
                        Lanjutan dari {formatShortDateID(prevDateISO)}
                      </span>
                      <h3>Kegiatan Belum Selesai / Dalam Proses</h3>
                      <p>
                        Centang kegiatan yang ingin dilanjutkan ke rencana <strong>{formatShortDateID(selectedDate)}</strong>, lalu klik konfirmasi. Yang tidak dicentang tidak akan masuk otomatis.
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          setSelectedCarryIds(
                            selectedCarryIds.length === carryOverCandidates.length
                              ? []
                              : carryOverCandidates.map(c => c.id)
                          )
                        }
                      >
                        {selectedCarryIds.length === carryOverCandidates.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={selectedCarryIds.length === 0}
                        onClick={handleConfirmCarryOver}
                      >
                        {confirmButtonLabel} {selectedCarryIds.length > 0 ? `(${selectedCarryIds.length})` : ''}
                      </button>
                    </div>
                  </div>

                  <div className="laporan-carry-list">
                    {carryOverCandidates.map(item => {
                      const checked = selectedCarryIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`laporan-carry-item ${checked ? 'checked' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCarrySelect(item.id)}
                          />
                          <div className="laporan-carry-content">
                            <div className="laporan-carry-title-row">
                              <strong>{item.title}</strong>
                              <span className={`badge-pill ${getStatusBadgeClass(item.status)}`}>
                                {item.status}
                              </span>
                            </div>
                            {item.description && (
                              <div className="laporan-carry-desc">{item.description}</div>
                            )}
                            <div className="laporan-carry-note">
                              <strong>Progres terakhir ({formatShortDateID(item.date)}):</strong>{' '}
                              {item.progressNote || 'Belum ada catatan perkembangan.'}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {plannedTasks.length === 0 && carryOverCandidates.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="12" y1="18" x2="12" y2="12" />
                      <line x1="9" y1="15" x2="15" y2="15" />
                    </svg>
                  </div>
                  <p>Belum ada rencana kegiatan untuk tanggal ini.</p>
                </div>
              ) : plannedTasks.length > 0 ? (
                <div className="laporan-task-list">
                  {plannedTasks.map((t, idx) => (
                    <div className="laporan-task-card" key={t.id}>
                      <div className="laporan-task-top">
                        <div className="laporan-task-index">{idx + 1}</div>
                        <div className="laporan-task-main">
                          <div className="laporan-task-title-row">
                            <h4>{t.title}</h4>
                            <div className="laporan-badges">
                              {t.source === 'lanjutan' && (
                                <span className="badge-pill badge-primary">
                                  Lanjutan ({formatShortDateID(t.carriedFromDate)})
                                </span>
                              )}
                              <span className={`badge-pill ${getStatusBadgeClass(t.status)}`}>
                                {t.status}
                              </span>
                            </div>
                          </div>
                          {t.description && (
                            <p className="laporan-task-desc">{t.description}</p>
                          )}

                          {/* Previous-day history preserved */}
                          {t.history?.length > 0 && (
                            <div className="laporan-history-box">
                              <div className="laporan-history-head">Riwayat Sebelumnya</div>
                              {t.history.map((h, i) => (
                                <div className="laporan-history-entry" key={i}>
                                  <span className="hist-date">{formatShortDateID(h.date)}</span>
                                  <span className={`badge-pill ${getStatusBadgeClass(h.status)}`}>{h.status}</span>
                                  <span className="hist-note">{h.progressNote}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="laporan-task-side-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setDetailTask(t)}
                          >
                            Lihat Detail
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setActiveTab('realisasi')}
                          >
                            Isi Realisasi
                          </button>
                          <button
                            type="button"
                            className="laporan-del-btn"
                            title="Hapus rencana"
                            aria-label="Hapus rencana"
                            onClick={() => setConfirmDeleteTask(t)}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      )}

      {/* ===================== TAB B: REALISASI KEGIATAN ===================== */}
      {activeTab === 'realisasi' && (
        <div className="laporan-stack">
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Realisasi Kegiatan Harian</h3>
                <p className="card-subtitle">
                  Perbarui status pengerjaan serta catatan hasil/perkembangan untuk setiap kegiatan hari ini.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowExtraForm(v => !v)}
              >
                {showExtraForm ? 'Tutup Form' : '+ Tambah Kegiatan'}
              </button>
            </div>

            <div className="card-body">
              {showExtraForm && (
                <form onSubmit={handleAddExtra} className="laporan-inline-form">
                  <div className="laporan-form-title">Tambah Kegiatan Tambahan (Di Luar Rencana Awal)</div>
                  <div className="laporan-form-grid">
                    <div className="profile-form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="extra-title">Nama Kegiatan *</label>
                      <input
                        id="extra-title"
                        className="profile-input"
                        type="text"
                        required
                        placeholder="Contoh: Tangani bug login mendadak"
                        value={extraForm.title}
                        onChange={e => setExtraForm(f => ({ ...f, title: e.target.value }))}
                      />
                    </div>
                    <div className="profile-form-group" style={{ marginBottom: 0 }}>
                      <label htmlFor="extra-status">Status Awal</label>
                      <select
                        id="extra-status"
                        className="profile-input"
                        value={extraForm.status}
                        onChange={e => setExtraForm(f => ({ ...f, status: e.target.value }))}
                      >
                        {STATUS_OPTIONS.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="profile-form-group" style={{ marginBottom: 0, marginTop: 12 }}>
                    <label htmlFor="extra-note">Hasil / Perkembangan Kegiatan</label>
                    <textarea
                      id="extra-note"
                      className="profile-input"
                      rows={2}
                      placeholder="Jelaskan pekerjaan yang sudah dilakukan dan sampai mana progresnya..."
                      value={extraForm.progressNote}
                      onChange={e => setExtraForm(f => ({ ...f, progressNote: e.target.value }))}
                    />
                  </div>
                  <div className="laporan-form-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setShowExtraForm(false);
                        setExtraForm({ title: '', description: '', status: 'Dalam Proses', progressNote: '' });
                      }}
                    >
                      Batal
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Simpan Kegiatan
                    </button>
                  </div>
                </form>
              )}

              {dayTasks.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="3" />
                      <path d="M8 2v4M16 2v4M3 10h18" />
                    </svg>
                  </div>
                  <p>Belum ada kegiatan untuk dilaporkan pada tanggal ini. Buat di Rencana Kegiatan atau klik Tambah Kegiatan.</p>
                </div>
              ) : (
                <div className="laporan-realisasi-list">
                  {dayTasks.map((t, idx) => (
                    <div className="laporan-real-card" key={t.id}>
                      <div className="laporan-real-head">
                        <div className="laporan-real-title-block">
                          <span className="laporan-task-index">{idx + 1}</span>
                          <div>
                            <div className="laporan-task-title-row">
                              <h4>{t.title}</h4>
                              <span
                                className={`badge-pill ${
                                  t.source === 'tambahan'
                                    ? 'badge-info'
                                    : t.source === 'lanjutan'
                                      ? 'badge-primary'
                                      : 'badge-muted'
                                }`}
                              >
                                {t.source === 'tambahan'
                                  ? 'Kegiatan Tambahan'
                                  : t.source === 'lanjutan'
                                    ? `Lanjutan (${formatShortDateID(t.carriedFromDate)})`
                                    : 'Dari Rencana'}
                              </span>
                            </div>
                            {t.description && <p className="laporan-task-desc">{t.description}</p>}
                          </div>
                        </div>

                        <div className="laporan-status-control">
                          <label htmlFor={`status-${t.id}`}>Status</label>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <select
                              id={`status-${t.id}`}
                              className={`laporan-status-select ${getStatusBadgeClass(t.status)}`}
                              value={t.status}
                              onChange={e => updateTaskField(t.id, 'status', e.target.value)}
                            >
                              {STATUS_OPTIONS.map(opt => (
                                <option key={opt} value={opt}>{opt}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setDetailTask(t)}
                            >
                              Lihat Detail
                            </button>
                          </div>
                        </div>
                      </div>

                      {t.history?.length > 0 && (
                        <div className="laporan-history-box">
                          <div className="laporan-history-head">Riwayat Perkembangan Sebelumnya</div>
                          {t.history.map((h, i) => (
                            <div className="laporan-history-entry" key={i}>
                              <span className="hist-date">{formatShortDateID(h.date)}</span>
                              <span className={`badge-pill ${getStatusBadgeClass(h.status)}`}>{h.status}</span>
                              <span className="hist-note">{h.progressNote}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="laporan-progress-field">
                        <label htmlFor={`note-${t.id}`}>Hasil / Perkembangan Kegiatan</label>
                        <textarea
                          id={`note-${t.id}`}
                          className="profile-input"
                          rows={2}
                          placeholder="Tuliskan pekerjaan yang sudah dilakukan dan sampai tahap mana saat ini..."
                          value={t.progressNote}
                          onChange={e => updateTaskField(t.id, 'progressNote', e.target.value)}
                        />
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.78rem', color: dirtyIds.includes(t.id) ? 'var(--warning)' : 'var(--text-muted)', fontWeight: 600 }}>
                            {dirtyIds.includes(t.id)
                              ? 'Perubahan belum disimpan'
                              : savedTimes[t.id]
                                ? `Tersimpan pukul ${savedTimes[t.id]} WIB`
                                : 'Tersimpan di laporan harian'}
                          </span>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveRealisasiItem(t)}
                          >
                            Simpan
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleSaveAllRealisasi}
                    >
                      Simpan Semua Realisasi
                    </button>
                  </div>
                </div>
              )}

              {/* Prompt to review next-day carry over if unfinished tasks exist */}
              {unfinishedTodayCount > 0 && (
                <div className="laporan-nextday-callout">
                  <div>
                    <strong>{unfinishedTodayCount} kegiatan belum berstatus Selesai</strong>
                    <p>
                      Kegiatan berstatus <em>Belum Selesai</em> atau <em>Dalam Proses</em> dapat dipilih untuk dilanjutkan pada Rencana Kegiatan hari berikutnya ({formatShortDateID(addDaysISO(selectedDate, 1))}).
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      handleDateChange(addDaysISO(selectedDate, 1));
                      setActiveTab('rencana');
                    }}
                  >
                    Tinjau Rencana Besok →
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Detail Kegiatan Modal */}
      {detailTask && (
        <div
          className="modal-overlay"
          onClick={e => e.target === e.currentTarget && setDetailTask(null)}
        >
          <div className="modal-box">
            <button type="button" className="modal-close" onClick={() => setDetailTask(null)}>
              ✕
            </button>
            <h3 className="modal-title">Detail Kegiatan</h3>
            <p className="modal-subtitle">{formatTanggalID(detailTask.date)}</p>

            <div className="today-info-list">
              {[
                ['Judul Kegiatan', detailTask.title],
                [
                  'Sumber',
                  detailTask.source === 'tambahan'
                    ? 'Kegiatan Tambahan (Realisasi)'
                    : detailTask.source === 'lanjutan'
                      ? `Lanjutan dari ${formatShortDateID(detailTask.carriedFromDate)}`
                      : 'Rencana Kegiatan',
                ],
                ['Status', detailTask.status],
                ['Deskripsi / Target', detailTask.description || '—'],
                ['Hasil / Perkembangan', detailTask.progressNote || 'Belum ada catatan perkembangan.'],
              ].map(([lbl, val]) => (
                <div className="today-info-row" key={lbl} style={{ padding: '10px 0', alignItems: 'flex-start', gap: 14 }}>
                  <span className="today-info-label" style={{ flexShrink: 0 }}>{lbl}</span>
                  <span className="today-info-val" style={{ textAlign: 'right' }}>{val}</span>
                </div>
              ))}
            </div>

            {detailTask.history?.length > 0 && (
              <div className="laporan-history-box" style={{ marginTop: 14 }}>
                <div className="laporan-history-head">Riwayat Sebelumnya</div>
                {detailTask.history.map((h, i) => (
                  <div className="laporan-history-entry" key={i}>
                    <span className="hist-date">{formatShortDateID(h.date)}</span>
                    <span className={`badge-pill ${getStatusBadgeClass(h.status)}`}>{h.status}</span>
                    <span className="hist-note">{h.progressNote}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setDetailTask(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteTask)}
        title="Hapus Rencana Kegiatan?"
        message={
          confirmDeleteTask
            ? `Apakah Anda yakin ingin menghapus kegiatan "${confirmDeleteTask.title}"? Data yang dihapus tidak dapat dikembalikan.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        danger
        onCancel={() => setConfirmDeleteTask(null)}
        onConfirm={() => {
          if (confirmDeleteTask) {
            deleteTask(confirmDeleteTask.id);
            showFeedback(`Kegiatan "${confirmDeleteTask.title}" berhasil dihapus.`);
          }
          setConfirmDeleteTask(null);
        }}
      />
    </div>
  );
}
