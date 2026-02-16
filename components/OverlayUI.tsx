
import React from 'react';
import { GameStatus, PlayerStats, Upgrade } from '../types';

interface OverlayUIProps {
  status: GameStatus;
  playerStats: PlayerStats;
  onStart: () => void;
  upgrades: Upgrade[];
  onSelectUpgrade: (u: Upgrade) => void;
}

const OverlayUI: React.FC<OverlayUIProps> = ({ 
  status, 
  playerStats, 
  onStart, 
  upgrades,
  onSelectUpgrade
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col items-center">
      {/* HUD: Progress Bar */}
      {(status === 'PLAYING' || status === 'UPGRADING') && (
        <div className="w-full max-w-2xl px-4 py-8 pointer-events-none">
          <div className="flex justify-between items-end mb-2">
            <span className="text-white text-xs">LVL {playerStats.level}</span>
            <span className="text-white text-[10px] opacity-70">
              {playerStats.xp} / {playerStats.xpToNext} XP
            </span>
          </div>
          <div className="h-4 bg-slate-900 border-2 border-slate-700 p-0.5 overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-300 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
              style={{ width: `${(playerStats.xp / playerStats.xpToNext) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Menu */}
      {status === 'MENU' && (
        <div className="flex-1 flex flex-col items-center justify-center pointer-events-auto bg-black/80 w-full">
          <h1 className="text-4xl md:text-6xl text-blue-500 mb-8 animate-pulse text-center leading-tight">
            PIXEL<br/>QUEST
          </h1>
          <p className="text-slate-400 text-xs mb-12 max-w-md text-center leading-relaxed">
            [WASD] to Move<br/>
            [Mouse] to Aim<br/>
            Autofire enabled
          </p>
          <button 
            onClick={onStart}
            className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white border-b-4 border-blue-800 active:border-b-0 active:translate-y-1 transition-all"
          >
            START QUEST
          </button>
        </div>
      )}

      {/* Upgrade Screen */}
      {status === 'UPGRADING' && (
        <div className="flex-1 flex flex-col items-center justify-center pointer-events-auto bg-black/70 w-full backdrop-blur-sm">
          <h2 className="text-3xl text-yellow-400 mb-8">LEVEL UP!</h2>
          <p className="text-white text-xs mb-8">Choose your power:</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl px-8">
            {upgrades.map((u) => (
              <button
                key={u.id}
                onClick={() => onSelectUpgrade(u)}
                className="p-6 bg-slate-900 border-4 border-slate-700 hover:border-yellow-400 hover:scale-105 transition-all text-left flex flex-col items-center"
              >
                <div className="w-16 h-16 bg-slate-800 mb-4 flex items-center justify-center border-2 border-slate-700">
                  <span className="text-2xl">✨</span>
                </div>
                <h3 className="text-sm text-yellow-400 mb-4 text-center">{u.name}</h3>
                <p className="text-[10px] text-slate-400 text-center leading-relaxed">{u.description}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Game Over Screen */}
      {status === 'GAMEOVER' && (
        <div className="flex-1 flex flex-col items-center justify-center pointer-events-auto bg-red-900/40 backdrop-blur-lg w-full">
          <h2 className="text-5xl text-red-500 mb-4 drop-shadow-[0_0_10px_rgba(255,0,0,0.5)]">DEFEATED</h2>
          <p className="text-white text-sm mb-12">Level Reached: {playerStats.level}</p>
          <button 
            onClick={onStart}
            className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white border-b-4 border-red-800 active:border-b-0 active:translate-y-1 transition-all"
          >
            TRY AGAIN
          </button>
        </div>
      )}
    </div>
  );
};

export default OverlayUI;
