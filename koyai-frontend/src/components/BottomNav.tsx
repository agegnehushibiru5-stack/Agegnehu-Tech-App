import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Search, Plus, MessageCircle, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-black border-t border-gray-800 z-40 safe-area-bottom">
      <div className="flex items-center justify-around py-2 max-w-lg mx-auto">
        <button
          onClick={() => navigate('/')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1 ${isActive('/') ? 'text-white' : 'text-gray-500'}`}
        >
          <Home size={24} />
          <span className="text-xs">Home</span>
        </button>

        <button
          onClick={() => navigate('/discover')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1 ${isActive('/discover') ? 'text-white' : 'text-gray-500'}`}
        >
          <Search size={24} />
          <span className="text-xs">Discover</span>
        </button>

        <button
          onClick={() => navigate('/upload')}
          className="relative -top-3"
        >
          <div className="w-12 h-8 relative">
            <div className="absolute left-0 top-0 w-10 h-8 bg-cyan-400 rounded-lg" />
            <div className="absolute right-0 top-0 w-10 h-8 bg-pink-500 rounded-lg" />
            <div className="absolute left-1 top-0 w-10 h-8 bg-white rounded-lg flex items-center justify-center">
              <Plus size={22} className="text-black" />
            </div>
          </div>
        </button>

        <button
          onClick={() => navigate('/inbox')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1 ${isActive('/inbox') ? 'text-white' : 'text-gray-500'}`}
        >
          <MessageCircle size={24} />
          <span className="text-xs">Inbox</span>
        </button>

        <button
          onClick={() => navigate(`/profile/${user?.id}`)}
          className={`flex flex-col items-center gap-0.5 px-4 py-1 ${location.pathname.startsWith('/profile') ? 'text-white' : 'text-gray-500'}`}
        >
          <User size={24} />
          <span className="text-xs">Profile</span>
        </button>
      </div>
    </div>
  );
}
