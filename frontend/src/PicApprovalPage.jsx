import { useEffect, useState } from 'react';
import DocumentPreviewModal from './DocumentPreviewModal';
import {
  decidePicPengajuanApi,
  decidePicPergerakanApi,
  decidePicWfaApi,
  fetchPicApprovalsApi,
  storePicEvaluasiApi,
} from './services/api';

function statusBadgeClass(status) {
  if (!status) return 'badge-muted';
  if (['Disetujui', 'WFA Disetujui', 'Selesai'].includes(status)) return 'badge-success';
  if (['Ditolak', 'Ditolak Pimpinan', 'WFA Ditolak'].includes(status)) return 'badge-danger';
  return 'badge-warning';
}

export default function PicApprovalPage({ profile, onDataUpdated }) {
  const [activeTab, setActiveTab] = useState('pengajuan');
  const [loading, setLoading] = useState(true);
  const [bimbingan, setBimbingan] = useState([]);
  const [pengajuan, setPengajuan] = useState([]);
  const [wfaRequests, setWfaRequests] = useState([]);
  const [pergerakan, setPergerakan] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [rejectModal, setRejectModal] = useState(null); // { type: 'pengajuan'|'wfa'|'pergerakan', item }
  const [rejectReason, setRejectReason] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  const [evalForm, setEvalForm] = useState({
    user_id: '',
    periode: 'Desember 2026',
    catatan: '',
    peningkatan: '',
  });

  const loadData = async () => {
    try {
      const res = await fetchPicApprovalsApi(profile);
      setBimbingan(res.anak_bimbingan || []);
      setPengajuan(res.pengajuan || []);
      setWfaRequests(res.wfa_requests || []);
      setPergerakan(res.pergerakan || []);
      if (res.anak_bimbingan?.length && !evalForm.user_id) {
        setEvalForm(prev => ({ ...prev, user_id: String(res.anak_bimbingan[0].id) }));
      }
      onDataUpdated?.(res);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal memuat data approval PIC.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const handleApprovePengajuan = async (item) => {
    try {
      const res = await decidePicPengajuanApi(item.id, profile, { status: 'Disetujui' });
      setPengajuan(prev => prev.map(p => (p.id === item.id ? { ...p, status: 'Disetujui', alasan_penolakan: null } : p)));
      setFeedback({ type: 'success', text: res.message || 'Pengajuan disetujui oleh PIC.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleApproveWfa = async (item) => {
    try {
      const res = await decidePicWfaApi(item.id, profile, { status: 'WFA Disetujui' });
      setWfaRequests(prev =>
        prev.map(w => (w.id === item.id ? { ...w, wfa_status: 'WFA Disetujui', keluar: res.keluar, status_pulang: res.status_pulang } : w))
      );
      setFeedback({ type: 'success', text: res.message || 'Pulang WFA disetujui oleh PIC.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleApprovePergerakan = async (item) => {
    try {
      const res = await decidePicPergerakanApi(item.id, profile, { approval_status: 'Disetujui' });
      setPergerakan(prev =>
        prev.map(m => (m.id === item.id ? { ...m, approval_status: 'Disetujui', approved_by: res.approved_by } : m))
      );
      setFeedback({ type: 'success', text: res.message || 'Pergerakan disetujui oleh PIC.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleSubmitReject = async (e) => {
    e.preventDefault();
    if (!rejectModal) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setFeedback({ type: 'error', text: 'Alasan penolakan wajib diisi.' });
      return;
    }

    try {
      if (rejectModal.type === 'pengajuan') {
        await decidePicPengajuanApi(rejectModal.item.id, profile, {
          status: 'Ditolak',
          alasan_penolakan: reason,
        });
        setPengajuan(prev =>
          prev.map(p => (p.id === rejectModal.item.id ? { ...p, status: 'Ditolak', alasan_penolakan: reason } : p))
        );
      } else if (rejectModal.type === 'wfa') {
        await decidePicWfaApi(rejectModal.item.id, profile, {
          status: 'WFA Ditolak',
          catatan_penolakan: reason,
        });
        setWfaRequests(prev =>
          prev.map(w => (w.id === rejectModal.item.id ? { ...w, wfa_status: 'WFA Ditolak', wfa_catatan_penolakan: reason } : w))
        );
      } else if (rejectModal.type === 'pergerakan') {
        await decidePicPergerakanApi(rejectModal.item.id, profile, {
          approval_status: 'Ditolak',
          approval_note: reason,
        });
        setPergerakan(prev =>
          prev.map(m => (m.id === rejectModal.item.id ? { ...m, approval_status: 'Ditolak', approval_note: reason } : m))
        );
      }
      setFeedback({ type: 'success', text: 'Penolakan berhasil disimpan.' });
      setRejectModal(null);
      setRejectReason('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menolak.' });
    }
  };

  const handleSubmitEval = async (e) => {
    e.preventDefault();
    if (!evalForm.user_id || !evalForm.catatan.trim()) {
      setFeedback({ type: 'error', text: 'Pilih anggota bimbingan dan isi catatan evaluasi.' });
      return;
    }
    try {
      const res = await storePicEvaluasiApi({
        user_id: Number(evalForm.user_id),
        periode: evalForm.periode.trim() || 'Desember 2026',
        catatan: evalForm.catatan.trim(),
        peningkatan: evalForm.peningkatan.trim(),
        evaluator_name: `${profile.name} (PIC Tim)`,
      });
      setEvalForm(prev => ({ ...prev, catatan: '', peningkatan: '' }));
      setFeedback({ type: 'success', text: res.message || 'Catatan evaluasi berhasil dikirim.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menyimpan catatan evaluasi.' });
    }
  };

  const pendingPengajuanCount = pengajuan.filter(p => ['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'].includes(p.status)).length;
  const pendingWfaCount = wfaRequests.filter(w => w.wfa_status === 'Menunggu Persetujuan').length;
  const approvablePergerakan = pergerakan.filter(m => m.jenis === 'izin_keluar' || m.melebihi_estimasi);
  const pendingPergerakanCount = approvablePergerakan.filter(m => !m.approval_status || m.approval_status === 'Menunggu').length;

  return (
    <div className="page-body laporan-page">
      <div className="laporan-top-card card">
        <div className="laporan-top-left">
          <div className="laporan-title-row">
            <h2>Approval Tim &amp; Pendampingan (PIC)</h2>
            <span className="badge-pill badge-primary">{bimbingan.length} Anggota Bimbingan</span>
          </div>
          <p className="laporan-subtitle">
            Sebagai PIC Tim, Anda dapat meninjau, menyetujui (ACC), atau menolak pengajuan, pulang WFA, serta pergerakan tim bimbingan Anda.
          </p>
        </div>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-danger' : 'alert-success'}`} style={{ marginBottom: 12 }}>
          <span>{feedback.text}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFeedback({ type: '', text: '' })}>✕</button>
        </div>
      )}

      {/* Daftar Anggota Bimbingan */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3 className="card-title">Anggota Tim / PKL / Magang dalam Pendampingan Anda</h3>
        </div>
        <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {bimbingan.length === 0 ? (
            <span className="pim-muted">Belum ada anggota bimbingan yang ditunjuk ke Anda.</span>
          ) : (
            bimbingan.map(m => (
              <div key={m.id} className="badge-pill badge-info" style={{ padding: '8px 14px', fontSize: '0.84rem' }}>
                <strong>{m.name}</strong> · {m.jabatan} ({m.divisi}) {m.nip ? `· ${m.nip}` : ''}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="dm-tabs" style={{ marginBottom: 0 }}>
        <button type="button" className={`dm-tab ${activeTab === 'pengajuan' ? 'active' : ''}`} onClick={() => setActiveTab('pengajuan')}>
          Pengajuan ({pendingPengajuanCount} menunggu)
        </button>
        <button type="button" className={`dm-tab ${activeTab === 'wfa' ? 'active' : ''}`} onClick={() => setActiveTab('wfa')}>
          Pulang WFA ({pendingWfaCount} menunggu)
        </button>
        <button type="button" className={`dm-tab ${activeTab === 'pergerakan' ? 'active' : ''}`} onClick={() => setActiveTab('pergerakan')}>
          Izin Keluar &amp; Pergerakan ({pendingPergerakanCount} butuh ACC)
        </button>
        <button type="button" className={`dm-tab ${activeTab === 'evaluasi' ? 'active' : ''}`} onClick={() => setActiveTab('evaluasi')}>
          Catatan Evaluasi
        </button>
      </div>

      <section className="card">
        <div className="card-body">
          {loading ? (
            <div className="empty-state"><p>Memuat data...</p></div>
          ) : activeTab === 'pengajuan' ? (
            pengajuan.length === 0 ? (
              <div className="empty-state"><p>Belum ada pengajuan dari anggota bimbingan Anda.</p></div>
            ) : (
              <div className="pim-list-col">
                {pengajuan.map(item => (
                  <div key={item.id} className="pim-row-card">
                    <div style={{ flex: 1 }}>
                      <div className="pim-row-head">
                        <strong>{item.name}</strong>
                        <span className="badge-pill badge-info">{item.jabatan}</span>
                        <span className="badge-pill badge-primary">{item.jenis}</span>
                        <span className={`badge-pill ${statusBadgeClass(item.status)}`}>{item.status}</span>
                      </div>
                      <div className="pim-subline">
                        {item.tanggal_mulai} s.d. {item.tanggal_selesai}
                      </div>
                      <p className="pim-desc">{item.alasan}</p>
                      {item.dokumen && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreviewDoc(item.dokumen)}>
                          Lihat Dokumen: {item.dokumen.name}
                        </button>
                      )}
                      {item.status === 'Ditolak' && item.alasan_penolakan && (
                        <div className="pim-reason-box">Alasan penolakan: {item.alasan_penolakan}</div>
                      )}
                    </div>
                    {['Menunggu', 'Menunggu PIC', 'Menunggu Pimpinan'].includes(item.status) && (
                      <div className="pim-actions-row">
                        <button type="button" className="pim-btn-approve" onClick={() => handleApprovePengajuan(item)}>
                          Setujui
                        </button>
                        <button type="button" className="pim-btn-reject" onClick={() => { setRejectModal({ type: 'pengajuan', item }); setRejectReason(''); }}>
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : activeTab === 'wfa' ? (
            wfaRequests.length === 0 ? (
              <div className="empty-state"><p>Belum ada pengajuan pulang WFA dari anggota bimbingan Anda.</p></div>
            ) : (
              <div className="pim-list-col">
                {wfaRequests.map(req => (
                  <div key={req.id} className="pim-row-card">
                    <div style={{ flex: 1 }}>
                      <div className="pim-row-head">
                        <strong>{req.name}</strong>
                        <span className="badge-pill badge-info">{req.jabatan}</span>
                        <span className={`badge-pill ${statusBadgeClass(req.wfa_status)}`}>{req.wfa_status}</span>
                      </div>
                      <div className="pim-subline">
                        Tanggal: {req.tanggal} · Masuk: {req.masuk} · Request Pulang WFA: {req.wfa_jam_request} WIB
                      </div>
                      <p className="pim-desc">Alasan WFA: {req.wfa_alasan}</p>
                      {req.wfa_catatan_penolakan && (
                        <div className="pim-reason-box">Catatan penolakan: {req.wfa_catatan_penolakan}</div>
                      )}
                    </div>
                    {req.wfa_status === 'Menunggu Persetujuan' && (
                      <div className="pim-actions-row">
                        <button type="button" className="pim-btn-approve" onClick={() => handleApproveWfa(req)}>
                          Setujui
                        </button>
                        <button type="button" className="pim-btn-reject" onClick={() => { setRejectModal({ type: 'wfa', item: req }); setRejectReason(''); }}>
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : activeTab === 'pergerakan' ? (
            approvablePergerakan.length === 0 ? (
              <div className="empty-state"><p>Belum ada izin keluar atau pergerakan yang butuh persetujuan.</p></div>
            ) : (
              <div className="pim-list-col">
                {approvablePergerakan.map(m => (
                  <div key={m.id} className="pim-row-card">
                    <div style={{ flex: 1 }}>
                      <div className="pim-row-head">
                        <strong>{m.name}</strong>
                        <span className="badge-pill badge-info">{m.jenis === 'kunjungan_kerja' ? 'Kunjungan' : 'Izin Keluar'}</span>
                        {m.approval_status === 'Disetujui' ? (
                          <span className="badge-pill badge-success">✓ Di-ACC</span>
                        ) : m.approval_status === 'Ditolak' ? (
                          <span className="badge-pill badge-danger">⚠ Tidak Di-ACC</span>
                        ) : (
                          <span className="badge-pill badge-warning" style={{ background: '#fef3c7', color: '#b45309' }}>⚠ Butuh ACC</span>
                        )}
                      </div>
                      <div className="pim-subline">
                        {m.tanggal} · Estimasi: {m.jam_selesai} WIB · Realisasi Kembali: <strong>{m.jam_kembali} WIB</strong>
                      </div>
                      <p className="pim-desc">
                        <strong>Aktivitas:</strong> {m.tujuan_alasan}<br />
                        <strong>Alasan Melebihi Estimasi:</strong> {m.alasan_terlambat || '—'}
                      </p>
                      {m.approval_note && (
                        <div className="pim-reason-box">Catatan: {m.approval_note}</div>
                      )}
                    </div>
                    {(!m.approval_status || m.approval_status === 'Menunggu') && (
                      <div className="pim-actions-row">
                        <button type="button" className="pim-btn-approve" onClick={() => handleApprovePergerakan(m)}>
                          Setujui
                        </button>
                        <button type="button" className="pim-btn-reject" onClick={() => { setRejectModal({ type: 'pergerakan', item: m }); setRejectReason(''); }}>
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : (
            <form onSubmit={handleSubmitEval} className="pim-form">
              <div className="pim-form-grid">
                <div className="profile-form-group">
                  <label>Anggota Bimbingan *</label>
                  <select
                    className="profile-input"
                    value={evalForm.user_id}
                    onChange={e => setEvalForm(prev => ({ ...prev, user_id: e.target.value }))}
                  >
                    {bimbingan.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.jabatan})</option>
                    ))}
                  </select>
                </div>
                <div className="profile-form-group">
                  <label>Periode *</label>
                  <input
                    type="text"
                    className="profile-input"
                    value={evalForm.periode}
                    onChange={e => setEvalForm(prev => ({ ...prev, periode: e.target.value }))}
                    placeholder="Contoh: Desember 2026"
                  />
                </div>
              </div>
              <div className="profile-form-group">
                <label>Catatan Evaluasi *</label>
                <textarea
                  rows={3}
                  className="profile-input"
                  required
                  placeholder="Tuliskan catatan kinerja dan umpan balik untuk anggota bimbingan..."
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
              <button type="submit" className="btn btn-primary">Kirim Catatan Evaluasi</button>
            </form>
          )}
        </div>
      </section>

      {rejectModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setRejectModal(null)}>
          <div className="modal-box" style={{ maxWidth: 460 }}>
            <button type="button" className="modal-close" onClick={() => setRejectModal(null)}>✕</button>
            <h3 className="modal-title">Alasan Penolakan</h3>
            <form onSubmit={handleSubmitReject}>
              <div className="profile-form-group">
                <label>Alasan Penolakan *</label>
                <textarea
                  rows={3}
                  className="profile-input"
                  required
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Tuliskan alasan penolakan..."
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setRejectModal(null)}>Batal</button>
                <button type="submit" className="pim-btn-reject">Konfirmasi Penolakan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
