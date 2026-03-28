import { useState, useRef, useEffect } from 'react';
import { Heart, MessageCircle, Share2, Music, User, Play, Pause } from 'lucide-react';
import { videoAPI } from '../services/api';

interface VideoCardProps {
  video: {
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
  };
  isActive: boolean;
  onCommentClick: (videoId: number) => void;
  onProfileClick: (userId: number) => void;
}

export default function VideoCard({ video, isActive, onCommentClick, onProfileClick }: VideoCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [liked, setLiked] = useState(video.is_liked);
  const [likesCount, setLikesCount] = useState(video.likes_count);
  const [showPlayIcon, setShowPlayIcon] = useState(false);

  useEffect(() => {
    if (!videoRef.current) return;
    if (isActive) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      setIsPlaying(false);
    }
  }, [isActive]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
    setShowPlayIcon(true);
    setTimeout(() => setShowPlayIcon(false), 800);
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await videoAPI.toggleLike(video.id);
      setLiked(res.data.liked);
      setLikesCount(res.data.likes_count);
    } catch (err) {
      console.error('Failed to like:', err);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${video.display_name} on Agegnehu Tech`,
          text: video.caption,
          url: window.location.href,
        });
      } catch {}
    }
  };

  const formatCount = (count: number): string => {
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
    return count.toString();
  };

  return (
    <div className="relative w-full h-full bg-black snap-start snap-always" onClick={togglePlay}>
      <video
        ref={videoRef}
        src={videoAPI.streamUrl(video.filename)}
        className="w-full h-full object-cover"
        loop
        playsInline
        preload="auto"
        muted={false}
      />

      {/* Play/Pause overlay */}
      {showPlayIcon && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-black/40 rounded-full p-5 animate-ping-once">
            {isPlaying ? <Play size={50} className="text-white fill-white" /> : <Pause size={50} className="text-white" />}
          </div>
        </div>
      )}

      {/* Right side actions */}
      <div className="absolute right-3 bottom-32 flex flex-col items-center gap-5">
        {/* Profile */}
        <button
          onClick={(e) => { e.stopPropagation(); onProfileClick(video.user_id); }}
          className="relative"
        >
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-500 to-yellow-500 flex items-center justify-center overflow-hidden border-2 border-white">
            {video.avatar_url ? (
              <img src={video.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <User size={24} className="text-white" />
            )}
          </div>
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 bg-pink-500 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">+</span>
          </div>
        </button>

        {/* Like */}
        <button onClick={handleLike} className="flex flex-col items-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${liked ? 'text-red-500' : 'text-white'}`}>
            <Heart size={30} className={liked ? 'fill-red-500' : ''} />
          </div>
          <span className="text-white text-xs font-semibold mt-0.5">{formatCount(likesCount)}</span>
        </button>

        {/* Comments */}
        <button
          onClick={(e) => { e.stopPropagation(); onCommentClick(video.id); }}
          className="flex flex-col items-center"
        >
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white">
            <MessageCircle size={30} />
          </div>
          <span className="text-white text-xs font-semibold mt-0.5">{formatCount(video.comments_count)}</span>
        </button>

        {/* Share */}
        <button onClick={handleShare} className="flex flex-col items-center">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white">
            <Share2 size={28} />
          </div>
          <span className="text-white text-xs font-semibold mt-0.5">Share</span>
        </button>

        {/* Music disc */}
        <div className="w-11 h-11 rounded-full bg-gray-800 border-4 border-gray-600 flex items-center justify-center animate-spin-slow">
          <Music size={14} className="text-white" />
        </div>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-4 left-3 right-20 z-10">
        <button
          onClick={(e) => { e.stopPropagation(); onProfileClick(video.user_id); }}
          className="flex items-center gap-2 mb-2"
        >
          <span className="text-white font-bold text-base">@{video.username}</span>
        </button>
        {video.caption && (
          <p className="text-white text-sm leading-snug line-clamp-2">{video.caption}</p>
        )}
        <div className="flex items-center gap-2 mt-2">
          <Music size={14} className="text-white" />
          <p className="text-white text-xs">Original sound - {video.display_name}</p>
        </div>
      </div>

      {/* Gradient overlay at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
    </div>
  );
}
