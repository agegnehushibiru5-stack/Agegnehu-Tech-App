import { MessageCircle } from 'lucide-react';

export default function InboxPage() {
  return (
    <div className="min-h-screen bg-black pb-20">
      <div className="px-4 py-3 border-b border-gray-800">
        <h1 className="text-white font-bold text-xl">Inbox</h1>
      </div>
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <MessageCircle size={36} className="text-gray-600" />
        </div>
        <h2 className="text-white text-lg font-bold mb-1">Messages</h2>
        <p className="text-gray-500 text-sm text-center px-8">
          Coming soon! You'll be able to message other users here.
        </p>
      </div>
    </div>
  );
}
