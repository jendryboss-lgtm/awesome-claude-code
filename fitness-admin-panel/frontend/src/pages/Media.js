import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import '../styles/Pages.css';

const Media = () => {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchMedia();
  }, []);

  const fetchMedia = async () => {
    try {
      const response = await api.get('/media');
      setMedia(response.data);
    } catch (error) {
      console.error('Failed to fetch media:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const formData = new FormData();

    if (files.length === 1) {
      formData.append('file', files[0]);
      try {
        await api.post('/media/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        fetchMedia();
      } catch (error) {
        alert('Failed to upload file');
      }
    } else {
      for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
      }
      try {
        await api.post('/media/upload-multiple', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        fetchMedia();
      } catch (error) {
        alert('Failed to upload files');
      }
    }

    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this file?')) {
      try {
        await api.delete(`/media/${id}`);
        fetchMedia();
      } catch (error) {
        alert('Failed to delete file');
      }
    }
  };

  const copyUrl = (path) => {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard.writeText(url);
    alert('URL copied to clipboard!');
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h3>Media Library</h3>
        <div className="upload-section">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUpload}
            multiple
            accept="image/*,video/*,.pdf"
            style={{ display: 'none' }}
          />
          <button
            className="btn-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading media...</div>
      ) : (
        <div className="media-grid">
          {media.map((item) => (
            <div key={item.id} className="media-card">
              <div className="media-preview">
                {item.file_type === 'image' ? (
                  <img src={item.file_path} alt={item.original_name} />
                ) : item.file_type === 'video' ? (
                  <video src={item.file_path} />
                ) : (
                  <div className="file-icon">
                    {item.mime_type?.includes('pdf') ? '📄' : '📁'}
                  </div>
                )}
              </div>
              <div className="media-info">
                <p className="filename" title={item.original_name}>
                  {item.original_name}
                </p>
                <p className="file-meta">
                  {formatFileSize(item.file_size)} | {item.file_type}
                </p>
                <div className="media-actions">
                  <button onClick={() => copyUrl(item.file_path)}>Copy URL</button>
                  <button className="danger" onClick={() => handleDelete(item.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && media.length === 0 && (
        <div className="empty-state">
          <p>No media files uploaded yet.</p>
          <p>Click "Upload Files" to add images, videos, or documents.</p>
        </div>
      )}
    </div>
  );
};

export default Media;
