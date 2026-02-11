import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DesertBackground } from '@/components/DesertBackground';
import { WoodenCard } from '@/components/WoodenCard';
import { WoodenButton } from '@/components/WoodenButton';
import { EmojiTile } from '@/components/EmojiTile';
import { ArrowLeft, X } from 'lucide-react';

const EMOJI_CATEGORIES = {
  'Faces': ['😀', '😎', '🤠', '😈', '🤡', '💀', '👻', '🤖'],
  'Animals': ['🐎', '🐍', '🦅', '🐂', '🐺', '🦎', '🦂', '🐢'],
  'Nature': ['🌵', '🏜️', '🌅', '⛰️', '🔥', '💨', '☀️', '🌙'],
  'Objects': ['🔫', '💰', '⛏️', '🎸', '🎰', '🍺', '💎', '🗝️'],
  'Actions': ['🏃', '💪', '👊', '🤝', '👀', '💭', '💥', '✨'],
};

const Workshop: React.FC = () => {
  const navigate = useNavigate();
  const [selectedEmojis, setSelectedEmojis] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('Faces');
  const [answer, setAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleEmojiSelect = (emoji: string) => {
    if (selectedEmojis.length < 5 && !selectedEmojis.includes(emoji)) {
      setSelectedEmojis([...selectedEmojis, emoji]);
    }
  };

  const handleEmojiRemove = (index: number) => {
    setSelectedEmojis(selectedEmojis.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (selectedEmojis.length >= 2 && answer.trim()) {
      setSubmitted(true);
      // In production, this would save to backend
    }
  };

  return (
    <DesertBackground>
      <div className="min-h-screen flex flex-col px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-primary-foreground hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-secular text-sm">Back</span>
          </button>
          
          <span className="font-rye text-sunset-golden text-lg">Workshop</span>
          
          <div className="w-16" /> {/* Spacer */}
        </div>

        {submitted ? (
          <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
            <WoodenCard variant="sign" className="text-center max-w-sm">
              <span className="text-4xl mb-4 block">🎉</span>
              <span className="font-rye text-xl text-sunset-golden block mb-4">
                Puzzle Created!
              </span>
              <div className="flex justify-center gap-2 mb-4">
                {selectedEmojis.map((emoji, i) => (
                  <EmojiTile key={i} emoji={emoji} size="sm" />
                ))}
              </div>
              <span className="font-secular text-muted-foreground text-sm">
                Answer: "{answer}"
              </span>
              <WoodenButton 
                variant="accent" 
                className="mt-6"
                onClick={() => {
                  setSubmitted(false);
                  setSelectedEmojis([]);
                  setAnswer('');
                }}
              >
                Create Another
              </WoodenButton>
            </WoodenCard>
          </div>
        ) : (
          <div className="flex-1 flex flex-col max-w-lg mx-auto w-full">
            {/* Your Creation Area */}
            <WoodenCard variant="sign" className="mb-6">
              <span className="carved-text text-sm block mb-3">Your Puzzle ({selectedEmojis.length}/5)</span>
              <div className="flex gap-2 min-h-[64px] flex-wrap justify-center">
                {selectedEmojis.map((emoji, i) => (
                  <div key={i} className="relative">
                    <EmojiTile emoji={emoji} size="md" />
                    <button
                      onClick={() => handleEmojiRemove(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-desert-rock rounded-full flex items-center justify-center text-primary-foreground"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {selectedEmojis.length === 0 && (
                  <span className="text-muted-foreground font-secular text-sm">
                    Tap emojis below to add
                  </span>
                )}
              </div>
            </WoodenCard>

            {/* Category Tabs */}
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
              {Object.keys(EMOJI_CATEGORIES).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1 rounded-sm font-secular text-sm whitespace-nowrap transition-colors ${
                    activeCategory === cat
                      ? 'bg-wood-medium text-primary-foreground'
                      : 'bg-wood-light/50 text-muted-foreground hover:bg-wood-light'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Emoji Grid */}
            <WoodenCard variant="panel" className="mb-6">
              <div className="grid grid-cols-4 gap-3">
                {EMOJI_CATEGORIES[activeCategory as keyof typeof EMOJI_CATEGORIES].map((emoji) => (
                  <EmojiTile
                    key={emoji}
                    emoji={emoji}
                    size="md"
                    onClick={() => handleEmojiSelect(emoji)}
                    className={`${
                      selectedEmojis.includes(emoji) ? 'opacity-40 cursor-not-allowed' : ''
                    }`}
                  />
                ))}
              </div>
            </WoodenCard>

            {/* Answer Input */}
            <WoodenCard variant="tile" className="mb-6">
              <label className="block">
                <span className="carved-text text-sm block mb-2">The Answer</span>
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="What do your emojis represent?"
                  className="w-full px-4 py-3 bg-wood-light/50 border-2 border-wood-dark rounded-sm font-secular text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-metal-brass"
                />
              </label>
            </WoodenCard>

            {/* Submit Button */}
            <WoodenButton
              variant="accent"
              size="lg"
              className="w-full"
              disabled={selectedEmojis.length < 2 || !answer.trim()}
              onClick={handleSubmit}
            >
              Send to Saloon
            </WoodenButton>
          </div>
        )}
      </div>
    </DesertBackground>
  );
};

export default Workshop;
