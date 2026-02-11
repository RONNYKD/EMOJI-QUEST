import React from 'react';
import { useNavigate } from 'react-router-dom';
import { DesertBackground } from '@/components/DesertBackground';
import { WoodenCard } from '@/components/WoodenCard';
import { WoodenButton } from '@/components/WoodenButton';
import { SheriffBadge } from '@/components/SheriffBadge';
import { ArrowLeft } from 'lucide-react';

// Mock leaderboard data
const LEADERBOARD_DATA = [
  { rank: 1, name: 'GoldenSnoo', score: 2450, streak: 42 },
  { rank: 2, name: 'DesertRider', score: 2180, streak: 28 },
  { rank: 3, name: 'CactusJack', score: 1920, streak: 21 },
  { rank: 4, name: 'TumbleweedTom', score: 1750, streak: 18 },
  { rank: 5, name: 'SunsetSally', score: 1680, streak: 15 },
  { rank: 6, name: 'DustDevil', score: 1520, streak: 12 },
  { rank: 7, name: 'MesaMike', score: 1340, streak: 10 },
  { rank: 8, name: 'SagebrushSue', score: 1180, streak: 8 },
];

const Leaderboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = React.useState<'daily' | 'weekly' | 'alltime'>('daily');

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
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
          
          <span className="font-rye text-sunset-golden text-xl">Top Gunslingers</span>
          
          <div className="w-16" />
        </div>

        {/* Tab Filters */}
        <div className="flex justify-center gap-2 mb-6">
          {(['daily', 'weekly', 'alltime'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-sm font-secular text-sm capitalize transition-all ${
                activeTab === tab
                  ? 'bg-wood-medium text-primary-foreground shadow-wood'
                  : 'bg-wood-light/30 text-muted-foreground hover:bg-wood-light/50'
              }`}
            >
              {tab === 'alltime' ? 'All Time' : tab}
            </button>
          ))}
        </div>

        {/* Podium for Top 3 */}
        <div className="flex justify-center items-end gap-2 mb-8">
          {/* 2nd Place */}
          <div className="flex flex-col items-center animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <span className="text-2xl mb-2">🥈</span>
            <WoodenCard variant="tile" className="w-20 h-20 flex flex-col items-center justify-center">
              <span className="font-rye text-sm text-sunset-golden truncate w-full text-center">
                {LEADERBOARD_DATA[1].name.slice(0, 8)}
              </span>
              <span className="text-xs text-muted-foreground">{LEADERBOARD_DATA[1].score}</span>
            </WoodenCard>
          </div>
          
          {/* 1st Place */}
          <div className="flex flex-col items-center animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <span className="text-4xl mb-2">👑</span>
            <WoodenCard variant="sign" className="w-24 h-28 flex flex-col items-center justify-center">
              <span className="font-rye text-base text-sunset-golden truncate w-full text-center">
                {LEADERBOARD_DATA[0].name.slice(0, 8)}
              </span>
              <span className="text-sm text-muted-foreground">{LEADERBOARD_DATA[0].score}</span>
              <span className="text-xs text-desert-sage">🔥 {LEADERBOARD_DATA[0].streak} day streak</span>
            </WoodenCard>
          </div>
          
          {/* 3rd Place */}
          <div className="flex flex-col items-center animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <span className="text-2xl mb-2">🥉</span>
            <WoodenCard variant="tile" className="w-20 h-16 flex flex-col items-center justify-center">
              <span className="font-rye text-sm text-sunset-golden truncate w-full text-center">
                {LEADERBOARD_DATA[2].name.slice(0, 8)}
              </span>
              <span className="text-xs text-muted-foreground">{LEADERBOARD_DATA[2].score}</span>
            </WoodenCard>
          </div>
        </div>

        {/* Your Position Card */}
        <WoodenCard variant="tile" className="mb-6 text-center">
          <span className="font-secular text-sm text-muted-foreground">Your Rank</span>
          <div className="flex items-center justify-center gap-4 mt-2">
            <SheriffBadge count={42} />
            <div>
              <span className="font-rye text-lg text-foreground">Partner</span>
              <span className="block text-xs text-muted-foreground">850 points</span>
            </div>
          </div>
        </WoodenCard>

        {/* Rankings List */}
        <div className="flex-1 space-y-3 max-w-lg mx-auto w-full">
          {LEADERBOARD_DATA.slice(3).map((player, i) => (
            <WoodenCard 
              key={player.rank} 
              variant="tile" 
              className="flex items-center gap-4 animate-fade-in"
              style={{ animationDelay: `${0.4 + i * 0.1}s` } as React.CSSProperties}
            >
              <span className="font-rye text-lg w-8 text-center text-muted-foreground">
                {getRankBadge(player.rank)}
              </span>
              <div className="flex-1">
                <span className="font-secular text-foreground">{player.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {player.streak} day streak
                </span>
              </div>
              <span className="font-rye text-sunset-golden">{player.score}</span>
            </WoodenCard>
          ))}
        </div>

        {/* Back Button */}
        <div className="mt-6">
          <WoodenButton 
            variant="secondary" 
            size="md" 
            className="w-full"
            onClick={() => navigate('/')}
          >
            Return to Saloon
          </WoodenButton>
        </div>
      </div>
    </DesertBackground>
  );
};

export default Leaderboard;
