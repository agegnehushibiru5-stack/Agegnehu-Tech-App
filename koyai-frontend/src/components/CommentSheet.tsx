import { useState, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import { videoAPI } from '../services/api';

interface Comment {
  id: number;
  text: string;
  username: string;
  display_name: string;
  avatar_url: string;
  created_at: string;
}

interface CommentSheetProps {
  videoId: number | null;
  onClose: () => void;
}

export default function CommentSheet({ videoId, onClose }: CommentSheetProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (videoId) {
      loadComments();
    }
  }, [videoId]);

  const loadComments = async () => {
    if (!videoId) return;
    setLoading(true);
    try {
      const res = await videoAPI.getComments(videoId);
      setComments(res.data.comments);
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!videoId || !newComment.trim() || sending) return;
    setSending(true);
    try {
      const res = await videoAPI.addComment(videoId, newComment.trim());
      setComments([{ ...res.data, created_at: new Date().toISOString() }, ...comments]);
      setNewComment('');
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setSending(false);
    }
  };

  const timeAgo = (dateStr: string) => {
    const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return `${Math.floor(seconds / 86400)}d`;
  };

  if (!videoId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <div
        className="relative w-full bg-gray-900 rounded-t-3xl max-h-[70vh] flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
          <span className="text-white font-semibold">{comments.length} comments</span>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        {/* Comments list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : comments.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No comments yet. Be the first!</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-sm font-bold">
                    {comment.display_name?.[0]?.toUpperCase() || comment.username[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 text-sm font-semibold">{comment.username}</span>
                    <span className="text-gray-600 text-xs">{timeAgo(comment.created_at)}</span>
                  </div>
                  <p className="text-white text-sm mt-0.5">{comment.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-800 bg-gray-900">
          <input
            type="text"
            placeholder="Add comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 bg-gray-800 text-white rounded-full px-4 py-2.5 text-sm focus:outline-none placeholder-gray-500"
          />
          <button
            onClick={handleSend}
            disabled={!newComment.trim() || sending}
            className="w-10 h-10 bg-pink-500 rounded-full flex items-center justify-center disabled:opacity-50"
          >
            <Send size={18} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
