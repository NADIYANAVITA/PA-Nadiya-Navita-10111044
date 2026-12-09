import { useEffect, useState } from 'react';
import { fetchDashboardApi } from './services/api';

const ATTEND_STATS = [
  { day: 'Sen', hadir: 85 },
  { day: 'Sel', hadir: 90 },
  { day: 'Rab', hadir: 78 },
  { day: 'Kam', hadir: 88 },
  { day: 'Jum', hadir: 94 },
];

const ACTIVITIES = [
  {
    tone: 'mint',
    text: 'Anda absen masuk pukul 08:12 WIB',
    time: 'Hari ini, 08:12',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
  },
  {
    tone: 'sky',
    text: 'Pengajuan cuti disetujui oleh HRD',
    time: 'Kemarin, 14:30',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
      </svg>
    ),
  },
  {
    tone: 'lavender',
    text: 'Kunjungan kerja ke Klien A dicatat',
    time: 'Senin, 09:45',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
  {
    tone: 'pink',
    text: 'Izin keluar diajukan 1 hari lalu',
    time: 'Minggu lalu',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
];

const PENGAJUAN = [
  {
    tone: 'peach',
    title: 'Cuti Tahunan',
    date: '2–4 Desember 2026',
    status: 'Menunggu',
    cls: 'badge-warning',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    tone: 'sky',
    title: 'Izin Sakit',
    date: '10 November 2026',
    status: 'Disetujui',
    cls: 'badge-success',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
    ),
  },
  {
    tone: 'lavender',
    title: 'Izin Keluar',
    date: '8 November 2026',
    status: 'Disetujui',
    cls: 'badge-success',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
];

const TODAY = new Date().toLocaleDateString('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

function getTodayKey() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

function readTodayAttendance() {
  try {
    const val = JSON.parse(localStorage.getItem('attendanceToday') || 'null');
    return val?.tanggal === getTodayKey() ? val : null;
  } catch {
    return null;
  }
}

function readTodayPlanCount() {
  try {
    const tasks = JSON.parse(localStorage.getItem('sihadir_laporan_harian_v1') || '[]');
    if (!Array.isArray(tasks)) return 0;
    const today = getTodayKey();
    return tasks.filter(t => t.date === today && (t.source === 'rencana' || t.source === 'lanjutan')).length;
  } catch {
    return 0;
  }
}

export default function Dashboard({ profile, onAbsen, onNavigate }) {
  const [todayAtt, setTodayAtt] = useState(readTodayAttendance);
  const [todayPlans] = useState(readTodayPlanCount);
  const [dashStats, setDashStats] = useState(null);
  const [weeklyStats, setWeeklyStats] = useState(ATTEND_STATS);
  const [liveActivities, setLiveActivities] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchDashboardApi(profile)
      .then(data => {
        if (cancelled) return;
        if (data.today !== undefined) {
          setTodayAtt(data.today);
          if (data.today) {
            localStorage.setItem('attendanceToday', JSON.stringify(data.today));
          } else {
            localStorage.removeItem('attendanceToday');
          }
        }
        if (data.stats) setDashStats(data.stats);
        if (Array.isArray(data.weekly_stats) && data.weekly_stats.length > 0) {
          setWeeklyStats(data.weekly_stats);
        }
        if (Array.isArray(data.activities) && data.activities.length > 0) {
          setLiveActivities(data.activities);
        }
      })
      .catch(() => {
        // Offline fallback keeps localStorage state
      });
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const sudahAbsen = Boolean(todayAtt?.masuk);
  const sudahPulang = Boolean(todayAtt?.masuk && todayAtt?.keluar);

  const handlePrimaryAction = () => {
    if (!sudahAbsen) {
      onAbsen?.();
    } else {
      onNavigate?.('Laporan Harian');
    }
  };

  const firstName = profile?.name?.split(' ')[0] ?? 'Pengguna';
  const maxH = Math.max(...weeklyStats.map(d => d.hadir));

  const statCards = [
    {
      tone: 'sky',
      val: String(dashStats?.hadir_bulan_ini ?? 22),
      label: 'Hari Hadir Bulan Ini',
      chip: '+2 hari',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <path d="M8 2v4M16 2v4M3 10h18" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      ),
    },
    {
      tone: 'mint',
      val: String(dashStats?.sisa_cuti ?? 8),
      label: 'Sisa Cuti Tahunan',
      chip: 'dari 12 hari',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ),
    },
    {
      tone: 'lavender',
      val: String(dashStats?.pengajuan_aktif ?? 3),
      label: 'Pengajuan Aktif',
      chip: '1 menunggu',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      ),
    },
    {
      tone: 'pink',
      val: String(dashStats?.pergerakan_bulan_ini ?? 5),
      label: 'Pergerakan Bulan Ini',
      chip: 'Izin & Kunjungan',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      ),
    },
  ];

  return (
    <div className="page-body">
      {/* Welcome Banner */}
      <div className="dash-welcome">
        <div className="dash-welcome-text">
          <span className={`dash-status-pill ${sudahAbsen ? 'done' : 'pending'}`}>
            <span className="dash-status-dot" />
            {sudahPulang
              ? `Sudah Absen Lengkap (${todayAtt.masuk} – ${todayAtt.keluar})`
              : sudahAbsen
                ? `Sudah Absen Masuk · ${todayAtt.masuk} WIB`
                : 'Belum Absen Hari Ini'}
          </span>
          <h2>Halo, {firstName}!</h2>
          <p>
            {TODAY} · {profile?.jabatan || profile?.role || 'Karyawan'} ({profile?.divisi ?? 'Tim'})
          </p>
        </div>

        <button
          className="dash-welcome-btn"
          onClick={handlePrimaryAction}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {sudahAbsen ? (
              <>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </>
            ) : (
              <>
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </>
            )}
          </svg>
          <span>
            {!sudahAbsen
              ? 'Absen Sekarang'
              : todayPlans > 0
                ? 'Buka Laporan Harian'
                : 'Isi Rencana Kegiatan'}
          </span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="stat-cards">
        {statCards.map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-head">
              <div className={`stat-icon ${s.tone}`}>{s.icon}</div>
              <span className={`stat-chip ${s.tone}`}>{s.chip}</span>
            </div>
            <div className="stat-body">
              <div className="stat-value">{s.val}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 1 */}
      <div className="dash-row">
        {/* Kehadiran Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Kehadiran Minggu Ini</h3>
              <p className="card-subtitle">Persentase kehadiran harian tim</p>
            </div>
            <span className="badge-pill badge-primary">Nov 2026</span>
          </div>
          <div className="card-body">
            <div className="attend-bars">
              {weeklyStats.map(d => (
                <div className="attend-bar-wrap" key={d.day}>
                  <span className="attend-bar-val">{d.hadir}%</span>
                  <div className="attend-bar-track">
                    <div
                      className="attend-bar hadir"
                      style={{ height: `${Math.round((d.hadir / maxH) * 100)}%` }}
                    />
                  </div>
                  <span className="attend-bar-label">{d.day}</span>
                </div>
              ))}
            </div>

            <div className="legend">
              {['hadir', 'izin', 'sakit', 'alpha'].map(k => (
                <div className="legend-item" key={k}>
                  <div className={`legend-dot ${k}`} />
                  <span>{k[0].toUpperCase() + k.slice(1)}</span>
                </div>
              ))}
            </div>

            {/* Summary row */}
            <div className="attend-summary-grid">
              {[
                { label: 'Hadir', val: String(dashStats?.hadir_bulan_ini ?? 22), tone: 'mint' },
                { label: 'Izin',  val: String(dashStats?.izin ?? 2),  tone: 'peach' },
                { label: 'Sakit', val: String(dashStats?.sakit ?? 1),  tone: 'sky' },
                { label: 'Alpha', val: String(dashStats?.alpha ?? 0),  tone: 'pink' },
              ].map(x => (
                <div key={x.label} className={`attend-sum-tile ${x.tone}`}>
                  <div className="attend-sum-val">{x.val}</div>
                  <div className="attend-sum-lbl">{x.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Aktivitas */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Aktivitas Terkini</h3>
              <p className="card-subtitle">Catatan terbaru Anda</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate?.('Absensi')}
            >
              Riwayat
            </button>
          </div>
          <div className="card-body">
            <div className="activity-list">
              {(liveActivities
                ? liveActivities.map(item => ({
                    ...item,
                    icon: ACTIVITIES[0].icon,
                  }))
                : ACTIVITIES
              ).map((a, i) => (
                <div className="activity-item" key={i}>
                  <div className={`activity-dot ${a.tone}`}>{a.icon}</div>
                  <div className="activity-content">
                    <div className="act-title">{a.text}</div>
                    <div className="act-time">{a.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 */}
      <div className="dash-row-3">
        {/* Pengajuan — span 2 */}
        <div className="card dash-span-2">
          <div className="card-header">
            <div>
              <h3 className="card-title">Pengajuan Terbaru</h3>
              <p className="card-subtitle">Status cuti, izin sakit, dan izin keluar</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate?.('Pengajuan')}
            >
              Lihat Semua
            </button>
          </div>
          <div className="card-body">
            <div className="pengajuan-list">
              {PENGAJUAN.map((p, i) => (
                <div className="pengajuan-item" key={i}>
                  <div className="pengajuan-left">
                    <span className={`pengajuan-icon ${p.tone}`}>{p.icon}</span>
                    <div>
                      <div className="p-title">{p.title}</div>
                      <div className="p-date">{p.date}</div>
                    </div>
                  </div>
                  <span className={`badge-pill ${p.cls}`}>{p.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Info hari ini */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Info Hari Ini</h3>
              <p className="card-subtitle">Ringkasan shift kerja</p>
            </div>
            <span className="badge-pill badge-primary">{todayAtt?.tipe || 'WFO'}</span>
          </div>
          <div className="card-body">
            <div className="today-info-list">
              {[
                { label: 'Jam Masuk',        val: todayAtt?.masuk ? `${todayAtt.masuk} WIB` : 'Belum absen' },
                { label: 'Jam Keluar',       val: todayAtt?.keluar ? `${todayAtt.keluar} WIB` : 'Belum checkout' },
                { label: 'Lokasi',           val: todayAtt?.lokasi || '—' },
                { label: 'Jadwal Shift',     val: '08:00 – 17:00' },
                { label: 'Rencana Kegiatan', val: todayPlans > 0 ? `${todayPlans} rencana` : 'Belum diisi' },
              ].map((x, i) => (
                <div key={i} className="today-info-row">
                  <span className="today-info-label">{x.label}</span>
                  <span className="today-info-val">{x.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
