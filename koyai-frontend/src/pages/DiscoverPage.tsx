import { Search, TrendingUp } from 'lucide-react';

export default function DiscoverPage() {

  const trendingTags = [
    '🔥 Trending', '🎵 Music', '💃 Dance', '😂 Comedy', '🍳 Food',
    '🎮 Gaming', '📚 Education', '🏋️ Fitness', '✈️ Travel', '🐾 Pets',
  ];

  return (
    <div className="min-h-screen bg-black pb-20">
      {/* Search bar */}
      <div className="px-4 py-3">
        <div className="flex items-center gap-3 bg-gray-900 rounded-xl px-4 py-3">
          <Search size={20} className="text-gray-500" />
          <input
            type="text"
            placeholder="Search videos, users..."
            className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Trending tags */}
      <div className="px-4 mt-2">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={20} className="text-pink-500" />
          <h2 className="text-white font-bold text-lg">Trending</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {trendingTags.map((tag) => (
            <button
              key={tag}
              className="bg-gray-900 text-white px-4 py-2 rounded-full text-sm hover:bg-gray-800 transition"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Placeholder content */}
      <div className="mt-8 px-4">
        <h3 className="text-white font-bold mb-4">Explore</h3>
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="aspect-[9/16] bg-gray-900 rounded-xl flex items-center justify-center"
            >
              <span className="text-gray-700 text-sm">Coming soon</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
