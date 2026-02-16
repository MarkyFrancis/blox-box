
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameCanvas from './components/GameCanvas';
import OverlayUI from './components/OverlayUI';
import { GameStatus, PlayerStats, Upgrade } from './types';
import { INITIAL_XP_TO_NEXT, UPGRADES } from './constants';
import { sounds } from './utils/SoundManager';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>('MENU');
  const [playerStats, setPlayerStats] = useState<PlayerStats>({
    maxHp: 100,
    hp: 100,
    speed: 4,
    fireRate: 3,
    damage: 15,
    bulletSpeed: 10,
    bulletSize: 6,
    xp: 0,
    level: 1,
    xpToNext: INITIAL_XP_TO_NEXT,
    magnetRange: 150
  });

  const [availableUpgrades, setAvailableUpgrades] = useState<Upgrade[]>([]);

  const handleStart = () => {
    sounds.init();
    setPlayerStats({
      maxHp: 100,
      hp: 100,
      speed: 4,
      fireRate: 3,
      damage: 15,
      bulletSpeed: 10,
      bulletSize: 6,
      xp: 0,
      level: 1,
      xpToNext: INITIAL_XP_TO_NEXT,
      magnetRange: 150
    });
    setStatus('PLAYING');
  };

  const handleLevelUp = useCallback(() => {
    sounds.playLevelUp();
    const shuffled = [...UPGRADES].sort(() => 0.5 - Math.random());
    setAvailableUpgrades(shuffled.slice(0, 3));
    setStatus('UPGRADING');
  }, []);

  const selectUpgrade = (upgrade: Upgrade) => {
    sounds.init(); // Ensure ctx is active
    setPlayerStats(prev => {
      // 1. Calculate stats after upgrade effect
      const afterUpgrade = upgrade.effect(prev);
      
      // 2. Regain 25% of Max HP (Standard Level Up Bonus)
      const healAmount = afterUpgrade.maxHp * 0.25;
      const newHp = Math.min(afterUpgrade.maxHp, afterUpgrade.hp + healAmount);
      
      return {
        ...afterUpgrade,
        hp: newHp,
        level: prev.level + 1,
        xp: prev.xp - prev.xpToNext,
        xpToNext: Math.floor(prev.xpToNext * 1.2)
      };
    });
    setStatus('PLAYING');
  };

  const handleGameOver = () => {
    sounds.playGameOver();
    setStatus('GAMEOVER');
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden flex items-center justify-center">
      <GameCanvas 
        status={status} 
        playerStats={playerStats}
        setPlayerStats={setPlayerStats}
        onLevelUp={handleLevelUp}
        onGameOver={handleGameOver}
      />
      
      <OverlayUI 
        status={status} 
        playerStats={playerStats} 
        onStart={handleStart}
        upgrades={availableUpgrades}
        onSelectUpgrade={selectUpgrade}
      />
    </div>
  );
};

export default App;
