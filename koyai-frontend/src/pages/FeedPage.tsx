import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { videoAPI } from '../services/api';
import VideoCard from '../components/VideoCard';
import CommentSheet from '../components/CommentSheet';

interface Video {
  id: number;
  filename: string;
  caption: string;
  user_id: number;
  username: string;
  display_name: string;
  avatar_url: string;
  likes_count: number;
  comments_count: number;
  is_liked: boolean;
  created_at: string;
}

export default function FeedPage() {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<Video[]>([]);
  const [, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [commentVideoId, setCommentVideoId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadVideos = useCallback(async (pageNum: number) => {
    try {
      const res = await videoAPI.getFeed(pageNum);
      const newVideos = res.data.videos;
      if (pageNum === 1) {
        setVideos(newVideos);
      } else {
        setVideos((prev) => [...prev, ...newVideos]);
      }
      setHasMore(newVideos.length === 10);
    } catch (err) {
      console.error('Failed to load feed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVideos(1);
  }, [loadVideos]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const scrollTop = container.scrollTop;
    const itemHeight = container.clientHeight;
    const newIndex = Math.round(scrollTop / itemHeight);

    if (newIndex !== activeIndex) {
      setActiveIndex(newIndex);
    }

    // Load more when near bottom
    if (hasMore && scrollTop + itemHeight * 2 >= container.scrollHeight) {
      setPage((prev) => {
        const next = prev + 1;
        loadVideos(next);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading videos...</p>
        </div>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="h-screen bg-black flex items-center justify-center px-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">🎬</span>
          </div>
          <h2 className="text-white text-xl font-bold mb-2">No videos yet</h2>
          <p className="text-gray-400 mb-6">Be the first to share a video!</p>
          <button
            onClick={() => navigate('/upload')}
            className="bg-pink-500 text-white px-6 py-3 rounded-full font-semibold"
          >
            Upload Video
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        className="h-screen w-full overflow-y-scroll snap-y snap-mandatory"
        onScroll={handleScroll}
      >
        {videos.map((video, index) => (
          <div key={video.id} className="h-screen w-full">
            <VideoCard
              video={video}
              isActive={index === activeIndex}
              onCommentClick={setCommentVideoId}
              onProfileClick={(userId) => navigate(`/profile/${userId}`)}
            />
          </div>
        ))}
      </div>

      <CommentSheet videoId={commentVideoId} onClose={() => setCommentVideoId(null)} />
    </>
  );
}
