import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Grid3X3, Heart, UserPlus, UserMinus, LogOut } from 'lucide-react';
import { userAPI, videoAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

interface UserProfile {
  id: number;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  followers_count: number;
  following_count: number;
  videos_count: number;
  total_likes: number;
  is_following?: boolean;
}

interface Video {
  id: number;
  filename: string;
  caption: string;
  likes_count: number;
  comments_count: number;
}

export default function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, logout } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);

  const isOwnProfile = !userId || Number(userId) === currentUser?.id;
  const profileId = isOwnProfile ? currentUser?.id : Number(userId);

  useEffect(() => {
    loadProfile();
  }, [profileId]);

  const loadProfile = async () => {
    if (!profileId) return;
    setLoading(true);
    try {
      const [profileRes, videosRes] = await Promise.all([
        isOwnProfile ? userAPI.getMe() : userAPI.getUser(profileId),
        userAPI.getUserVideos(profileId),
      ]);
      setProfile(profileRes.data);
      setVideos(videosRes.data.videos);
      if (!isOwnProfile) {
        setIsFollowing(profileRes.data.is_following || false);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!profileId) return;
    try {
      const res = await userAPI.toggleFollow(profileId);
      setIsFollowing(res.data.following);
      setProfile((prev) =>
        prev ? { ...prev, followers_count: res.data.followers_count } : null
      );
    } catch (err) {
      console.error('Failed to follow:', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatCount = (count: number): string => {
    if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
    if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
    return count.toString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-gray-400">User not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black pb-20">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        {!isOwnProfile ? (
          <button onClick={() => navigate(-1)} className="text-white">
            <ArrowLeft size={24} />
          </button>
        ) : (
          <div className="w-6" />
        )}
        <h1 className="text-white font-bold text-lg">@{profile.username}</h1>
        {isOwnProfile ? (
          <button onClick={handleLogout} className="text-gray-400">
            <LogOut size={22} />
          </button>
        ) : (
          <div className="w-6" />
        )}
      </div>

      {/* Profile info */}
      <div className="flex flex-col items-center px-6 mt-2">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-pink-500 via-red-500 to-yellow-500 p-0.5">
          <div className="w-full h-full rounded-full bg-gray-800 flex items-center justify-center overflow-hidden">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-white text-3xl font-bold">
                {profile.display_name?.[0]?.toUpperCase() || profile.username[0].toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <h2 className="text-white text-xl font-bold mt-3">{profile.display_name}</h2>

        {/* Stats */}
        <div className="flex items-center gap-8 mt-4">
          <div className="text-center">
            <p className="text-white text-lg font-bold">{formatCount(profile.following_count)}</p>
            <p className="text-gray-400 text-xs">Following</p>
          </div>
          <div className="text-center">
            <p className="text-white text-lg font-bold">{formatCount(profile.followers_count)}</p>
            <p className="text-gray-400 text-xs">Followers</p>
          </div>
          <div className="text-center">
            <p className="text-white text-lg font-bold">{formatCount(profile.total_likes)}</p>
            <p className="text-gray-400 text-xs">Likes</p>
          </div>
        </div>

        {/* Follow / Edit button */}
        {!isOwnProfile && (
          <button
            onClick={handleFollow}
            className={`mt-4 px-8 py-2.5 rounded-lg font-semibold flex items-center gap-2 ${
              isFollowing
                ? 'bg-gray-800 text-white border border-gray-600'
                : 'bg-pink-500 text-white'
            }`}
          >
            {isFollowing ? (
              <>
                <UserMinus size={18} />
                Following
              </>
            ) : (
              <>
                <UserPlus size={18} />
                Follow
              </>
            )}
          </button>
        )}

        {profile.bio && (
          <p className="text-gray-300 text-sm text-center mt-3 max-w-xs">{profile.bio}</p>
        )}
      </div>

      {/* Videos grid */}
      <div className="mt-6 border-t border-gray-800">
        <div className="flex items-center justify-center py-3 border-b border-white">
          <Grid3X3 size={20} className="text-white" />
        </div>

        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-gray-500 text-sm">No videos yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-0.5 p-0.5">
            {videos.map((video) => (
              <div
                key={video.id}
                className="aspect-[9/16] bg-gray-900 relative cursor-pointer"
                onClick={() => navigate('/')}
              >
                <video
                  src={videoAPI.streamUrl(video.filename)}
                  className="w-full h-full object-cover"
                  preload="metadata"
                  muted
                />
                <div className="absolute bottom-1 left-1 flex items-center gap-1">
                  <Heart size={12} className="text-white" />
                  <span className="text-white text-xs">{formatCount(video.likes_count)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
