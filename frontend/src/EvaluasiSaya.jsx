import { useEffect, useMemo, useState } from 'react';
import { fetchEvaluasiSayaApi } from './services/api';

const EVAL_STORAGE_KEY = 'sihadir_evaluations_v1';

function getUserEvaluations(profile) {
  const email = (profile?.email || '').toLowerCase();
  const baseEvaluator = 'Hendra Wijaya (Pimpinan Divisi)';

  if (email.includes('demo') || email.includes('budi')) {
    return [
      {
        id: 'eval-2026-11',
        periode: 'November 2026',
        tanggal: '26 November 2026',
        evaluator: baseEvaluator,
        catatan: 'Penyelesaian modul inti berjalan tepat waktu dan kolaborasi lintas tim semakin solid. Pertahankan ketelitian pada dokumentasi harian.',
        peningkatan: 'Tingkatkan estimasi waktu saat menyusun rencana kegiatan agar tidak banyak tugas tertunda keesokan harinya.',
      },
      {
        id: 'eval-2026-10',
        periode: 'Oktober 2026',
        tanggal: '29 Oktober 2026',
        evaluator: baseEvaluator,
        catatan: 'Kinerja stabil dan konsisten sepanjang bulan Oktober. Koordinasi dengan tim QA berjalan lancar.',
        peningkatan: 'Lampirkan progres lebih detail di kolom realisasi ketika tugas berstatus Dalam Proses.',
      },
    ];
  }

  return [
    {
      id: 'eval-2026-11',
      periode: 'November 2026',
      tanggal: '26 November 2026',
      evaluator: baseEvaluator,
      catatan: 'Sangat disiplin dalam kehadiran WFO maupun WFA serta proaktif menyelesaikan hambatan teknis tim. Hasil pekerjaan rapi dan tepat sasaran.',
      peningkatan: 'Pastikan seluruh catatan realisasi kegiatan diperbarui sebelum presensi pulang agar rekap harian semakin lengkap.',
    },
    {
      id: 'eval-2026-10',
      periode: 'Oktober 2026',
      tanggal: '29 Oktober 2026',
      evaluator: baseEvaluator,
      catatan: 'Performa kerja baik dan komunikatif saat melaporkan izin maupun agenda kunjungan. Kualitas hasil kerja terjaga.',
      peningkatan: 'Lebih awal menandai pekerjaan prioritas pada Rencana Kegiatan pagi hari.',
    },
  ];
}

function getLocalStoredEvaluations(profile) {
  try {
    const raw = localStorage.getItem(EVAL_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const email = (profile?.email || '').toLowerCase();
    const uid = profile?.id ? Number(profile.id) : null;
    return list.filter(item => {
      if (uid && item.user_id && Number(item.user_id) === uid) return true;
      if (email && item.email && item.email.toLowerCase() === email) return true;
      if (profile?.name && item.name && item.name.toLowerCase() === profile.name.toLowerCase()) return true;
      return false;
    });
  } catch {
    return [];
  }
}

export default function EvaluasiSaya({ profile }) {
  const [remoteEvals, setRemoteEvals] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetchEvaluasiSayaApi(profile);
        if (active && Array.isArray(res?.evaluations) && res.evaluations.length > 0) {
          setRemoteEvals(res.evaluations);
        }
      } catch {
        // fallback to localStorage + defaults
      }
    })();
    return () => { active = false; };
  }, [profile]);

  const evaluations = useMemo(() => {
    const fallback = getUserEvaluations(profile);
    const localStored = getLocalStoredEvaluations(profile);
    const source = remoteEvals && remoteEvals.length > 0 ? remoteEvals : [];
    const combined = [...source];
    for (const item of localStored) {
      if (!combined.some(e => e.id === item.id || (e.periode === item.periode && e.tanggal === item.tanggal))) {
        combined.push(item);
      }
    }
    return combined.length > 0 ? combined : fallback;
  }, [profile, remoteEvals]);

  const [selectedId, setSelectedId] = useState(() => evaluations[0]?.id);
  const activeEval = evaluations.find(e => e.id === selectedId) || evaluations[0];

  return (
    <div className="page-body eval-page">
      {/* Header Banner (Catatan Evaluasi Saja, Tanpa Rating) */}
      <section className="eval-hero">
        <div className="eval-hero-left">
          <h2>Evaluasi &amp; Catatan Kinerja Saya</h2>
          <p>
            Catatan umpan balik, apresiasi, dan fokus pengembangan kerja dari Pimpinan maupun PIC Tim untuk membantu perkembangan kinerja Anda.
          </p>
        </div>

        <div className="eval-score-box" style={{ textAlign: 'left', minWidth: 230 }}>
          <div className="eval-score-label">Periode Dipilih</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1e293b', margin: '4px 0 6px' }}>
            {activeEval.periode}
          </div>
          <div style={{ fontSize: '0.84rem', color: '#475569' }}>
            {activeEval.tanggal}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>
            Penilai: {activeEval.evaluator}
          </div>
        </div>
      </section>

      {/* Main Content: Notes + History */}
      <div className="eval-grid">
        {/* Left: Catatan Evaluasi Detail */}
        <section className="card eval-card-stretch">
          <div className="card-header">
            <div>
              <h3 className="card-title">Catatan Evaluasi — {activeEval.periode}</h3>
              <p className="card-subtitle">
                {activeEval.tanggal} · Penilai: {activeEval.evaluator}
              </p>
            </div>
            <span className="badge-pill badge-primary">Umpan Balik</span>
          </div>

          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card eval-note-card lavender" style={{ boxShadow: 'none', border: '1px solid #e2e8f0' }}>
              <div className="eval-note-head">
                <span className="eval-note-icon lavender">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <div>
                  <h4>Catatan &amp; Komentar Pimpinan / PIC</h4>
                  <span>{activeEval.evaluator}</span>
                </div>
              </div>
              <p className="eval-note-body">{activeEval.catatan || 'Belum ada catatan.'}</p>
            </div>

            {activeEval.peningkatan && (
              <div className="card eval-note-card peach" style={{ boxShadow: 'none', border: '1px solid #e2e8f0' }}>
                <div className="eval-note-head">
                  <span className="eval-note-icon peach">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 20h9" />
                      <path d="M12 4v16" />
                      <path d="m5 11 7-7 7 7" />
                    </svg>
                  </span>
                  <div>
                    <h4>Fokus Pengembangan Berikutnya</h4>
                    <span>Rekomendasi peningkatan</span>
                  </div>
                </div>
                <p className="eval-note-body">{activeEval.peningkatan}</p>
              </div>
            )}
          </div>
        </section>

        {/* Right: History List */}
        <aside className="card eval-card-stretch">
          <div className="card-header">
            <div>
              <h3 className="card-title">Riwayat Evaluasi</h3>
              <p className="card-subtitle">Pilih periode untuk membaca catatan</p>
            </div>
            <span className="badge-pill badge-muted">{evaluations.length} Periode</span>
          </div>

          <div className="card-body eval-side-body">
            <div className="eval-history-list">
              {evaluations.map((ev, index) => {
                const isActive = ev.id === activeEval.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    className={`eval-history-card ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedId(ev.id)}
                  >
                    <div className="eval-hist-top">
                      <div>
                        <div className="eval-hist-period">
                          <span>{ev.periode}</span>
                          {index === 0 && <span className="eval-latest-tag">Terbaru</span>}
                        </div>
                        <div className="eval-hist-date">{ev.tanggal} · {ev.evaluator}</div>
                      </div>
                    </div>
                    <div
                      style={{
                        marginTop: 6,
                        fontSize: '0.8rem',
                        color: '#475569',
                        textAlign: 'left',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {ev.catatan}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="eval-readonly-foot">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>
                Catatan evaluasi diisi dan diperbarui secara berkala oleh Pimpinan atau PIC Tim.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
