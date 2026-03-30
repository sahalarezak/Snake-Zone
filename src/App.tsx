/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { LayoutGrid, Play, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
  { x: 10, y: 13 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 150;

type Point = { x: number; y: number };

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  
  const lastProcessedDir = useRef<Point>(INITIAL_DIRECTION);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Check if food is on snake
      const onSnake = currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      );
      if (!onSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    lastProcessedDir.current = INITIAL_DIRECTION;
    setScore(0);
    setIsGameOver(false);
    setIsPaused(true);
    setFood(generateFood(INITIAL_SNAKE));
  };

  const moveSnake = useCallback(() => {
    if (isPaused || isGameOver) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = {
        x: head.x + direction.x,
        y: head.y + direction.y,
      };

      // Check collisions
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE ||
        prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setIsGameOver(true);
        setIsPaused(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => {
          const newScore = s + 1;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      lastProcessedDir.current = direction;
      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, generateFood, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      
      // Suicide protection: can't move directly opposite to current movement
      if ((key === 'w' || e.key === 'ArrowUp') && lastProcessedDir.current.y !== 1) {
        setDirection({ x: 0, y: -1 });
      } else if ((key === 's' || e.key === 'ArrowDown') && lastProcessedDir.current.y !== -1) {
        setDirection({ x: 0, y: 1 });
      } else if ((key === 'a' || e.key === 'ArrowLeft') && lastProcessedDir.current.x !== 1) {
        setDirection({ x: -1, y: 0 });
      } else if ((key === 'd' || e.key === 'ArrowRight') && lastProcessedDir.current.x !== -1) {
        setDirection({ x: 1, y: 0 });
      } else if (e.code === 'Space') {
        if (isGameOver) {
          resetGame();
        } else {
          setIsPaused((p) => !p);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameOver]);

  useEffect(() => {
    if (!isPaused && !isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, GAME_SPEED);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [isPaused, isGameOver, moveSnake]);

  return (
    <div className="relative flex flex-col items-center justify-between h-screen w-full bg-void-bg p-6 select-none overflow-hidden">
      <div className="crt-overlay" />
      
      {/* Header */}
      <header className="w-full flex items-center gap-3 px-4 py-2 border-b border-void-cyan/20">
        <LayoutGrid className="text-void-cyan w-6 h-6 animate-pulse" />
        <h1 className="text-2xl font-black tracking-tighter glow-cyan italic">SNAKE.VOID</h1>
      </header>

      {/* Stats */}
      <div className="w-full max-w-3xl flex justify-between items-end mt-8 px-4">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-[0.2em] opacity-60 font-bold">Energy Level</span>
          <span className="text-6xl font-mono leading-none glow-cyan">
            {score.toString().padStart(3, '0')}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase tracking-[0.2em] opacity-60 font-bold">Peak Void</span>
          <span className="text-4xl font-mono leading-none text-void-fuchsia glow-fuchsia">
            {highScore}
          </span>
        </div>
      </div>

      {/* Game Board */}
      <div className="relative aspect-square w-full max-w-3xl border border-void-cyan/30 bg-void-bg/50 backdrop-blur-sm overflow-hidden">
        <div 
          className="grid w-full h-full" 
          style={{ 
            gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
            gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
          }}
        >
          {/* Food */}
          <div 
            className="rounded-full bg-void-fuchsia box-glow-fuchsia animate-ping"
            style={{ 
              gridColumnStart: food.x + 1, 
              gridRowStart: food.y + 1 
            }}
          />
          <div 
            className="rounded-full bg-void-fuchsia box-glow-fuchsia"
            style={{ 
              gridColumnStart: food.x + 1, 
              gridRowStart: food.y + 1 
            }}
          />

          {/* Snake */}
          {snake.map((segment, i) => (
            <div
              key={`${segment.x}-${segment.y}-${i}`}
              className={`bg-void-cyan box-glow-cyan ${i === 0 ? 'z-10 rounded-sm' : 'opacity-80 rounded-[1px]'}`}
              style={{
                gridColumnStart: segment.x + 1,
                gridRowStart: segment.y + 1,
                // Subtle gradient for snake body
                background: i === 0 ? '#22d3ee' : `rgba(34, 211, 238, ${1 - i / snake.length * 0.5})`
              }}
            />
          ))}
        </div>

        {/* Overlays */}
        <AnimatePresence>
          {isGameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-void-bg/80 backdrop-blur-md z-20"
            >
              <h2 className="text-5xl font-black text-void-fuchsia glow-fuchsia mb-4 italic">VOIDED</h2>
              <p className="text-xs uppercase tracking-widest opacity-70 mb-8">System Failure Detected</p>
              <button 
                onClick={resetGame}
                className="flex items-center gap-2 px-8 py-3 bg-void-cyan text-void-bg font-bold rounded-sm hover:scale-105 transition-transform box-glow-cyan"
              >
                <RotateCcw size={18} />
                REINITIALIZE
              </button>
            </motion.div>
          )}

          {isPaused && !isGameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-void-bg/40 backdrop-blur-sm z-20"
            >
              <button 
                onClick={() => setIsPaused(false)}
                className="group flex flex-col items-center gap-4"
              >
                <div className="w-20 h-20 flex items-center justify-center rounded-full border-2 border-void-cyan bg-void-cyan/10 group-hover:bg-void-cyan group-hover:text-void-bg transition-all box-glow-cyan">
                  <Play size={40} fill="currentColor" />
                </div>
                <span className="text-xs uppercase tracking-[0.4em] font-bold animate-pulse">Press Space to Start</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer / Controls Hint */}
      <footer className="w-full flex flex-col items-center gap-8 mb-8">
        <div className="flex gap-8 text-[10px] font-bold tracking-widest opacity-40 uppercase">
          <div>Navigate: <span className="text-void-cyan">ARROWS</span></div>
          <div className="w-px h-3 bg-void-cyan/20" />
          <div>Action: <span className="text-void-fuchsia">Space</span></div>
        </div>

        <div className="flex gap-12">
          <button 
            onClick={() => setIsPaused(p => !p)}
            disabled={isGameOver}
            className={`flex flex-col items-center gap-2 transition-all ${isPaused ? 'opacity-100 scale-110' : 'opacity-40'}`}
          >
            <div className="w-32 h-16 flex flex-col items-center justify-center rounded-lg border border-void-cyan/30 bg-void-cyan/10 overflow-hidden relative group">
              <div className="absolute inset-0 bg-void-cyan opacity-0 group-hover:opacity-10 transition-opacity" />
              <Play size={20} className="mb-1" />
              <span className="text-[10px] font-black tracking-widest uppercase">Start</span>
              {/* Scanline effect on button */}
              <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.2)_50%)] bg-[length:100%_4px]" />
            </div>
          </button>

          <button 
            onClick={resetGame}
            className="flex flex-col items-center gap-2 opacity-40 hover:opacity-100 transition-all hover:scale-110"
          >
            <div className="w-32 h-16 flex flex-col items-center justify-center rounded-lg border border-void-cyan/30 bg-void-bg overflow-hidden relative group">
              <RotateCcw size={20} className="mb-1" />
              <span className="text-[10px] font-black tracking-widest uppercase">Restart</span>
              <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.2)_50%)] bg-[length:100%_4px]" />
            </div>
          </button>
        </div>
      </footer>
    </div>
  );
}
