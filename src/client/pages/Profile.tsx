import React from 'react';
import { useNavigate } from 'react-router-dom';
import { DesertBackground } from '@/components/DesertBackground';
import { WoodenCard } from '@/components/WoodenCard';
import { WoodenButton } from '@/components/WoodenButton';
import { SheriffBadge } from '@/components/SheriffBadge';
import { useGameState } from '@/hooks/useGameState';
import { ArrowLeft, Volume2, VolumeX, Bell, BellOff, Moon, Sun } from 'lucide-react';

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { streak, totalSolved } = useGameState();
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = React.useState(true);
  const [darkMode, setDarkMode] = React.useState(false);

  // Mock achievements
  const achievements = [
    { id: 1, emoji: '⭐', name: 'First Solve', unlocked: true },
    { id: 2, emoji: '🔥', name: '7 Day Streak', unlocked: streak >= 7 },
    { id: 3, emoji: '🏆', name: 'Top 10', unlocked: false },
    { id: 4, emoji: '💎', name: '50 Puzzles', unlocked: totalSolved >= 50 },
    { id: 5, emoji: '🤠', name: 'Sheriff', unlocked: false },
    { id: 6, emoji: '🌟', name: 'Perfect Week', unlocked: false },
  ];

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
          
          <span className="font-rye text-sunset-golden text-xl">My Campsite</span>
          
          <div className="w-16" />
        </div>

        <div className="flex-1 max-w-lg mx-auto w-full space-y-6">
          {/* Profile Card */}
          <WoodenCard variant="sign" className="text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-sunset-orange flex items-center justify-center text-4xl">
              🤠
            </div>
            <span className="font-rye text-xl text-foreground block">Partner</span>
            <span className="text-sm text-muted-foreground">Playing since Jan 2025</span>
          </WoodenCard>

          {/* Stats */}
          <WoodenCard variant="panel">
            <span className="carved-text text-sm block mb-4">Trail Stats</span>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <span className="text-3xl block mb-1">🔥</span>
                <span className="font-rye text-xl text-sunset-golden">{streak}</span>
                <span className="block text-xs text-muted-foreground">Day Streak</span>
              </div>
              <div className="text-center">
                <span className="text-3xl block mb-1">✅</span>
                <span className="font-rye text-xl text-sunset-golden">{totalSolved}</span>
                <span className="block text-xs text-muted-foreground">Solved</span>
              </div>
              <div className="text-center">
                <span className="text-3xl block mb-1">⚡</span>
                <span className="font-rye text-xl text-sunset-golden">2.3</span>
                <span className="block text-xs text-muted-foreground">Avg Guesses</span>
              </div>
            </div>
          </WoodenCard>

          {/* Achievements */}
          <WoodenCard variant="panel">
            <span className="carved-text text-sm block mb-4">Achievements</span>
            <div className="grid grid-cols-3 gap-3">
              {achievements.map((ach) => (
                <div 
                  key={ach.id}
                  className={`text-center p-2 rounded-sm transition-opacity ${
                    ach.unlocked ? 'opacity-100' : 'opacity-40 grayscale'
                  }`}
                >
                  <span className="text-2xl block">{ach.emoji}</span>
                  <span className="text-xs text-muted-foreground">{ach.name}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 text-center">
              <span className="text-xs text-muted-foreground">
                {achievements.filter(a => a.unlocked).length}/{achievements.length} Unlocked
              </span>
            </div>
          </WoodenCard>

          {/* Settings */}
          <WoodenCard variant="tile">
            <span className="carved-text text-sm block mb-4">Settings</span>
            <div className="space-y-4">
              {/* Sound Toggle */}
              <button 
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="w-full flex items-center justify-between p-2 rounded-sm hover:bg-wood-light/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                  <span className="font-secular">Sound</span>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${
                  soundEnabled ? 'bg-desert-sage' : 'bg-wood-dark/30'
                }`}>
                  <div className={`w-4 h-4 m-1 rounded-full bg-primary-foreground transition-transform ${
                    soundEnabled ? 'translate-x-4' : ''
                  }`} />
                </div>
              </button>

              {/* Notifications Toggle */}
              <button 
                onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                className="w-full flex items-center justify-between p-2 rounded-sm hover:bg-wood-light/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {notificationsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                  <span className="font-secular">Notifications</span>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${
                  notificationsEnabled ? 'bg-desert-sage' : 'bg-wood-dark/30'
                }`}>
                  <div className={`w-4 h-4 m-1 rounded-full bg-primary-foreground transition-transform ${
                    notificationsEnabled ? 'translate-x-4' : ''
                  }`} />
                </div>
              </button>

              {/* Theme Toggle */}
              <button 
                onClick={() => setDarkMode(!darkMode)}
                className="w-full flex items-center justify-between p-2 rounded-sm hover:bg-wood-light/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                  <span className="font-secular">Night Mode</span>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${
                  darkMode ? 'bg-sunset-twilight' : 'bg-wood-dark/30'
                }`}>
                  <div className={`w-4 h-4 m-1 rounded-full bg-primary-foreground transition-transform ${
                    darkMode ? 'translate-x-4' : ''
                  }`} />
                </div>
              </button>
            </div>
          </WoodenCard>

          {/* Return Button */}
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

export default Profile;
