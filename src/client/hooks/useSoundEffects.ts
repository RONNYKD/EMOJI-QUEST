import { useCallback } from 'react';

// Web Audio API based sound effects generator for Wild West theme
class WesternSoundGenerator {
  private audioContext: AudioContext | null = null;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    return this.audioContext;
  }

  // Gunshot sound - sharp attack with reverb
  playGunshot(): void {
    const ctx = this.getContext();
    
    // Create noise for the "crack"
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.02));
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    // Low frequency boom
    const oscillator = ctx.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(150, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.15);
    
    // Gains
    const noiseGain = ctx.createGain();
    const boomGain = ctx.createGain();
    const masterGain = ctx.createGain();
    
    // Convolver for reverb effect
    const convolver = ctx.createConvolver();
    const reverbBuffer = ctx.createBuffer(2, ctx.sampleRate * 0.5, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const channelData = reverbBuffer.getChannelData(channel);
      for (let i = 0; i < reverbBuffer.length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.1));
      }
    }
    convolver.buffer = reverbBuffer;
    
    // Connect
    noise.connect(noiseGain);
    oscillator.connect(boomGain);
    noiseGain.connect(masterGain);
    boomGain.connect(masterGain);
    masterGain.connect(convolver);
    convolver.connect(ctx.destination);
    masterGain.connect(ctx.destination);
    
    // Envelope
    noiseGain.gain.setValueAtTime(0.6, ctx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    
    boomGain.gain.setValueAtTime(0.4, ctx.currentTime);
    boomGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    
    masterGain.gain.setValueAtTime(0.5, ctx.currentTime);
    
    // Play
    noise.start(ctx.currentTime);
    oscillator.start(ctx.currentTime);
    noise.stop(ctx.currentTime + 0.15);
    oscillator.stop(ctx.currentTime + 0.15);
  }

  // Reload sound - mechanical clicking sequence
  playReload(): void {
    const ctx = this.getContext();
    
    const clicks = [0, 0.15, 0.3];
    
    clicks.forEach((delay, i) => {
      // Click oscillator
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      
      // High frequency metallic click
      osc.type = 'square';
      osc.frequency.setValueAtTime(2000 + i * 500, ctx.currentTime + delay);
      osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + delay + 0.05);
      
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1500, ctx.currentTime + delay);
      filter.Q.setValueAtTime(5, ctx.currentTime + delay);
      
      gain.gain.setValueAtTime(0, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + delay + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.08);
      
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.1);
    });
  }

  // Simple click sound
  playClick(): void {
    const ctx = this.getContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.frequency.setValueAtTime(150, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.1);
  }

  // Door creak sound
  playDoorCreak(): void {
    const ctx = this.getContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(80, ctx.currentTime);
    oscillator.frequency.linearRampToValueAtTime(120, ctx.currentTime + 0.3);
    oscillator.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.6);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, ctx.currentTime);
    
    gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.3);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.6);
  }

  // Correct answer - bell/chime
  playCorrect(): void {
    const ctx = this.getContext();
    const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5 chord
    
    frequencies.forEach((freq, i) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
      gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + i * 0.1 + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.8);
      
      oscillator.start(ctx.currentTime + i * 0.1);
      oscillator.stop(ctx.currentTime + i * 0.1 + 0.8);
    });
  }

  // Wrong/cold answer - low thud
  playWrong(): void {
    const ctx = this.getContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(100, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.2);
    
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.2);
  }

  // Warm guess - crackling fire
  playWarm(): void {
    const ctx = this.getContext();
    
    for (let i = 0; i < 5; i++) {
      const noise = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      
      noise.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      noise.type = 'sawtooth';
      noise.frequency.setValueAtTime(200 + Math.random() * 300, ctx.currentTime + i * 0.05);
      
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1000, ctx.currentTime);
      filter.Q.setValueAtTime(1, ctx.currentTime);
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime + i * 0.05);
      gainNode.gain.linearRampToValueAtTime(0.08, ctx.currentTime + i * 0.05 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.05 + 0.1);
      
      noise.start(ctx.currentTime + i * 0.05);
      noise.stop(ctx.currentTime + i * 0.05 + 0.1);
    }
  }

  // Hot guess - sizzling
  playHot(): void {
    const ctx = this.getContext();
    
    for (let i = 0; i < 8; i++) {
      const noise = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      
      noise.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      noise.type = 'sawtooth';
      noise.frequency.setValueAtTime(400 + Math.random() * 600, ctx.currentTime + i * 0.03);
      
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2000, ctx.currentTime);
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime + i * 0.03);
      gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + i * 0.03 + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.03 + 0.08);
      
      noise.start(ctx.currentTime + i * 0.03);
      noise.stop(ctx.currentTime + i * 0.03 + 0.08);
    }
  }

  // Cold guess - wind whoosh
  playCold(): void {
    const ctx = this.getContext();
    const noise = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    noise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    noise.type = 'sawtooth';
    noise.frequency.setValueAtTime(100, ctx.currentTime);
    noise.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.2);
    noise.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.5);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(500, ctx.currentTime + 0.2);
    filter.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.5);
    
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.1);
    gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.3);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    
    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + 0.5);
  }

  // Submit guess - hammer nail
  playSubmit(): void {
    const ctx = this.getContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(200, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.05);
    
    gainNode.gain.setValueAtTime(0.25, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.15);
  }
}

const soundGenerator = new WesternSoundGenerator();

export const useSoundEffects = () => {
  const playClick = useCallback(() => {
    soundGenerator.playClick();
  }, []);

  const playDoorCreak = useCallback(() => {
    soundGenerator.playDoorCreak();
  }, []);

  const playCorrect = useCallback(() => {
    soundGenerator.playCorrect();
  }, []);

  const playWrong = useCallback(() => {
    soundGenerator.playWrong();
  }, []);

  const playWarm = useCallback(() => {
    soundGenerator.playWarm();
  }, []);

  const playHot = useCallback(() => {
    soundGenerator.playHot();
  }, []);

  const playCold = useCallback(() => {
    soundGenerator.playCold();
  }, []);

  const playSubmit = useCallback(() => {
    soundGenerator.playSubmit();
  }, []);

  const playGunshot = useCallback(() => {
    soundGenerator.playGunshot();
  }, []);

  const playReload = useCallback(() => {
    soundGenerator.playReload();
  }, []);

  const playTemperatureSound = useCallback((level: 'freezing' | 'cold' | 'warm' | 'hot' | 'correct') => {
    switch (level) {
      case 'freezing':
      case 'cold':
        playCold();
        break;
      case 'warm':
        playWarm();
        break;
      case 'hot':
        playHot();
        break;
      case 'correct':
        playCorrect();
        break;
    }
  }, [playCold, playWarm, playHot, playCorrect]);

  return {
    playClick,
    playDoorCreak,
    playCorrect,
    playWrong,
    playWarm,
    playHot,
    playCold,
    playSubmit,
    playGunshot,
    playReload,
    playTemperatureSound,
  };
};
