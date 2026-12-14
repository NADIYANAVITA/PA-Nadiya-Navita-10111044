import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { buildUserQrPayload } from './utils/workConfig';

export default function AccountQrCard({ user, compact = false }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const payload = useMemo(() => buildUserQrPayload(user), [user]);

  useEffect(() => {
    let active = true;
    if (!payload) return undefined;
    QRCode.toDataURL(payload, {
      width: 360,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(url => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [payload]);

  const handleDownloadQr = () => {
    if (!qrDataUrl || !user) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 460;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#4f46e5';
      ctx.fillRect(0, 0, canvas.width, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('QR CODE ABSENSI SIHADIR', canvas.width / 2, 40);

      ctx.drawImage(img, 50, 84, 360, 360);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(user.name || 'Karyawan', canvas.width / 2, 474);

      ctx.fillStyle = '#475569';
      ctx.font = '16px sans-serif';
      const sub = `${user.nip || user.username || 'TIM'} · ${user.divisi || user.jabatan || ''}`.replace(/ · $/, '');
      ctx.fillText(sub, canvas.width / 2, 504);

      ctx.fillStyle = '#64748b';
      ctx.font = '13px sans-serif';
      ctx.fillText('Gunakan QR ini pada menu Absensi (Tab QR Code)', canvas.width / 2, 534);

      const safeName = String(user.name || 'akun').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const link = document.createElement('a');
      link.download = `QR-Absensi-${safeName}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = qrDataUrl;
  };

  if (!user) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: compact ? 'row' : 'column',
        alignItems: 'center',
        gap: 14,
        padding: compact ? 14 : 20,
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: 14,
      }}
    >
      {qrDataUrl ? (
        <img
          src={qrDataUrl}
          alt={`QR Code ${user.name}`}
          style={{
            width: compact ? 110 : 180,
            height: compact ? 110 : 180,
            background: '#ffffff',
            padding: 8,
            borderRadius: 12,
            border: '1px solid #cbd5e1',
          }}
        />
      ) : (
        <div
          style={{
            width: compact ? 110 : 180,
            height: compact ? 110 : 180,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#fff',
            borderRadius: 12,
            color: '#64748b',
            fontSize: '0.8rem',
          }}
        >
          Membuat QR...
        </div>
      )}

      <div style={{ textAlign: compact ? 'left' : 'center', flex: 1 }}>
        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.96rem' }}>
          QR Code Absensi — {user.name}
        </div>
        <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: 4 }}>
          {user.nip ? `ID: ${user.nip} · ` : ''}
          {user.divisi || 'Tim'} ({user.jabatan || user.role || 'Anggota'})
        </div>
        <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 4, wordBreak: 'break-all' }}>
          Kode: <code>{payload}</code>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ marginTop: 10 }}
          onClick={handleDownloadQr}
          disabled={!qrDataUrl}
        >
          Download QR Code (PNG)
        </button>
      </div>
    </div>
  );
}
