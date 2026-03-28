import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Check } from 'lucide-react';
import { videoAPI } from '../services/api';

export default function UploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected && selected.type.startsWith('video/')) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);

    // Simulate progress
    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 10, 90));
    }, 300);

    try {
      await videoAPI.upload(file, caption);
      setProgress(100);
      clearInterval(interval);
      setTimeout(() => navigate('/'), 500);
    } catch (err) {
      console.error('Upload failed:', err);
      clearInterval(interval);
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <button onClick={() => navigate(-1)} className="text-white">
          <X size={24} />
        </button>
        <h1 className="text-white font-bold text-lg">New Post</h1>
        <button
          onClick={handleUpload}
          disabled={!file || uploading}
          className="text-pink-500 font-semibold disabled:opacity-50"
        >
          {uploading ? 'Posting...' : 'Post'}
        </button>
      </div>

      <div className="px-4 py-6">
        {!file ? (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-[9/16] max-h-96 bg-gray-900 border-2 border-dashed border-gray-700 rounded-2xl flex flex-col items-center justify-center gap-4 hover:border-pink-500 transition"
          >
            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center">
              <Upload size={32} className="text-pink-500" />
            </div>
            <div className="text-center">
              <p className="text-white font-semibold text-lg">Select video</p>
              <p className="text-gray-400 text-sm mt-1">MP4, MOV, or WebM</p>
            </div>
          </button>
        ) : (
          <div className="relative w-full max-h-96 aspect-[9/16] rounded-2xl overflow-hidden bg-gray-900 mx-auto">
            <video
              src={preview}
              className="w-full h-full object-cover"
              controls
              playsInline
            />
            {!uploading && (
              <button
                onClick={() => { setFile(null); setPreview(''); }}
                className="absolute top-3 right-3 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center"
              >
                <X size={18} className="text-white" />
              </button>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Caption */}
        <div className="mt-6">
          <textarea
            placeholder="Write a caption..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            rows={3}
            className="w-full bg-gray-900 border border-gray-700 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-pink-500 placeholder-gray-500 resize-none"
          />
          <p className="text-gray-500 text-xs text-right mt-1">{caption.length}/300</p>
        </div>

        {/* Upload progress */}
        {uploading && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Uploading...</span>
              <span className="text-pink-500 text-sm font-semibold">{progress}%</span>
            </div>
            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-pink-500 to-red-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            {progress === 100 && (
              <div className="flex items-center justify-center gap-2 mt-4 text-green-400">
                <Check size={20} />
                <span>Video posted!</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
