import { useEffect, useState } from 'react';
import mammoth from 'mammoth';

function dataUrlToUint8Array(dataUrl) {
  const parts = String(dataUrl).split(',');
  const base64 = parts[1] || '';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function detectFileKind(doc) {
  const name = (doc?.name || '').toLowerCase();
  const type = (doc?.type || '').toLowerCase();

  if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(name)) {
    return 'image';
  }
  if (type === 'application/pdf' || name.endsWith('.pdf')) {
    return 'pdf';
  }
  if (
    type.includes('wordprocessingml') ||
    name.endsWith('.docx')
  ) {
    return 'docx';
  }
  if (type === 'application/msword' || name.endsWith('.doc')) {
    return 'doc';
  }
  return 'other';
}

export default function DocumentPreviewModal({ doc, onClose }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [docxHtml, setDocxHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [parseError, setParseError] = useState('');

  const kind = doc ? detectFileKind(doc) : 'other';

  useEffect(() => {
    if (!doc?.dataUrl) {
      setBlobUrl('');
      setDocxHtml('');
      setParseError('');
      return undefined;
    }

    let revokedUrl = '';
    let cancelled = false;

    try {
      const bytes = dataUrlToUint8Array(doc.dataUrl);
      const mime = doc.type || (kind === 'pdf' ? 'application/pdf' : 'application/octet-stream');
      const blob = new Blob([bytes], { type: mime });
      revokedUrl = URL.createObjectURL(blob);
      setBlobUrl(revokedUrl);

      if (kind === 'docx') {
        setLoading(true);
        setParseError('');
        mammoth
          .convertToHtml({ arrayBuffer: bytes.buffer })
          .then(result => {
            if (!cancelled) {
              setDocxHtml(result.value || '<p>(Dokumen Word kosong)</p>');
            }
          })
          .catch(() => {
            if (!cancelled) {
              setParseError('Tidak dapat merender isi file Word ini secara langsung. Silakan unduh untuk membukanya.');
            }
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      } else {
        setDocxHtml('');
        setParseError('');
      }
    } catch {
      setBlobUrl(doc.dataUrl);
      setParseError('Format data dokumen tidak valid untuk pratinjau langsung.');
    }

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [doc, kind]);

  if (!doc) return null;

  const downloadHref = blobUrl || doc.dataUrl;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={() => onClose?.()}
      style={{ zIndex: 1300 }}
    >
      <div
        className="modal-box"
        style={{ maxWidth: 780, width: '94%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <h3 className="modal-title" style={{ margin: 0, wordBreak: 'break-word' }}>
              {doc.name || 'Dokumen Pendukung'}
            </h3>
            {doc.size && (
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                {doc.size} {doc.type ? `· ${doc.type}` : ''}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {downloadHref && kind === 'pdf' && (
              <a
                href={downloadHref}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm"
              >
                Buka di Tab Baru
              </a>
            )}
            {downloadHref && (
              <a
                href={downloadHref}
                download={doc.name || 'dokumen'}
                className="btn btn-primary btn-sm"
              >
                Unduh
              </a>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onClose?.()}>
              Tutup
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'auto', minHeight: 240 }}>
          {!doc.dataUrl ? (
            <div style={{ padding: 28, textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: 10 }}>
              Isi file tidak tersimpan pada data demo/lama ini. Silakan unggah dokumen baru saat pengajuan.
            </div>
          ) : kind === 'image' ? (
            <div style={{ textAlign: 'center', background: '#f8fafc', padding: 12, borderRadius: 10 }}>
              <img
                src={doc.dataUrl}
                alt={doc.name}
                style={{ maxWidth: '100%', maxHeight: '66vh', borderRadius: 8, objectFit: 'contain' }}
              />
            </div>
          ) : kind === 'pdf' ? (
            blobUrl ? (
              <iframe
                src={blobUrl}
                title={doc.name || 'Preview PDF'}
                style={{ width: '100%', height: '66vh', border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff' }}
              />
            ) : (
              <div style={{ padding: 24, textAlign: 'center' }}>Memuat pratinjau PDF...</div>
            )
          ) : kind === 'docx' ? (
            loading ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                Membaca isi dokumen Word...
              </div>
            ) : parseError ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                <p>{parseError}</p>
                {downloadHref && (
                  <a href={downloadHref} download={doc.name} className="btn btn-primary" style={{ marginTop: 10 }}>
                    Unduh Dokumen
                  </a>
                )}
              </div>
            ) : (
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '24px 28px',
                  maxHeight: '64vh',
                  overflow: 'auto',
                  color: '#1e293b',
                  lineHeight: 1.65,
                  fontSize: '0.94rem',
                }}
                dangerouslySetInnerHTML={{ __html: docxHtml }}
              />
            )
          ) : (
            <div style={{ padding: 28, textAlign: 'center', background: '#f8fafc', borderRadius: 10 }}>
              <p style={{ marginBottom: 12, color: '#475569' }}>
                {kind === 'doc'
                  ? 'Format Word lama (.doc) tidak dapat dirender langsung di browser. Silakan unduh untuk membuka di Microsoft Word.'
                  : `Format dokumen (${doc.type || 'file'}) siap diunduh untuk dibuka di perangkat Anda.`}
              </p>
              {downloadHref && (
                <a href={downloadHref} download={doc.name || 'dokumen'} className="btn btn-primary">
                  Unduh {doc.name || 'Dokumen'}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
