import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Smartphone, Maximize2, Minimize2, X, Minus, Square } from 'lucide-react';
import { PlatformService } from '../services/platformService';

interface RessoAndroidFrameProps {
  children: React.ReactNode;
}

export const RessoAndroidFrame: React.FC<RessoAndroidFrameProps> = ({ children }) => {
  const [timeStr, setTimeStr] = useState('22:15');
  const [isPhoneMode, setIsPhoneMode] = useState(true);
  const isElectron = PlatformService.isElectron();

  // Update clock every minute
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const h = now.getHours().toString().padStart(2, '0');
      const m = now.getMinutes().toString().padStart(2, '0');
      setTimeStr(`${h}:${m}`);
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="w-screen h-screen bg-[#07070c] flex items-center justify-center overflow-hidden relative">
      {/* Ambient background glow on desktop */}
      <div className="absolute w-[600px] h-[600px] bg-gradient-to-tr from-pink-600/15 via-purple-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Top Desktop Controls Bar */}
      <div className="absolute top-3 right-4 z-50 flex items-center gap-2">
        {/* Toggle Phone Canvas vs Full Screen */}
        <button
          onClick={() => setIsPhoneMode(!isPhoneMode)}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs text-white backdrop-blur-md transition-all shadow-lg"
          title={isPhoneMode ? 'Expand to Full Monitor' : 'Switch to Android Phone Canvas'}
        >
          {isPhoneMode ? (
            <>
              <Maximize2 size={13} className="text-pink-400" />
              <span>Full Screen</span>
            </>
          ) : (
            <>
              <Smartphone size={13} className="text-pink-400" />
              <span>Android Phone Mode</span>
            </>
          )}
        </button>

        {/* Windows Window Controls (in Electron) */}
        {isElectron && (
          <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md rounded-full border border-white/10 p-1">
            <button
              onClick={() => PlatformService.minimizeWindow()}
              className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Minimize"
            >
              <Minus size={13} />
            </button>
            <button
              onClick={() => PlatformService.maximizeWindow()}
              className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Maximize"
            >
              <Square size={11} />
            </button>
            <button
              onClick={() => PlatformService.closeWindow()}
              className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-red-600 transition-colors"
              title="Close"
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Main Phone / Screen Container */}
      <div
        className={`relative transition-all duration-300 flex flex-col overflow-hidden bg-black ${
          isPhoneMode
            ? 'w-full h-full md:max-w-[420px] md:h-[92vh] md:max-h-[880px] md:rounded-[44px] md:border-[8px] md:border-zinc-800 md:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)]'
            : 'w-full h-full'
        }`}
      >
        {/* Android Top Status Bar (Draggable window in Electron) */}
        <div className="titlebar-drag h-8 bg-black/40 backdrop-blur-md flex items-center justify-between px-6 text-white text-[11px] font-semibold shrink-0 z-40 select-none cursor-move">
          {/* Time */}
          <span className="titlebar-nodrag">{timeStr}</span>

          {/* Punch-hole camera (Notch) */}
          <div className="w-4 h-4 rounded-full bg-black border border-zinc-800 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
          </div>

          {/* Android Icons: 5G, WiFi, Battery */}
          <div className="titlebar-nodrag flex items-center gap-1.5 text-zinc-300 text-[10px]">
            <span className="font-mono text-[9px] font-bold">5G</span>
            <Wifi size={12} />
            <div className="flex items-center gap-0.5">
              <span className="text-[9px] font-mono">98%</span>
              <Battery size={13} className="text-emerald-400 fill-emerald-400" />
            </div>
          </div>
        </div>

        {/* Content Viewport */}
        <div className="flex-1 relative overflow-hidden flex flex-col">{children}</div>
      </div>
    </div>
  );
};
