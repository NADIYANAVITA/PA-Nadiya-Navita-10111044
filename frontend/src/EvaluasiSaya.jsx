import { useEffect, useMemo, useState } from 'react';
import { fetchEvaluasiSayaApi } from './services/api';

const EVAL_STORAGE_KEY = 'sihadir_evaluations_v1';

const INDICATORS = [
  { key: 'kedisiplinan', label: 'Kedisiplinan Kehadiran', desc: 'Ketepatan waktu presensi masuk/pulang dan kepatuhan jadwal kerja.', tone: 'sky' },
  { key: 'kesesuaian',   label: 'Kesesuaian Rencana & Realisasi', desc: 'Konsistensi antara rencana kegiatan harian dan hasil yang direalisasikan.', tone: 'lavender' },
  { key: 'penyelesaian', label: 'Penyelesaian Pekerjaan', desc: 'Kualitas dan ketuntasan tugas sesuai target waktu yang diberikan.', tone: 'mint' },
  { key: 'inisiatif',    label: 'Inisiatif & Kolaborasi', desc: 'Proaktif membantu tim, memberi solusi, dan komunikasi kerja yang baik.', tone: 'pink' },
  { key: 'laporan',      label: 'Kelengkapan Laporan Harian', desc: 'Kejelasan catatan perkembangan kerja dan dokumentasi aktivitas harian.', tone: 'peach' },
];

const SCALE_LABELS = {
  1: 'Sangat Kurang',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Baik',
  5: 'Sangat Baik',
};

function getPredicate(avg) {
  if (avg >= 4.5) return { text: 'Sangat Baik', badge: 'badge-success' };
  if (avg >= 3.6) return { text: 'Baik', badge: 'badge-info' };
  if (avg >= 2.6) return { text: 'Cukup', badge: 'badge-warning' };
  return { text: 'Perlu Pembinaan', badge: 'badge-danger' };
}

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
        scores: { kedisiplinan: 4, kesesuaian: 4, penyelesaian: 5, inisiatif: 4, laporan: 4 },
        catatan: 'Penyelesaian modul inti berjalan tepat waktu dan kolaborasi lintas tim semakin solid. Pertahankan ketelitian pada dokumentasi harian.',
        peningkatan: 'Tingkatkan estimasi waktu saat menyusun rencana kegiatan agar tidak banyak tugas tertunda keesokan harinya.',
      },
      {
        id: 'eval-2026-10',
        periode: 'Oktober 2026',
        tanggal: '29 Oktober 2026',
        evaluator: baseEvaluator,
        scores: { kedisiplinan: 4, kesesuaian: 4, penyelesaian: 4, inisiatif: 4, laporan: 4 },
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
      scores: { kedisiplinan: 5, kesesuaian: 4, penyelesaian: 5, inisiatif: 5, laporan: 4 },
      catatan: 'Sangat disiplin dalam kehadiran WFO maupun WFA serta proaktif menyelesaikan hambatan teknis tim. Hasil pekerjaan rapi dan tepat sasaran.',
      peningkatan: 'Pastikan seluruh catatan realisasi kegiatan diperbarui sebelum presensi pulang agar rekap harian semakin lengkap.',
    },
    {
      id: 'eval-2026-10',
      periode: 'Oktober 2026',
      tanggal: '29 Oktober 2026',
      evaluator: baseEvaluator,
      scores: { kedisiplinan: 5, kesesuaian: 4, penyelesaian: 4, inisiatif: 4, laporan: 4 },
      catatan: 'Performa kerja baik dan komunikatif saat melaporkan izin maupun agenda kunjungan. Kualitas hasil kerja terjaga.',
      peningkatan: 'Lebih awal menandai pekerjaan prioritas pada Rencana Kegiatan pagi hari.',
    },
    {
      id: 'eval-2026-09',
      periode: 'September 2026',
      tanggal: '30 September 2026',
      evaluator: baseEvaluator,
      scores: { kedisiplinan: 4, kesesuaian: 4, penyelesaian: 4, inisiatif: 4, laporan: 4 },
      catatan: 'Adaptasi alur kerja berjalan sangat baik. Konsistensi pelaporan harian sudah berada di jalur yang tepat.',
      peningkatan: 'Pertahankan kedisiplinan jam masuk dan lengkapi ringkasan kendala apabila ada tugas tertunda.',
    },
  ];
}

function StarRating({ value, max = 5, size = 16 }) {
  return (
    <div className="eval-stars" aria-label={`Nilai ${value} dari ${max} bintang`}>
      {Array.from({ length: max }, (_, idx) => {
        const filled = idx < Math.round(value);
        return (
          <svg
            key={idx}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill={filled ? '#f59e0b' : '#e2e8f0'}
            stroke={filled ? '#f59e0b' : '#cbd5e1'}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        );
      })}
    </div>
  );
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

  const calcAvg = (ev) => {
    const vals = Object.values(ev.scores);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };

  const activeAvg = calcAvg(activeEval);
  const activePred = getPredicate(activeAvg);

  const latestAvg = calcAvg(evaluations[0]);
  const prevAvg = evaluations[1] ? calcAvg(evaluations[1]) : null;
  const delta = prevAvg !== null ? +(latestAvg - prevAvg).toFixed(1) : null;

  return (
    <div className="page-body eval-page">
      {/* Header Banner */}
      <section className="eval-hero">
        <div className="eval-hero-left">
          <h2>Evaluasi Kinerja Saya</h2>
          <p>
            Hasil penilaian kinerja resmi dari Pimpinan berdasarkan 5 indikator utama untuk membantu perkembangan kerja Anda.
          </p>
        </div>

        <div className="eval-score-box">
          <div className="eval-score-label">Periode {activeEval.periode}</div>
          <div className="eval-score-num">
            {activeAvg.toFixed(1)} <span>/ 5.0</span>
          </div>
          <StarRating value={activeAvg} size={19} />
          <div className="eval-score-meta">
            <span className={`badge-pill ${activePred.badge}`}>{activePred.text}</span>
            {activeEval.id === evaluations[0].id && delta !== null && (
              <span className={`eval-delta ${delta >= 0 ? 'up' : 'down'}`}>
                {delta >= 0 ? `+${delta}` : delta} vs lalu
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Balanced 2-Column Row: Indicators + History */}
      <div className="eval-grid">
        {/* Left: 5 Indicators Breakdown */}
        <section className="card eval-card-stretch">
          <div className="card-header">
            <div>
              <h3 className="card-title">Rincian Penilaian — {activeEval.periode}</h3>
              <p className="card-subtitle">
                {activeEval.tanggal} · Penilai: {activeEval.evaluator}
              </p>
            </div>
            <span className="badge-pill badge-primary">Skala 1–5</span>
          </div>

          <div className="card-body">
            <div className="eval-indicator-list">
              {INDICATORS.map(ind => {
                const score = activeEval.scores[ind.key] || 0;
                const pct = (score / 5) * 100;
                return (
                  <div className="eval-indicator-item" key={ind.key}>
                    <div className="eval-ind-top">
                      <div className="eval-ind-info">
                        <div className="eval-ind-title">{ind.label}</div>
                        <div className="eval-ind-desc">{ind.desc}</div>
                      </div>
                      <div className="eval-ind-right">
                        <StarRating value={score} size={15} />
                        <span className={`eval-ind-badge ${ind.tone}`}>
                          {score}/5 · {SCALE_LABELS[score]}
                        </span>
                      </div>
                    </div>
                    <div className="eval-bar-track">
                      <div
                        className={`eval-bar-fill ${ind.tone}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: History List */}
        <aside className="card eval-card-stretch">
          <div className="card-header">
            <div>
              <h3 className="card-title">Riwayat Evaluasi</h3>
              <p className="card-subtitle">Pilih periode untuk melihat detail nilai</p>
            </div>
            <span className="badge-pill badge-muted">{evaluations.length} Periode</span>
          </div>

          <div className="card-body eval-side-body">
            <div className="eval-history-list">
              {evaluations.map((ev, index) => {
                const avg = calcAvg(ev);
                const pred = getPredicate(avg);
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
                        <div className="eval-hist-date">{ev.tanggal}</div>
                      </div>
                      <div className="eval-hist-score">{avg.toFixed(1)}</div>
                    </div>
                    <div className="eval-hist-bottom">
                      <StarRating value={avg} size={14} />
                      <span className={`badge-pill ${pred.badge}`}>{pred.text}</span>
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
                Hasil penilaian kinerja diisi dan diperbarui secara berkala oleh Pimpinan.
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Full-width Balanced Notes Row */}
      <div className="eval-notes-grid">
        <div className="card eval-note-card lavender">
          <div className="eval-note-head">
            <span className="eval-note-icon lavender">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            <div>
              <h4>Catatan &amp; Komentar Pimpinan</h4>
              <span>{activeEval.evaluator}</span>
            </div>
          </div>
          <p className="eval-note-body">{activeEval.catatan}</p>
        </div>

        <div className="card eval-note-card peach">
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
      </div>
    </div>
  );
}
