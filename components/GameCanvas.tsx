
import React, { useRef, useEffect } from 'react';
import { GameStatus, PlayerStats, Projectile, Enemy, XPGem } from '../types';
import { WORLD_SIZE, TILE_SIZE } from '../constants';
import { sounds } from '../utils/SoundManager';

interface GameCanvasProps {
  status: GameStatus;
  playerStats: PlayerStats;
  setPlayerStats: React.Dispatch<React.SetStateAction<PlayerStats>>;
  onLevelUp: () => void;
  onGameOver: () => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  status, 
  playerStats, 
  setPlayerStats,
  onLevelUp,
  onGameOver 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const engineRef = useRef({
    playerPos: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 },
    keys: {} as Record<string, boolean>,
    mouse: { x: 0, y: 0 },
    projectiles: [] as Projectile[],
    enemies: [] as Enemy[],
    gems: [] as XPGem[],
    lastFireTime: 0,
    camera: { x: 0, y: 0 },
    frame: 0,
    spawnTimer: 0
  });

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => engineRef.current.keys[e.key.toLowerCase()] = true;
    const ku = (e: KeyboardEvent) => engineRef.current.keys[e.key.toLowerCase()] = false;
    const mm = (e: MouseEvent) => {
      engineRef.current.mouse.x = e.clientX;
      engineRef.current.mouse.y = e.clientY;
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('mousemove', mm);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('mousemove', mm);
    };
  }, []);

  useEffect(() => {
    if (status !== 'PLAYING' && status !== 'UPGRADING') return;

    let animationFrameId: number;

    const update = () => {
      if (status !== 'PLAYING') return;

      const engine = engineRef.current;
      const stats = playerStats;
      engine.frame++;

      let dx = 0; let dy = 0;
      if (engine.keys['w']) dy -= 1;
      if (engine.keys['s']) dy += 1;
      if (engine.keys['a']) dx -= 1;
      if (engine.keys['d']) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const mag = Math.sqrt(dx * dx + dy * dy);
        engine.playerPos.x += (dx / mag) * stats.speed;
        engine.playerPos.y += (dy / mag) * stats.speed;
      }

      engine.playerPos.x = Math.max(0, Math.min(WORLD_SIZE, engine.playerPos.x));
      engine.playerPos.y = Math.max(0, Math.min(WORLD_SIZE, engine.playerPos.y));

      engine.camera.x = engine.playerPos.x - window.innerWidth / 2;
      engine.camera.y = engine.playerPos.y - window.innerHeight / 2;

      engine.spawnTimer++;
      if (engine.spawnTimer > Math.max(10, 60 - stats.level * 2)) {
        engine.spawnTimer = 0;
        const angle = Math.random() * Math.PI * 2;
        const dist = 800;
        const typeRoll = Math.random();
        
        let type: Enemy['type'] = 'basic';
        if (typeRoll > 0.95) type = 'blob';
        else if (typeRoll > 0.85) type = 'wraith';
        else if (typeRoll > 0.75) type = 'charger';
        else if (typeRoll > 0.65) type = 'tank';
        else if (typeRoll > 0.45) type = 'radial';

        const config = {
          tank: { radius: 32, hp: 120, speed: 1.2, color: '#ef4444' },
          radial: { radius: 22, hp: 50, speed: 1.8, color: '#a855f7' },
          charger: { radius: 18, hp: 35, speed: 2, color: '#06b6d4' },
          wraith: { radius: 16, hp: 30, speed: 1.5, color: '#10b981' },
          blob: { radius: 35, hp: 150, speed: 1, color: '#ec4899' },
          basic: { radius: 18, hp: 25, speed: 2.5, color: '#f97316' }
        }[type];

        engine.enemies.push({
          x: engine.playerPos.x + Math.cos(angle) * dist,
          y: engine.playerPos.y + Math.sin(angle) * dist,
          radius: config.radius,
          color: config.color,
          hp: config.hp,
          maxHp: config.hp,
          speed: config.speed,
          type,
          lastShot: 0,
          shootInterval: type === 'radial' ? 100 : (type === 'wraith' ? 150 : 200),
          state: type === 'charger' ? { dashTimer: 120, isDashing: 0 } : {}
        });
      }

      const now = Date.now();
      if (now - engine.lastFireTime > 1000 / stats.fireRate) {
        engine.lastFireTime = now;
        const screenX = engine.playerPos.x - engine.camera.x;
        const screenY = engine.playerPos.y - engine.camera.y;
        const angle = Math.atan2(engine.mouse.y - screenY, engine.mouse.x - screenX);
        
        sounds.playShoot();
        engine.projectiles.push({
          x: engine.playerPos.x, y: engine.playerPos.y,
          vx: Math.cos(angle) * stats.bulletSpeed,
          vy: Math.sin(angle) * stats.bulletSpeed,
          radius: stats.bulletSize, color: '#22c55e', damage: stats.damage,
          fromPlayer: true, life: 200
        });
      }

      engine.enemies.forEach(enemy => {
        let currentSpeed = enemy.speed;
        if (enemy.type === 'charger') {
          enemy.state.dashTimer--;
          if (enemy.state.isDashing > 0) {
            enemy.state.isDashing--;
            currentSpeed = enemy.speed * 6;
          } else if (enemy.state.dashTimer <= 0) {
            enemy.state.isDashing = 20;
            enemy.state.dashTimer = 180;
            const dashAngle = Math.atan2(engine.playerPos.y - enemy.y, engine.playerPos.x - enemy.x);
            enemy.state.dashVx = Math.cos(dashAngle);
            enemy.state.dashVy = Math.sin(dashAngle);
          } else if (enemy.state.dashTimer < 30) {
            currentSpeed = 0;
          }
        }

        const angleToPlayer = Math.atan2(engine.playerPos.y - enemy.y, engine.playerPos.x - enemy.x);
        if (enemy.type === 'charger' && enemy.state.isDashing > 0) {
          enemy.x += (enemy.state.dashVx || 0) * currentSpeed;
          enemy.y += (enemy.state.dashVy || 0) * currentSpeed;
        } else {
          enemy.x += Math.cos(angleToPlayer) * currentSpeed;
          enemy.y += Math.sin(angleToPlayer) * currentSpeed;
        }

        enemy.lastShot++;
        if (enemy.lastShot > enemy.shootInterval) {
          enemy.lastShot = 0;
          if (enemy.type === 'radial') {
            const count = 10;
            for (let i = 0; i < count; i++) {
              const a = (i / count) * Math.PI * 2;
              engine.projectiles.push({
                x: enemy.x, y: enemy.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4,
                radius: 6, color: '#f43f5e', damage: 10, fromPlayer: false, life: 300
              });
            }
          } else if (enemy.type === 'wraith') {
            engine.projectiles.push({
              x: enemy.x, y: enemy.y, vx: Math.cos(angleToPlayer) * 3, vy: Math.sin(angleToPlayer) * 3,
              radius: 8, color: '#a7f3d0', damage: 15, fromPlayer: false, life: 400, isHoming: true
            });
          } else {
            engine.projectiles.push({
              x: enemy.x, y: enemy.y, vx: Math.cos(angleToPlayer) * 4.5, vy: Math.sin(angleToPlayer) * 4.5,
              radius: 5, color: '#f43f5e', damage: 10, fromPlayer: false, life: 300
            });
          }
        }
      });

      for (let i = engine.projectiles.length - 1; i >= 0; i--) {
        const p = engine.projectiles[i];
        if (p.isHoming) {
          const a = Math.atan2(engine.playerPos.y - p.y, engine.playerPos.x - p.x);
          const targetVx = Math.cos(a) * 3.5;
          const targetVy = Math.sin(a) * 3.5;
          p.vx += (targetVx - p.vx) * 0.04; p.vy += (targetVy - p.vy) * 0.04;
        }
        p.x += p.vx; p.y += p.vy; p.life--;

        let destroyed = p.life <= 0;
        if (!destroyed) {
          if (p.fromPlayer) {
            for (let j = engine.enemies.length - 1; j >= 0; j--) {
              const enemy = engine.enemies[j];
              const dx = p.x - enemy.x; const dy = p.y - enemy.y;
              if (dx * dx + dy * dy < (p.radius + enemy.radius) ** 2) {
                enemy.hp -= p.damage;
                destroyed = true;
                sounds.playHit();
                if (enemy.hp <= 0) {
                  sounds.playExplosion();
                  if (enemy.type === 'blob') {
                    for (let k = 0; k < 2; k++) {
                      engine.enemies.push({
                        x: enemy.x + (Math.random() - 0.5) * 40,
                        y: enemy.y + (Math.random() - 0.5) * 40,
                        radius: 18, color: '#f97316', hp: 20, maxHp: 20,
                        speed: 3, type: 'basic', lastShot: 0, shootInterval: 180
                      });
                    }
                  }
                  engine.gems.push({
                    x: enemy.x, y: enemy.y, radius: 5, color: '#3b82f6',
                    value: enemy.type === 'tank' || enemy.type === 'blob' ? 50 : 20, magnetized: false
                  });
                  engine.enemies.splice(j, 1);
                }
                break;
              }
            }
          } else {
            const dx = p.x - engine.playerPos.x; const dy = p.y - engine.playerPos.y;
            if (dx * dx + dy * dy < (p.radius + 15) ** 2) {
              setPlayerStats(prev => ({ ...prev, hp: prev.hp - p.damage }));
              destroyed = true;
              sounds.playHit();
            }
          }
        }
        if (destroyed) engine.projectiles.splice(i, 1);
      }

      engine.gems.forEach((gem, idx) => {
        const dx = engine.playerPos.x - gem.x; const dy = engine.playerPos.y - gem.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < stats.magnetRange ** 2) gem.magnetized = true;
        if (gem.magnetized) {
          const dist = Math.sqrt(distSq);
          gem.x += (dx / dist) * 12; gem.y += (dy / dist) * 12;
        }
        if (distSq < 400) {
          sounds.playPickup();
          const newXp = stats.xp + gem.value;
          engine.gems.splice(idx, 1);
          setPlayerStats(prev => ({ ...prev, xp: newXp }));
        }
      });

      if (stats.hp <= 0) onGameOver();
      if (stats.xp >= stats.xpToNext) onLevelUp();
    };

    const drawEnemyFace = (ctx: CanvasRenderingContext2D, enemy: Enemy, x: number, y: number) => {
      const s = enemy.radius * 0.6;
      ctx.fillStyle = '#000';
      
      switch (enemy.type) {
        case 'tank': // Heavy angry face
          ctx.fillRect(x - s, y - s/2, s/2.5, s/2);
          ctx.fillRect(x + s/2, y - s/2, s/2.5, s/2);
          ctx.fillRect(x - s/2, y + s/4, s, s/6);
          // Angry brows
          ctx.beginPath(); ctx.moveTo(x-s, y-s*0.8); ctx.lineTo(x-s/4, y-s*0.4); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x+s, y-s*0.8); ctx.lineTo(x+s/4, y-s*0.4); ctx.stroke();
          break;
        case 'radial': // Multi-eyed pattern
          const count = 4;
          for(let i=0; i<count; i++) {
             const angle = (i/count) * Math.PI * 2 + (engineRef.current.frame * 0.05);
             ctx.fillRect(x + Math.cos(angle)*s/1.5 - 2, y + Math.sin(angle)*s/1.5 - 2, 4, 4);
          }
          break;
        case 'charger': // Squinting dashers
          ctx.fillRect(x - s, y - 2, s/2, 4);
          ctx.fillRect(x + s/2, y - 2, s/2, 4);
          break;
        case 'wraith': // Hollow ghost eyes
          ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
          ctx.strokeRect(x - s/1.5, y - s/2, 6, 6);
          ctx.strokeRect(x + s/1.5 - 6, y - s/2, 6, 6);
          break;
        case 'blob': // Goofy wobbly eyes
          const wobble = Math.sin(engineRef.current.frame * 0.1) * 2;
          ctx.fillRect(x - s/2, y - s/2 + wobble, 6, 6);
          ctx.fillRect(x + s/4, y - s/3 - wobble, 6, 6);
          ctx.fillRect(x - 4, y + s/4, 8, 4);
          break;
        default: // Basic neutral
          ctx.fillRect(x - s/2 - 2, y - s/4, 4, 4);
          ctx.fillRect(x + s/2 - 2, y - s/4, 4, 4);
          break;
      }
    };

    const draw = () => {
      const canvas = canvasRef.current; if (!canvas) return;
      const ctx = canvas.getContext('2d'); if (!ctx) return;
      const engine = engineRef.current; const stats = playerStats;

      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1;
      const startX = Math.floor(engine.camera.x / TILE_SIZE) * TILE_SIZE;
      const startY = Math.floor(engine.camera.y / TILE_SIZE) * TILE_SIZE;
      for (let x = startX; x < startX + canvas.width + TILE_SIZE; x += TILE_SIZE) {
        ctx.beginPath(); ctx.moveTo(x - engine.camera.x, 0); ctx.lineTo(x - engine.camera.x, canvas.height); ctx.stroke();
      }
      for (let y = startY; y < startY + canvas.height + TILE_SIZE; y += TILE_SIZE) {
        ctx.beginPath(); ctx.moveTo(0, y - engine.camera.y); ctx.lineTo(canvas.width, y - engine.camera.y); ctx.stroke();
      }

      ctx.strokeStyle = '#334155'; ctx.lineWidth = 10;
      ctx.strokeRect(-engine.camera.x, -engine.camera.y, WORLD_SIZE, WORLD_SIZE);

      engine.gems.forEach(gem => {
        ctx.fillStyle = gem.color; ctx.shadowBlur = 10; ctx.shadowColor = gem.color;
        ctx.beginPath(); ctx.arc(gem.x - engine.camera.x, gem.y - engine.camera.y, gem.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      });

      engine.enemies.forEach(enemy => {
        ctx.fillStyle = enemy.color;
        if (enemy.type === 'charger' && enemy.state.dashTimer < 30 && enemy.state.isDashing === 0) {
            ctx.shadowBlur = 15; ctx.shadowColor = '#fff';
        }
        const ex = enemy.x - engine.camera.x;
        const ey = enemy.y - engine.camera.y;
        ctx.fillRect(ex - enemy.radius, ey - enemy.radius, enemy.radius * 2, enemy.radius * 2);
        ctx.shadowBlur = 0;
        
        drawEnemyFace(ctx, enemy, ex, ey);

        if (enemy.hp < enemy.maxHp) {
          ctx.fillStyle = '#450a0a';
          ctx.fillRect(ex - 20, ey - enemy.radius - 10, 40, 4);
          ctx.fillStyle = enemy.hp / enemy.maxHp < 0.3 ? '#f87171' : '#ef4444';
          ctx.fillRect(ex - 20, ey - enemy.radius - 10, 40 * (enemy.hp / enemy.maxHp), 4);
        }
      });

      engine.projectiles.forEach(p => {
        ctx.fillStyle = p.color; ctx.shadowBlur = p.isHoming ? 15 : 8; ctx.shadowColor = p.color;
        ctx.beginPath(); ctx.arc(p.x - engine.camera.x, p.y - engine.camera.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      });

      const px = engine.playerPos.x - engine.camera.x;
      const py = engine.playerPos.y - engine.camera.y;
      ctx.fillStyle = '#3b82f6'; ctx.shadowBlur = 15; ctx.shadowColor = '#3b82f6';
      ctx.fillRect(px - 15, py - 15, 30, 30);
      ctx.shadowBlur = 0;
      // Player face
      ctx.fillStyle = '#fff';
      ctx.fillRect(px - 8, py - 6, 4, 4); ctx.fillRect(px + 4, py - 6, 4, 4);

      ctx.fillStyle = '#450a0a'; ctx.fillRect(px - 20, py - 40, 40, 6);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(px - 20, py - 40, 40 * (stats.hp / stats.maxHp), 6);
    };

    const loop = () => {
      update(); draw();
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [status, playerStats, onLevelUp, onGameOver, setPlayerStats]);

  return <canvas ref={canvasRef} />;
};

export default GameCanvas;
