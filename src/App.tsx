import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'motion/react';

const GRID_SIZE = 20;
const CELL_SIZE = 20;

type Point = { x: number, y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Direction = 'UP';

const TRACKS = [
  { id: 1, title: "ERR_0x01_VOID", artist: "SYS.ADMIN", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "CORRUPT_SECTOR", artist: "UNKNOWN_ENTITY", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "MEMORY_LEAK", artist: "NULL_PTR", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const directionRef = useRef(direction);
  directionRef.current = direction;
  const lastProcessedDirectionRef = useRef(direction);

  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = () => {
    setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIdx((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Playback failed", e));
    }
  }, [currentTrackIdx, isPlaying]);

  const handleEnded = () => {
    nextTrack();
  };

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const moveSnake = useCallback(() => {
    if (gameOver || isPaused) return;

    setSnake(prev => {
      const head = prev[0];
      const newHead = { ...head };

      switch (directionRef.current) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }
      lastProcessedDirectionRef.current = directionRef.current;

      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        setGameOver(true);
        return prev;
      }

      if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        return prev;
      }

      const newSnake = [newHead, ...prev];

      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [gameOver, isPaused, food, generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (lastProcessedDirectionRef.current !== 'DOWN') setDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (lastProcessedDirectionRef.current !== 'UP') setDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (lastProcessedDirectionRef.current !== 'RIGHT') setDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (lastProcessedDirectionRef.current !== 'LEFT') setDirection('RIGHT');
          break;
        case ' ':
          if (gameOver) {
            resetGame();
          } else {
            setIsPaused(p => !p);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    const interval = setInterval(moveSnake, 80);
    return () => clearInterval(interval);
  }, [moveSnake]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setFood(generateFood(INITIAL_SNAKE));
  };

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  return (
    <div className="min-h-screen bg-[#050505] text-[#00ffff] flex flex-col items-center justify-center p-4 font-mono uppercase relative crt-flicker screen-tear">
      <div className="scanlines" />
      <div className="static-noise" />
      
      <audio 
        ref={audioRef} 
        src={TRACKS[currentTrackIdx].url} 
        onEnded={handleEnded}
      />

      <header className="mb-8 text-center z-10 w-full max-w-4xl flex flex-col items-center">
        <h1 className="text-4xl md:text-6xl font-pixel mb-6 glitch-text" data-text="SNAKE_OS.EXE">
          SNAKE_OS.EXE
        </h1>
        <div className="flex gap-8 justify-center text-2xl font-bold bg-[#ff00ff]/20 border-2 border-[#ff00ff] p-4 shadow-[4px_4px_0px_#00ffff]">
          <div className="flex flex-col items-center min-w-[140px]">
            <span className="text-[#ff00ff] text-lg tracking-widest mb-1">MEM_ALLOC</span>
            <span className="text-[#00ffff] text-3xl rgb-split">{score.toString().padStart(4, '0')}</span>
          </div>
          <div className="w-1 bg-[#ff00ff]"></div>
          <div className="flex flex-col items-center min-w-[140px]">
            <span className="text-[#ff00ff] text-lg tracking-widest mb-1">PEAK_MEM</span>
            <span className="text-[#00ffff] text-3xl rgb-split">{highScore.toString().padStart(4, '0')}</span>
          </div>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-start z-10">
        
        {/* Audio Subsystem */}
        <div className="w-80 bg-black border-4 border-[#00ffff] p-6 shadow-[-8px_8px_0px_#ff00ff] flex flex-col gap-6 relative">
          <div className="absolute top-0 left-0 bg-[#00ffff] text-black px-2 py-1 text-sm font-bold">
            AUDIO_SUBSYSTEM_V1.0
          </div>
          
          <div className="text-left mt-6">
            <p className="text-[#ff00ff] mb-2">&gt; STATUS: {isPlaying ? 'STREAMING' : 'IDLE'}</p>
            <div className="w-full h-16 border-2 border-[#ff00ff] bg-[#ff00ff]/10 flex items-end justify-between p-1 gap-1 mb-4">
              {[...Array(16)].map((_, i) => (
                <div
                  key={i}
                  className={`w-full bg-[#00ffff] ${isPlaying ? 'animate-pulse' : 'h-1'}`}
                  style={{
                    height: isPlaying ? `${Math.random() * 100}%` : '4px',
                    animationDelay: `${i * 0.05}s`,
                    animationDuration: `${0.2 + (i % 3) * 0.1}s`
                  }}
                />
              ))}
            </div>
            <p className="text-xl text-[#00ffff] truncate bg-black border border-[#00ffff] p-2">
              &gt; {TRACKS[currentTrackIdx].title}
            </p>
            <p className="text-sm text-[#ff00ff] mt-2">SRC: {TRACKS[currentTrackIdx].artist}</p>
          </div>
          
          <div className="flex justify-between items-center gap-2 border-t-2 border-dashed border-[#00ffff] pt-4">
            <button onClick={prevTrack} className="px-3 py-2 bg-black border-2 border-[#00ffff] text-[#00ffff] rgb-split-hover transition-all">
              [ &lt;&lt; ]
            </button>
            <button 
              onClick={togglePlay} 
              className="px-4 py-2 bg-[#ff00ff] text-black font-bold border-2 border-[#ff00ff] hover:bg-black hover:text-[#ff00ff] transition-all"
            >
              {isPlaying ? '[ PAUSE ]' : '[ PLAY ]'}
            </button>
            <button onClick={nextTrack} className="px-3 py-2 bg-black border-2 border-[#00ffff] text-[#00ffff] rgb-split-hover transition-all">
              [ &gt;&gt; ]
            </button>
          </div>
          
          <div className="flex items-center gap-3 text-[#00ffff] mt-2">
            <span className="text-sm">VOL:</span>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full h-2 bg-black border border-[#00ffff] appearance-none cursor-pointer accent-[#ff00ff]" 
            />
          </div>
        </div>

        {/* Game Board */}
        <div className="flex flex-col items-center">
          <div 
            className="relative border-4 border-[#ff00ff] bg-black shadow-[8px_8px_0px_#00ffff] overflow-hidden" 
            style={{ width: GRID_SIZE * CELL_SIZE, height: GRID_SIZE * CELL_SIZE }}
          >
            {/* Grid Pattern Background */}
            <div className="absolute inset-0 opacity-20" 
                 style={{ 
                   backgroundImage: 'linear-gradient(#00ffff 1px, transparent 1px), linear-gradient(90deg, #00ffff 1px, transparent 1px)', 
                   backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px` 
                 }} 
            />

            {/* Food */}
            <div 
              className="absolute bg-[#ff00ff] animate-ping"
              style={{
                width: CELL_SIZE,
                height: CELL_SIZE,
                left: food.x * CELL_SIZE,
                top: food.y * CELL_SIZE,
              }}
            />
            <div 
              className="absolute bg-[#ff00ff]"
              style={{
                width: CELL_SIZE,
                height: CELL_SIZE,
                left: food.x * CELL_SIZE,
                top: food.y * CELL_SIZE,
              }}
            />

            {/* Snake */}
            {snake.map((segment, i) => (
              <div
                key={`${segment.x}-${segment.y}-${i}`}
                className={`absolute ${i === 0 ? 'bg-[#fff] z-10' : 'bg-[#00ffff]'} border border-black`}
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  left: segment.x * CELL_SIZE,
                  top: segment.y * CELL_SIZE,
                }}
              />
            ))}

            {/* Overlays */}
            {gameOver && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20"
              >
                <motion.div
                  initial={{ opacity: 0, x: 50, y: -50, scale: 0.8 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  transition={{ duration: 0.2, type: "spring", stiffness: 200 }}
                  className="flex flex-col items-center border-4 border-[#ff00ff] p-6 bg-black shadow-[0_0_20px_#ff00ff]"
                >
                  <h2 className="text-3xl font-pixel text-[#ff00ff] mb-4 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                  <p className="text-xl text-[#00ffff] mb-8 font-bold rgb-split">DATA_LOSS: {score}</p>
                  <button 
                    onClick={resetGame}
                    className="px-6 py-3 bg-[#00ffff] text-black font-bold hover:bg-black hover:text-[#00ffff] border-2 border-[#00ffff] transition-all flex items-center gap-3 text-lg"
                  >
                    [ EXECUTE_REBOOT ]
                  </button>
                </motion.div>
              </motion.div>
            )}

            {isPaused && !gameOver && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
                <h2 className="text-4xl font-pixel text-[#00ffff] glitch-text" data-text="HALTED">HALTED</h2>
              </div>
            )}
          </div>

          <div className="mt-8 text-center text-[#ff00ff] text-lg bg-black border-2 border-[#00ffff] p-4 shadow-[-4px_4px_0px_#ff00ff]">
            <p>&gt; INPUT_REQUIRED: <span className="text-[#00ffff]">W A S D</span> OR <span className="text-[#00ffff]">ARROWS</span></p>
            <p className="mt-2">&gt; INTERRUPT: <span className="text-[#00ffff]">SPACEBAR</span></p>
          </div>
        </div>

      </div>
    </div>
  );
}
