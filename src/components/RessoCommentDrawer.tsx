import React, { useState } from 'react';
import { Track } from '../types/music';
import { X, Heart, Send, Sparkles, MessageCircle, Quote } from 'lucide-react';

interface Comment {
  id: string;
  user: string;
  avatar: string;
  timeAgo: string;
  text: string;
  lyricQuote?: string;
  likes: number;
  isLiked?: boolean;
}

interface RessoCommentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  track: Track | null;
}

export const RessoCommentDrawer: React.FC<RessoCommentDrawerProps> = ({
  isOpen,
  onClose,
  track,
}) => {
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>([
    {
      id: 'c1',
      user: 'VibeSeeker_24',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
      timeAgo: '12m ago',
      text: 'This bassline in FLAC quality literally hits different with headphones on! 🔥',
      lyricQuote: 'Never thought I could feel this way...',
      likes: 342,
    },
    {
      id: 'c2',
      user: 'AestheticWaves',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
      timeAgo: '45m ago',
      text: 'Synced right onto my Discord profile with Spotify status, pure magic 🎧',
      likes: 189,
    },
    {
      id: 'c3',
      user: 'MidnightRider',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100',
      timeAgo: '2h ago',
      text: 'The vertical lyrics flow is so satisfying. Resso vibe is unmatched!',
      lyricQuote: 'Running through the city lights...',
      likes: 95,
    },
  ]);

  if (!isOpen || !track) return null;

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    const newComment: Comment = {
      id: `c_${Date.now()}`,
      user: 'You',
      avatar: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=100',
      timeAgo: 'Just now',
      text: commentText.trim(),
      likes: 1,
      isLiked: true,
    };

    setComments([newComment, ...comments]);
    setCommentText('');
  };

  const handleToggleLike = (id: string) => {
    setComments(
      comments.map((c) => {
        if (c.id === id) {
          const isLiked = !c.isLiked;
          return {
            ...c,
            isLiked,
            likes: isLiked ? c.likes + 1 : c.likes - 1,
          };
        }
        return c;
      })
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-fadeIn">
      {/* Background click to dismiss */}
      <div className="flex-1" onClick={onClose} />

      {/* Slide-up Drawer */}
      <div className="relative w-full max-w-md mx-auto bg-zinc-950/95 border-t border-white/10 rounded-t-3xl shadow-2xl flex flex-col max-h-[75vh] animate-slideUp text-white">
        {/* Drag handle */}
        <div className="w-12 h-1.5 bg-zinc-700 rounded-full mx-auto mt-3 mb-2" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <MessageCircle size={18} className="text-pink-500" />
            <h3 className="text-sm font-bold tracking-wide">
              Vibe Thoughts <span className="text-xs text-zinc-400 font-normal">({comments.length})</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Comment list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3 text-xs group">
              <img
                src={c.avatar}
                alt={c.user}
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/10"
              />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-300 text-[11px]">{c.user}</span>
                  <span className="text-[10px] text-zinc-500">{c.timeAgo}</span>
                </div>

                {c.lyricQuote && (
                  <div className="p-2 rounded-xl bg-white/5 border-l-2 border-pink-500 text-[11px] italic text-zinc-300 flex items-start gap-1.5">
                    <Quote size={11} className="text-pink-400 shrink-0 mt-0.5" />
                    <span>"{c.lyricQuote}"</span>
                  </div>
                )}

                <p className="text-zinc-200 leading-relaxed text-xs">{c.text}</p>
              </div>

              <button
                onClick={() => handleToggleLike(c.id)}
                className={`flex flex-col items-center justify-center gap-0.5 p-1 shrink-0 transition-colors ${
                  c.isLiked ? 'text-pink-500' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Heart size={14} className={c.isLiked ? 'fill-pink-500' : ''} />
                <span className="text-[9px] font-mono">{c.likes}</span>
              </button>
            </div>
          ))}
        </div>

        {/* Bottom comment input */}
        <form onSubmit={handleAddComment} className="p-3 border-t border-white/5 bg-black/40 flex items-center gap-2">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={`Share your vibe on ${track.title}...`}
            className="flex-1 bg-zinc-900 border border-white/10 rounded-full px-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
          />
          <button
            type="submit"
            disabled={!commentText.trim()}
            className="p-2 rounded-full bg-gradient-to-tr from-pink-600 to-purple-600 text-white disabled:opacity-40 transition-all hover:scale-105"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
};
