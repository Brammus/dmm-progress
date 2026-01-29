import { useRef } from 'react';
import type { MergeResult } from '@dmm/shared/types';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  mainUploadStatus: MergeResult | null;
  altUploadStatus: MergeResult | null;
  onClearMainStatus: () => void;
  onClearAltStatus: () => void;
}

export function FileUpload({
  onFileSelect,
  mainUploadStatus,
  altUploadStatus,
  onClearMainStatus,
  onClearAltStatus
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.endsWith('.md')) {
      onFileSelect(file);
    } else {
      alert('Please select a .md file');
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="file-upload">
      <label htmlFor="md-file" className="upload-label">
        Manual Upload (Optional - normally edit data/main.md and data/alt.md):
      </label>
      <input
        ref={fileInputRef}
        id="md-file"
        type="file"
        accept=".md"
        onChange={handleFileChange}
        className="file-input"
      />
      <p className="upload-hint">
        Files with "alt" in the name → alt account | Other files → main account
      </p>

      {mainUploadStatus && (
        <div className="upload-status main">
          <p>
            <strong>Main:</strong> {mainUploadStatus.added} added, {mainUploadStatus.preserved} preserved,
            {' '}{mainUploadStatus.removed} removed
          </p>
          <button onClick={onClearMainStatus} className="close-btn">✕</button>
        </div>
      )}

      {altUploadStatus && (
        <div className="upload-status alt">
          <p>
            <strong>Alt:</strong> {altUploadStatus.added} added, {altUploadStatus.preserved} preserved,
            {' '}{altUploadStatus.removed} removed
          </p>
          <button onClick={onClearAltStatus} className="close-btn">✕</button>
        </div>
      )}
    </div>
  );
}
