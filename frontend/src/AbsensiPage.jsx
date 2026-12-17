import { cekRealisasiHarian } from './LaporanHarian';
import { useState, useRef, useEffect, useCallback } from 'react';
import jsQR from 'jsqr';
import {
  fetchAbsensiApi,
  fetchPublicSettingsApi,
  submitAbsenMasukApi,
  submitAbsenPulangApi,
} from './services/api';
import {
  evaluateClockInStatus,
  evaluateClockOutStatus,
  getJakartaTimeHHMM,
  getJakartaTodayISO,
  getScheduleForDate,
  loadCachedSettings,
  readStorageJson,
  saveCachedSettings,
  writeStorageJson,
} from './utils/workConfig';

const STORAGE_KEY = 'attendanceToday';
const RECORDS_KEY = 'attendanceRecords';
const WFA_REQUESTS_KEY = 'sihadir_wfa_requests_v1';

const TIPE_OPTIONS = ['Semua', 'WFO', 'WFA', 'Selfie', 'QR'];

const DUMMY_RECORDS = [
  {
    id: 1,
    tanggal: '2026-11-25',
    masuk: '08:05',
    keluar: '17:10',
    tipe: 'WFO',
    metode: 'Selfie',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Tepat Waktu',
    foto: null,
  },
  {
    id: 2,
    tanggal: '2026-11-24',
    masuk: '08:22',
    keluar: '17:00',
    tipe: 'WFO',
    metode: 'QR',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Terlambat',
    foto: null,
  },
  {
    id: 3,
    tanggal: '2026-11-21',
    masuk: '08:00',
    keluar: '16:55',
    tipe: 'WFA',
    metode: 'Selfie',
    lokasi: 'Rumah — Depok',
    status: 'Tepat Waktu',
    foto: null,
  },
  {
    id: 4,
    tanggal: '2026-11-20',
    masuk: '—',
    keluar: '—',
    tipe: 'Izin',
    metode: '—',
    lokasi: '—',
    status: 'Izin',
    foto: null,
  },
  {
    id: 5,
    tanggal: '2026-11-19',
    masuk: '08:10',
    keluar: '17:05',
    tipe: 'WFO',
    metode: 'Selfie',
    lokasi: 'Kantor Pusat, Jakarta',
    status: 'Tepat Waktu',
    foto: null,
  },
];

const todayKey = () => getJakartaTodayISO();

const clock = (date = new Date()) => getJakartaTimeHHMM(date);

function formatTanggal(str) {
  if (!str || str === '—') return str;

  return new Date(`${str}T12:00:00`).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function readToday() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return value?.tanggal === todayKey() ? value : null;
  } catch {
    return null;
  }
}

function readRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECORDS_KEY) || '[]');
    return [...saved, ...DUMMY_RECORDS];
  } catch {
    return DUMMY_RECORDS;
  }
}

function wfaBadgeClass(wfaStatus) {
  if (!wfaStatus) return 'badge-muted';
  if (wfaStatus === 'WFA Disetujui') return 'badge-success';
  if (wfaStatus === 'WFA Ditolak') return 'badge-danger';
  return 'badge-warning';
}

function pulangStatusBadgeClass(statusPulang) {
  if (statusPulang === 'Lembur') return 'badge-info';
  if (statusPulang === 'Pulang Lebih Awal') return 'badge-warning';
  return 'badge-success';
}

export default function AbsensiPage({ profile, onAfterAbsenMasuk }) {
  const [records, setRecords] = useState(readRecords);
  const [filter, setFilter] = useState('Semua');
  const [scheduleSettings, setScheduleSettings] = useState(loadCachedSettings);

  const [showModal, setShowModal] = useState(false);
  const [jenis, setJenis] = useState('WFO');
  const [pulangTipe, setPulangTipe] = useState('WFO');
  const [wfaAlasan, setWfaAlasan] = useState('');
  const [wfaError, setWfaError] = useState('');
  const [earlyLeaveReason, setEarlyLeaveReason] = useState('');
  const [earlyLeaveError, setEarlyLeaveError] = useState('');
  const [modalTab, setModalTab] = useState('selfie');

  const [cameraActive, setCameraActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [flipHorizontal, setFlipHorizontal] = useState(false);

  const [location, setLocation] = useState('Mendeteksi lokasi...');
  const [qrCode, setQrCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [todayDateStr] = useState(() => todayKey());
  const [today, setToday] = useState(readToday);
  const [detail, setDetail] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Sync absensi & jadwal kerja from Laravel backend + local WFA decision updates
  const syncFromBackend = useCallback(() => {
    let cancelled = false;
    fetchPublicSettingsApi()
      .then(res => {
        if (!cancelled && res?.settings) {
          setScheduleSettings(res.settings);
          saveCachedSettings(res.settings);
        }
      })
      .catch(() => {});

    fetchAbsensiApi(profile)
      .then(data => {
        if (cancelled) return;
        if (data.schedule) {
          setScheduleSettings(prev => ({ ...prev, ...data.schedule }));
        }
        if (Array.isArray(data.records)) {
          setRecords(data.records);
          localStorage.setItem(RECORDS_KEY, JSON.stringify(data.records));
        }
        setToday(data.today || null);
        if (data.today) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.today));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      })
      .catch(() => {
        // Fallback smoothly to cached localStorage when offline + sync any local WFA decisions
        const localWfa = readStorageJson(WFA_REQUESTS_KEY, []);
        const todayDate = todayKey();
        const myMatch = Array.isArray(localWfa)
          ? localWfa.find(
              w =>
                w.tanggal === todayDate &&
                ((profile?.id && Number(w.user_id) === Number(profile.id)) ||
                  (profile?.email && (w.email || '').toLowerCase() === profile.email.toLowerCase()))
            )
          : null;
        if (myMatch && !cancelled) {
          setToday(prev => {
            if (!prev) return prev;
            const next = {
              ...prev,
              wfaStatus: myMatch.wfa_status,
              wfaAlasan: myMatch.wfa_alasan,
              wfaJamRequest: myMatch.wfa_jam_request,
              wfaCatatanPenolakan: myMatch.wfa_catatan_penolakan || null,
              keluar: myMatch.wfa_status === 'WFA Disetujui' ? myMatch.keluar : null,
              statusPulang: myMatch.status_pulang || prev.statusPulang,
              pulangTipe: myMatch.wfa_status === 'WFA Ditolak' ? 'WFO' : 'WFA',
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            return next;
          });
          setRecords(prev =>
            prev.map(rec =>
              rec.tanggal === todayDate
                ? {
                    ...rec,
                    wfaStatus: myMatch.wfa_status,
                    wfaAlasan: myMatch.wfa_alasan,
                    wfaJamRequest: myMatch.wfa_jam_request,
                    wfaCatatanPenolakan: myMatch.wfa_catatan_penolakan || null,
                    keluar: myMatch.wfa_status === 'WFA Disetujui' ? myMatch.keluar : '—',
                    statusPulang: myMatch.status_pulang || rec.statusPulang,
                  }
                : rec
            )
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [profile]);

  useEffect(() => {
    const cleanup = syncFromBackend();
    const onFocus = () => syncFromBackend();
    window.addEventListener('focus', onFocus);
    window.addEventListener('sihadir_wfa_updated', onFocus);
    return () => {
      cleanup?.();
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('sihadir_wfa_updated', onFocus);
    };
  }, [syncFromBackend]);

  const activeSchedule = getScheduleForDate(profile, todayDateStr, scheduleSettings);
  const activeWfaStatus = today?.wfaStatus || today?.wfa_status || null;
  const activeWfaCatatan = today?.wfaCatatanPenolakan || today?.wfa_catatan_penolakan || '';
  const isWaitingWfaApproval = Boolean(today?.masuk && !today?.keluar && activeWfaStatus === 'Menunggu Persetujuan');
  const isWfaRejected = Boolean(today?.masuk && !today?.keluar && activeWfaStatus === 'WFA Ditolak');
  const canRequestWfaPulang = Boolean(today?.masuk && !today?.keluar && today?.tipe === 'WFO' && !isWfaRejected);
  const isPulang = Boolean(today?.masuk && !today?.keluar);
  const sudahSelesai = Boolean(today?.masuk && today?.keluar);
  const isEarlyWfoRequest =
  isPulang &&
  today?.tipe === 'WFO' &&
  pulangTipe === 'WFO' &&
  clock() < activeSchedule.jam_pulang;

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
      alert('Tidak dapat mengakses kamera. Pastikan izin kamera diaktifkan.');
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const capturePhoto = () => {
    const video = videoRef.current;

    if (!video?.videoWidth) {
      alert('Kamera belum siap. Silakan tunggu sebentar.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');
    if (flipHorizontal) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);

    setCapturedPhoto(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
  };

  const retake = () => {
    setCapturedPhoto(null);
    startCamera();
  };

  useEffect(() => {
    if (!showModal) return;

    if (!navigator.geolocation) {
      setLocation('Lokasi tidak tersedia');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => {
        setLocation(
        `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`
      );
      },
      () => setLocation('Lokasi tidak tersedia')
    );
  }, [showModal]);

  useEffect(() => {
    if (!showModal) {
      stopCamera();
      setCapturedPhoto(null);
      setQrCode('');
      return;
    }

    if (modalTab === 'selfie' && !capturedPhoto) {
      startCamera();
    } else if (modalTab === 'qr' && !qrCode) {
      startCamera();
    }
  }, [showModal, modalTab, capturedPhoto, qrCode, startCamera, stopCamera]);

  // Live QR scanner loop when modalTab === 'qr' and camera is active
  useEffect(() => {
    if (!showModal || modalTab !== 'qr' || !cameraActive || qrCode) return undefined;

    let rafId = null;
    let lastScan = 0;
    const scanCanvas = document.createElement('canvas');
    const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });

    const tick = (now) => {
      const video = videoRef.current;
      if (video && video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
        if (now - lastScan >= 150) {
          lastScan = now;
          scanCanvas.width = video.videoWidth;
          scanCanvas.height = video.videoHeight;
          scanCtx.drawImage(video, 0, 0, scanCanvas.width, scanCanvas.height);
          const imgData = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
          const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (decoded?.data) {
            setQrCode(decoded.data);
            stopCamera();
            return;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [showModal, modalTab, cameraActive, qrCode, stopCamera]);

  const openAttendance = () => {
    if (sudahSelesai) {
      alert('Absensi hari ini sudah selesai.');
      return;
    }
    if (isWaitingWfaApproval) {
      alert('Pengajuan absen pulang WFA Anda masih menunggu persetujuan pimpinan.');
      return;
    }

    setJenis(today?.tipe || 'WFO');
    setPulangTipe(isWfaRejected ? 'WFO' : (today?.tipe === 'WFA' ? 'WFA' : 'WFO'));
    setWfaAlasan('');
    setWfaError('');
    setEarlyLeaveReason('');
    setEarlyLeaveError('');
    setModalTab('selfie');
    setCapturedPhoto(null);
    setQrCode('');
    setShowModal(true);
  };

  const handleTabChange = tab => {
    setModalTab(tab);
    setCapturedPhoto(null);
    setQrCode('');
    startCamera();
  };

  const handleSubmit = async () => {
  if (submitting) return;

  // Cek realisasi sebelum melakukan absen pulang
  if (isPulang) {
    const pemeriksaan = cekRealisasiHarian(todayDateStr);

    if (!pemeriksaan.bolehAbsenPulang) {
      alert(pemeriksaan.pesan);
      return;
    }
  }

    if (modalTab === 'selfie' && !capturedPhoto) {
      alert('Ambil foto terlebih dahulu.');
      return;
    }

    if (modalTab === 'qr' && !qrCode.trim()) {
      alert('Masukkan kode QR terlebih dahulu.');
      return;
    }

    if (isPulang && canRequestWfaPulang && pulangTipe === 'WFA' && !wfaAlasan.trim()) {
      setWfaError('Alasan pulang WFA wajib diisi dan tidak boleh kosong.');
      return;
    }
    if (isEarlyWfoRequest && !earlyLeaveReason.trim()    ) {
    setEarlyLeaveError('Alasan pulang lebih awal wajib diisi    .');
    return;
    }

    setSubmitting(true);

    try {
      const now = new Date();
      const jamSekarang = clock(now);
      const tanggalSekarang = todayKey();
      const metode = modalTab === 'selfie' ? 'Selfie' : 'QR';

      let updatedToday;
      let updatedRecords = [...records];

      try {
        if (isPulang) {
          const res = await submitAbsenPulangApi({
            user_id: profile?.id,
            email: profile?.email,
            metode,
            pulang_tipe: isWfaRejected ? 'WFO' : pulangTipe,
           wfa_alasan: pulangTipe === 'WFA' ? wfaAlasan.trim() : null,
           early_leave_reason: isEarlyWfoRequest ? earlyLeaveReason.trim() : null,
           qr_code: modalTab === 'qr' ? qrCode.trim() : null,
            foto: capturedPhoto,
          });
          updatedToday = res.today;
          updatedRecords = updatedRecords.map(record =>
            record.tanggal === tanggalSekarang ? res.record : record
          );
        } else {
          const res = await submitAbsenMasukApi({
            user_id: profile?.id,
            email: profile?.email,
            tipe: jenis,
            metode,
            lokasi: location,
            qr_code: modalTab === 'qr' ? qrCode.trim() : null,
            foto: capturedPhoto,
          });
          updatedToday = res.today;
          updatedRecords = [res.record, ...updatedRecords];
        }
      } catch (apiErr) {
        if (!(apiErr instanceof TypeError)) {
          alert(apiErr.message || 'Gagal menyimpan absensi.');
          setSubmitting(false);
          return;
        }
        // Offline fallback when backend server isn't running
        if (isPulang) {
          const chosenPulangTipe = isWfaRejected ? 'WFO' : pulangTipe;
          if (today?.tipe === 'WFO' && chosenPulangTipe === 'WFA') {
            const cleanReason = wfaAlasan.trim();
            updatedToday = {
              ...today,
              keluar: null,
              pulangTipe: 'WFA',
              wfaAlasan: cleanReason,
              wfaJamRequest: jamSekarang,
              wfaStatus: 'Menunggu Persetujuan',
              wfaCatatanPenolakan: null,
              fotoKeluar: capturedPhoto,
              metodeKeluar: metode,
            };

            const existingWfa = readStorageJson(WFA_REQUESTS_KEY, []);
            const nextWfa = [
              {
                id: today?.id || Date.now(),
                user_id: profile?.id || 1,
                email: profile?.email || '',
                name: profile?.name || 'Anggota Tim',
                divisi: profile?.divisi || 'Tim',
                tanggal: tanggalSekarang,
                masuk: today?.masuk || '09:00',
                keluar: '—',
                wfa_jam_request: jamSekarang,
                wfa_alasan: cleanReason,
                wfa_status: 'Menunggu Persetujuan',
                wfa_catatan_penolakan: null,
                foto_keluar: capturedPhoto,
              },
              ...existingWfa.filter(
                w => !(w.tanggal === tanggalSekarang && (w.email || '').toLowerCase() === (profile?.email || '').toLowerCase())
              ),
            ];
            writeStorageJson(WFA_REQUESTS_KEY, nextWfa);
            window.dispatchEvent(new Event('sihadir_wfa_updated'));

            updatedRecords = updatedRecords.map(record =>
              record.tanggal === tanggalSekarang
                ? {
                    ...record,
                    keluar: '—',
                    pulangTipe: 'WFA',
                    wfaAlasan: cleanReason,
                    wfaJamRequest: jamSekarang,
                    wfaStatus: 'Menunggu Persetujuan',
                    wfaCatatanPenolakan: null,
                  }
                : record
            );
          } else {
            const statusPulang = evaluateClockOutStatus(jamSekarang, activeSchedule);
            updatedToday = {
              ...today,
              keluar: jamSekarang,
              pulangTipe: chosenPulangTipe,
              statusPulang,
              fotoKeluar: capturedPhoto,
              metodeKeluar: metode,
            };

            updatedRecords = updatedRecords.map(record =>
              record.tanggal === tanggalSekarang
                ? {
                    ...record,
                    keluar: jamSekarang,
                    pulangTipe: chosenPulangTipe,
                    statusPulang,
                  }
                : record
            );
          }
        } else {
          const status = evaluateClockInStatus(jamSekarang, activeSchedule);

          updatedToday = {
            tanggal: tanggalSekarang,
            masuk: jamSekarang,
            keluar: null,
            tipe: jenis,
            metode,
            lokasi: location,
            status,
            foto: capturedPhoto,
            fotoKeluar: null,
          };

          updatedRecords = [
            {
              id: Date.now(),
              tanggal: tanggalSekarang,
              masuk: jamSekarang,
              keluar: '—',
              tipe: jenis,
              metode,
              lokasi: location,
              status,
              foto: capturedPhoto,
            },
            ...updatedRecords,
          ];
        }
      }

      setToday(updatedToday);
      setRecords(updatedRecords);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedToday));

      const savedRecords = updatedRecords.filter(
        record => !DUMMY_RECORDS.some(dummy => dummy.id === record.id)
      );

      localStorage.setItem(RECORDS_KEY, JSON.stringify(savedRecords));

      setShowModal(false);
      setCapturedPhoto(null);
      setQrCode('');

      if (!isPulang) {
        onAfterAbsenMasuk?.();
      }
    } catch (error) {
      console.error(error);
      alert('Terjadi kesalahan saat menyimpan absensi.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRecords = records.filter(record => {
    if (filter === 'Semua') return true;
    return record.tipe === filter || record.metode === filter;
  });

  const totalHadir = records.filter(record =>
    ['WFO', 'WFA'].includes(record.tipe)
  ).length;

  const totalTepatWaktu = records.filter(
    record => record.status === 'Tepat Waktu'
  ).length;

  const totalTerlambat = records.filter(
    record => record.status === 'Terlambat'
  ).length;

  return (
    <div className="page-body laporan-page">
      {/* Top Header */}
      <div className="laporan-top-card card">
        <div className="laporan-top-left">
          <div className="laporan-title-row">
            <h2>Absensi Kehadiran</h2>
            <span className={`badge-pill ${sudahSelesai ? 'badge-success' : isWaitingWfaApproval ? 'badge-warning' : isWfaRejected ? 'badge-danger' : today?.masuk ? 'badge-info' : 'badge-warning'}`}>
              {sudahSelesai
                ? 'Selesai Hari Ini'
                : isWaitingWfaApproval
                  ? 'Menunggu Persetujuan WFA'
                  : isWfaRejected
                    ? 'WFA Ditolak · Wajib Pulang WFO'
                    : today?.masuk
                      ? 'Sudah Absen Masuk'
                      : 'Belum Absen'}
            </span>
          </div>
          <p className="laporan-subtitle">
            Jadwal {activeSchedule.group} ({activeSchedule.day_type}): <strong>{activeSchedule.jam_masuk} – {activeSchedule.jam_pulang} WIB</strong>. Absensi di luar jam kerja otomatis tercatat sebagai Terlambat, Pulang Lebih Awal, atau Lembur.
          </p>
        </div>

        {sudahSelesai ? (
          <span className="badge-pill badge-success" style={{ padding: '10px 18px', fontSize: '0.88rem' }}>
            Absensi Lengkap Hari Ini
          </span>
        ) : isWaitingWfaApproval ? (
          <span className="badge-pill badge-warning" style={{ padding: '10px 18px', fontSize: '0.88rem' }}>
            Menunggu Persetujuan WFA ({today?.wfaJamRequest || today?.wfa_jam_request || '--:--'})
          </span>
        ) : (
          <button type="button" className="btn btn-primary btn-lg" onClick={openAttendance}>
            {isWfaRejected ? 'Absen Pulang WFO Sekarang' : isPulang ? 'Absen Pulang Sekarang' : 'Absen Masuk Sekarang'}
          </button>
        )}
      </div>

      {isWfaRejected && (
        <div className="profil-alert error" style={{ marginBottom: 0 }}>
          <strong>Pengajuan Absen Pulang WFA Ditolak:</strong>{' '}
          {activeWfaCatatan || 'Silakan lakukan absen pulang WFO langsung di kantor.'}
        </div>
      )}

      {/* Today Status Card */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Ringkasan Absensi Hari Ini</h3>
            <p className="card-subtitle">
              {formatTanggal(todayKey())} · Jadwal {activeSchedule.jam_masuk} – {activeSchedule.jam_pulang} WIB
            </p>
          </div>
          <span className={`badge-pill ${sudahSelesai ? 'badge-success' : today?.masuk ? 'badge-info' : 'badge-warning'}`}>
            {sudahSelesai
              ? (today?.statusPulang || today?.status_pulang || 'Selesai')
              : isWaitingWfaApproval
                ? 'Menunggu Persetujuan WFA'
                : today?.masuk
                  ? 'Sedang Bekerja'
                  : 'Menunggu Presensi'}
          </span>
        </div>

        <div className="card-body">
          <div className="laporan-summary-strip">
            <div className="laporan-sum-pill sky">
              <span className="lbl">Jenis Kehadiran</span>
              <span className="num" style={{ fontSize: '1.1rem' }}>
                {today?.tipe ? `${today.tipe}${today?.pulangTipe || today?.pulang_tipe ? ` → ${today.pulangTipe || today.pulang_tipe}` : ''}` : 'Belum dipilih'}
              </span>
            </div>
            <div className="laporan-sum-pill mint">
              <span className="lbl">Absen Masuk</span>
              <span className="num" style={{ fontSize: '1.2rem' }}>{today?.masuk || '--:--'}</span>
            </div>
            <div className="laporan-sum-pill lavender">
              <span className="lbl">Absen Pulang</span>
              <span className="num" style={{ fontSize: '1.2rem' }}>
                {today?.keluar || (isWaitingWfaApproval ? `Req ${today?.wfaJamRequest || today?.wfa_jam_request}` : '--:--')}
              </span>
            </div>
            <div className="laporan-sum-pill peach">
              <span className="lbl">Status Masuk / WFA</span>
              <span className="num" style={{ fontSize: '1rem' }}>
                {activeWfaStatus || today?.status || 'Belum Absen'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Monthly Summary Strip */}
      <div className="absen-summary-row" style={{ marginBottom: 0 }}>
        <div className="absen-sum-card mint">
          <div className="sum-val" style={{ color: 'var(--success)' }}>{totalHadir}</div>
          <div className="sum-lbl"><span className="sum-dot" style={{ background: 'var(--success)' }} />Total Kehadiran</div>
        </div>
        <div className="absen-sum-card sky">
          <div className="sum-val" style={{ color: 'var(--info)' }}>{totalTepatWaktu}</div>
          <div className="sum-lbl"><span className="sum-dot" style={{ background: 'var(--info)' }} />Tepat Waktu</div>
        </div>
        <div className="absen-sum-card pink">
          <div className="sum-val" style={{ color: 'var(--danger)' }}>{totalTerlambat}</div>
          <div className="sum-lbl"><span className="sum-dot" style={{ background: 'var(--danger)' }} />Terlambat</div>
        </div>
        <div className="absen-sum-card peach">
          <div className="sum-val" style={{ color: 'var(--primary-deep)' }}>{records.length}</div>
          <div className="sum-lbl"><span className="sum-dot" style={{ background: 'var(--primary)' }} />Total Catatan</div>
        </div>
      </div>

      {/* History Table Card */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Riwayat Absensi</h3>
            <p className="card-subtitle">Daftar catatan kehadiran Anda berdasarkan tipe dan metode</p>
          </div>
          <span className="badge-pill badge-muted">{filteredRecords.length} Data</span>
        </div>

        <div className="card-body">
          <div className="absen-filter-row">
            {TIPE_OPTIONS.map(option => (
              <button
                key={option}
                type="button"
                className={`filter-chip ${filter === option ? 'active' : ''}`}
                onClick={() => setFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="data-table-wrap">
            {filteredRecords.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Jenis</th>
                    <th>Masuk</th>
                    <th>Pulang</th>
                    <th>Metode</th>
                    <th>Status</th>
                    <th>Detail</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRecords.map(record => {
                    const recWfa = record.wfaStatus || record.wfa_status;
                    const recPulangStatus = record.statusPulang || record.status_pulang;
                    return (
                      <tr key={record.id}>
                        <td>{formatTanggal(record.tanggal)}</td>
                        <td>
                          <span className={`badge-pill ${record.tipe === 'WFA' ? 'badge-info' : record.tipe === 'Izin' ? 'badge-warning' : 'badge-primary'}`}>
                            {record.tipe}
                          </span>
                        </td>
                        <td><strong>{record.masuk}</strong></td>
                        <td>
                          <div>{record.keluar !== '—' ? record.keluar : (recWfa ? `Req ${record.wfaJamRequest || record.wfa_jam_request || ''}` : '—')}</div>
                          {recPulangStatus && (
                            <span className={`badge-pill ${pulangStatusBadgeClass(recPulangStatus)}`} style={{ marginTop: 4 }}>
                              {recPulangStatus}
                            </span>
                          )}
                        </td>
                        <td>{record.metode}</td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                            <span
                              className={`badge-pill ${
                                record.status === 'Tepat Waktu'
                                  ? 'badge-success'
                                  : record.status === 'Terlambat'
                                    ? 'badge-danger'
                                    : 'badge-warning'
                              }`}
                            >
                              {record.status}
                            </span>
                            {recWfa && (
                              <span className={`badge-pill ${wfaBadgeClass(recWfa)}`}>
                                {recWfa}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setDetail(record)}
                          >
                            Lihat
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <p>Belum ada riwayat absensi untuk filter ini.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {showModal && (
        <div
          className="modal-overlay"
          onClick={e => e.target === e.currentTarget && setShowModal(false)}
        >
          <div className="modal-box">
            <button
              type="button"
              className="modal-close"
              onClick={() => setShowModal(false)}
            >
              ✕
            </button>

            <h3 className="modal-title">
              {isPulang ? 'Absen Pulang' : 'Absen Masuk'}
            </h3>

            <p className="modal-subtitle">
              Lengkapi data absensi sebelum mengirim.
            </p>

            {!isPulang && (
              <div className="profile-form-group">
                <label>Jenis Kehadiran</label>

                <div style={{ display: 'flex', gap: 10 }}>
                  {['WFO', 'WFA'].map(option => (
                    <button
                      key={option}
                      type="button"
                      className={`btn ${jenis === option ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setJenis(option)}
                      style={{ flex: 1 }}
                    >
                      {option}
                    </button>
                  ))}
                </div>

                <p className="card-subtitle" style={{ marginTop: 6 }}>
                  {jenis === 'WFO'
                    ? 'Work From Office — bekerja dari kantor.'
                    : 'Work From Anywhere — bekerja dari lokasi lain.'}
                </p>
              </div>
            )}

            {isPulang && canRequestWfaPulang && (
              <div className="profile-form-group">
                <label>Metode Absen Pulang</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['WFO', 'WFA'].map(option => (
                    <button
                      key={option}
                      type="button"
                      className={`btn ${pulangTipe === option ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => {
                        setPulangTipe(option);
                        setWfaError('');
                      }}
                      style={{ flex: 1 }}
                    >
                      Pulang {option}
                    </button>
                  ))}
                </div>
                <p className="card-subtitle" style={{ marginTop: 6 }}>
                  {pulangTipe === 'WFA'
                    ? 'Permintaan pulang WFA akan dikirim ke Pimpinan dengan status Menunggu Persetujuan.'
                    : 'Absen pulang langsung di kantor (WFO).'}
                </p>

                {pulangTipe === 'WFA' && (
                  <div style={{ marginTop: 10 }}>
                    <label htmlFor="wfa-alasan-input">Alasan Pulang WFA *</label>
                    <textarea
                      id="wfa-alasan-input"
                      rows={3}
                      className="profile-input"
                      placeholder="Jelaskan alasan memilih absen pulang WFA (wajib diisi)..."
                      value={wfaAlasan}
                      onChange={e => {
                        setWfaAlasan(e.target.value);
                        if (wfaError) setWfaError('');
                      }}
                    />
                    {wfaError && <div className="pim-error-text">{wfaError}</div>}
                  </div>
                )}
              </div>
            )}
            {isEarlyWfoRequest && (
  <div className="profile-form-group" style={{ marginBottom: 16 }}>
    <label htmlFor="early-leave-reason">
      Alasan Pulang Lebih Awal *
    </label>

    <textarea
      id="early-leave-reason"
      rows={3}
      className="profile-input"
      placeholder="Jelaskan alasan Anda pulang lebih awal (wajib diisi)..."
      value={earlyLeaveReason}
      onChange={e => {
        setEarlyLeaveReason(e.target.value);
        if (earlyLeaveError) setEarlyLeaveError('');
      }}
    />

    {earlyLeaveError && (
      <div className="pim-error-text">
        {earlyLeaveError}
      </div>
    )}

    <p className="card-subtitle" style={{ marginTop: 6 }}>
      Pengajuan pulang lebih awal akan dikirim kepada Pimpinan
      untuk mendapatkan persetujuan.
    </p>
  </div>
)}
            {isPulang && isWfaRejected && (
              <div className="profil-alert error" style={{ marginBottom: 14 }}>
                Pengajuan pulang WFA ditolak. Anda wajib memilih metode <strong>Pulang WFO</strong>.
              </div>
            )}

            <div className="modal-tabs">
              <button
                type="button"
                className={`modal-tab ${modalTab === 'selfie' ? 'active' : ''}`}
                onClick={() => handleTabChange('selfie')}
              >
                Kamera
              </button>

              <button
                type="button"
                className={`modal-tab ${modalTab === 'qr' ? 'active' : ''}`}
                onClick={() => handleTabChange('qr')}
              >
                QR Code
              </button>
            </div>

            {modalTab === 'selfie' ? (
              <div>
                {capturedPhoto ? (
                  <>
                    <img
                      src={capturedPhoto}
                      alt="Foto absensi"
                      className="preview-img"
                    />

                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ width: '100%', marginTop: 10 }}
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
                  <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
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
                      onClick={capturePhoto}
                    >
                      Ambil Foto
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div>
                {qrCode ? (
                  <div className="profil-alert success" style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>QR Code Terdeteksi</div>
                        <strong style={{ fontSize: '0.98rem', wordBreak: 'break-all' }}>{qrCode}</strong>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setQrCode('');
                          startCamera();
                        }}
                      >
                        Scan Ulang
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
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
                          <p>Menyiapkan kamera pemindai QR...</p>
                        </div>
                      )}

                      {cameraActive && <div className="camera-frame" />}
                    </div>

                    {cameraActive && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                        <span className="card-subtitle" style={{ margin: 0 }}>
                          Arahkan kamera ke QR Code absensi...
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setFlipHorizontal(v => !v)}
                        >
                          {flipHorizontal ? 'Orientasi: Dibalik' : 'Normal (Non-Mirror)'}
                        </button>
                      </div>
                    )}
                  </>
                )}

                <div className="profile-form-group" style={{ marginBottom: 10 }}>
                  <label htmlFor="qr-image-upload">Atau unggah gambar QR Code yang sudah didownload</label>
                  <input
                    id="qr-image-upload"
                    className="profile-input"
                    type="file"
                    accept="image/*"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const img = new Image();
                        img.onload = () => {
                          const canvas = document.createElement('canvas');
                          canvas.width = img.width;
                          canvas.height = img.height;
                          const ctx = canvas.getContext('2d');
                          ctx.drawImage(img, 0, 0);
                          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                          const decoded = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
                          if (decoded?.data) {
                            setQrCode(decoded.data);
                            stopCamera();
                          } else {
                            alert('QR Code tidak terbaca dari gambar tersebut. Pastikan gambar jelas.');
                          }
                        };
                        img.src = reader.result;
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="profile-form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="qr-manual-input">Atau masukkan kode QR manual</label>
                  <input
                    id="qr-manual-input"
                    className="profile-input"
                    type="text"
                    placeholder="Otomatis terisi saat scan, atau ketik manual"
                    value={qrCode}
                    onChange={e => setQrCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="location-info" style={{ marginTop: 14 }}>
              <span>Lokasi: <strong>{location}</strong></span>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowModal(false)}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn btn-primary"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Menyimpan...' : 'Kirim Absensi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div
          className="modal-overlay"
          onClick={e => e.target === e.currentTarget && setDetail(null)}
        >
          <div className="modal-box">
            <button type="button" className="modal-close" onClick={() => setDetail(null)}>
              ✕
            </button>

            <h3 className="modal-title">Detail Absensi</h3>
            <p className="modal-subtitle">{formatTanggal(detail.tanggal)}</p>

            <div className="today-info-list">
              {[
                ['Jenis Masuk', detail.tipe],
                ['Absen Masuk', detail.masuk],
                ['Absen Pulang', detail.keluar],
                ['Status Masuk', detail.status],
                ...(detail.statusPulang || detail.status_pulang
                  ? [['Status Pulang', detail.statusPulang || detail.status_pulang]]
                  : []),
                ...(detail.wfaStatus || detail.wfa_status
                  ? [['Status Pulang WFA', detail.wfaStatus || detail.wfa_status]]
                  : []),
                ...(detail.wfaAlasan || detail.wfa_alasan
                  ? [['Alasan Pulang WFA', detail.wfaAlasan || detail.wfa_alasan]]
                  : []),
                ...(detail.wfaCatatanPenolakan || detail.wfa_catatan_penolakan
                  ? [['Catatan Penolakan WFA', detail.wfaCatatanPenolakan || detail.wfa_catatan_penolakan]]
                  : []),
                ['Metode', detail.metode],
                ['Lokasi', detail.lokasi],
              ].map(([lbl, val]) => (
                <div className="today-info-row" key={lbl} style={{ padding: '10px 0' }}>
                  <span className="today-info-label">{lbl}</span>
                  <span className="today-info-val">{val}</span>
                </div>
              ))}
            </div>

            {detail.foto && (
              <div style={{ marginTop: 14 }}>
                <p style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 6 }}>Foto Bukti:</p>
                <img
                  src={detail.foto}
                  alt="Foto bukti absensi"
                  className="preview-img"
                />
              </div>
            )}

            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setDetail(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
