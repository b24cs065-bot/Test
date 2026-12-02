import React, { useState, useEffect } from 'react';
import { FileText, Download, Eye, Paperclip, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function EvidenceViewer({ attachments = [], complaintId, type = 'student' }) {
  const [preview, setPreview] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const { showToast } = useToast();

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const fetchProtectedFile = async (att, mode = 'view') => {
    try {
      setLoadingId(att._id);
      const response = await api.get(`/files/${type}/${complaintId}/${att._id}`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: att.mimeType });
      const url = URL.createObjectURL(blob);

      if (mode === 'download') {
        const a = document.createElement('a');
        a.href = url;
        a.download = att.originalName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } else {
        if (preview?.url) URL.revokeObjectURL(preview.url);
        setPreview({ url, name: att.originalName, mimeType: att.mimeType });
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to access protected attachment.', 'error');
    } finally {
      setLoadingId(null);
    }
  };

  if (!attachments || attachments.length === 0) {
    return (
      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '10px 0' }}>
        No supporting evidence files attached.
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {attachments.map((att) => (
          <div
            key={att._id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
              background: '#FAFBFD',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              {att.mimeType?.startsWith('image/') ? (
                <Paperclip size={16} color="var(--brand-red)" />
              ) : (
                <FileText size={16} color="var(--brand-orange)" />
              )}
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {att.originalName}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {(att.size / 1024).toFixed(1)} KB • Protected access
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loadingId === att._id}
                onClick={() => fetchProtectedFile(att, 'view')}
              >
                <Eye size={14} /> Preview
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loadingId === att._id}
                onClick={() => fetchProtectedFile(att, 'download')}
              >
                <Download size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {preview && (
        <div className="modal-backdrop" onClick={() => setPreview(null)}>
          <div className="modal-panel" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <strong style={{ fontSize: '0.95rem' }}>{preview.name}</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPreview(null)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: 16, maxHeight: '75vh', overflow: 'auto', textAlign: 'center', background: '#111827' }}>
              {preview.mimeType?.startsWith('image/') ? (
                <img src={preview.url} alt={preview.name} style={{ maxWidth: '100%', maxHeight: '68vh', borderRadius: 6 }} />
              ) : (
                <iframe
                  src={preview.url}
                  title={preview.name}
                  style={{ width: '100%', height: '65vh', border: 'none', background: '#fff' }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
