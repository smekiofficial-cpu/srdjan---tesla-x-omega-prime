
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { AgentMode, AvatarShape, Perception } from '../types';

interface SrdjanAvatarProps {
  mode: AgentMode;
  isProcessing?: boolean;
  volume?: number; 
  hyperMode?: boolean;
  visionStream?: MediaStream | null;
  isLinked?: boolean;
  shape?: AvatarShape;
  cameraConfig?: {
    zoom: number;
    panX: number;
    panY: number;
    focus: number;
  };
  setCameraConfig?: React.Dispatch<React.SetStateAction<{
    zoom: number;
    panX: number;
    panY: number;
    focus: number;
  }>>;
  cameraPresets?: Record<string, any>;
  setCameraPresets?: React.Dispatch<React.SetStateAction<Record<string, any>>>;
}

const SrdjanAvatar: React.FC<SrdjanAvatarProps> = ({ 
  mode, 
  isProcessing = false, 
  volume = 0, 
  hyperMode = false, 
  visionStream = null, 
  isLinked = false, 
  shape = AvatarShape.HUMAN,
  cameraConfig = { zoom: 1, panX: 0, panY: 0, focus: 0 },
  setCameraConfig,
  cameraPresets = {},
  setCameraPresets
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [jitters, setJitters] = useState<number[]>(new Array(12).fill(0));
  const [blink, setBlink] = useState(false);
  const [isNeuralScanActive, setIsNeuralScanActive] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  
  // Camera Feedback States
  const [cameraFeedback, setCameraFeedback] = useState<{ param: string, value: string } | null>(null);
  const prevConfigRef = useRef(cameraConfig);

  // Keystream Particles
  const characters = "01<>{}[]/\\_#@!?;:".split("");
  const particles = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      char: characters[Math.floor(Math.random() * characters.length)],
      delay: Math.random() * 5,
      duration: 2 + Math.random() * 3,
      left: 20 + Math.random() * 60,
      top: 10 + Math.random() * 80,
    }));
  }, []);

  // Window Projections
  const windowProjections = useMemo(() => {
    return Array.from({ length: 4 }).map((_, i) => ({
      id: i,
      delay: i * 0.8,
      rotation: (i * 90) - 45,
      dist: 250 + (i * 20),
      size: 100 + (Math.random() * 50)
    }));
  }, []);

  useEffect(() => {
    setIsNeuralScanActive(!!visionStream);
    if (videoRef.current && visionStream) videoRef.current.srcObject = visionStream;
  }, [visionStream]);

  // Track Camera Config Changes for HUD Feedback
  useEffect(() => {
    const changes: { param: string, value: string }[] = [];
    if (prevConfigRef.current.zoom !== cameraConfig.zoom) {
      changes.push({ param: 'OPTIC_ZOOM', value: `${cameraConfig.zoom.toFixed(2)}x` });
    }
    if (prevConfigRef.current.panX !== cameraConfig.panX || prevConfigRef.current.panY !== cameraConfig.panY) {
      changes.push({ param: 'GIMBAL_POS', value: `${cameraConfig.panX.toFixed(0)},${cameraConfig.panY.toFixed(0)}` });
    }
    if (prevConfigRef.current.focus !== cameraConfig.focus) {
      changes.push({ param: 'NEURAL_FOCUS', value: `${cameraConfig.focus.toFixed(1)}px` });
    }

    if (changes.length > 0) {
      setCameraFeedback(changes[0]);
      const timer = setTimeout(() => setCameraFeedback(null), 1500);
      prevConfigRef.current = cameraConfig;
      return () => clearTimeout(timer);
    }
  }, [cameraConfig]);

  useEffect(() => {
    const blinkInterval = setInterval(() => { setBlink(true); setTimeout(() => setBlink(false), 120); }, 4500);
    return () => clearInterval(blinkInterval);
  }, []);

  useEffect(() => {
    if (volume > 0.01) {
      const interval = setInterval(() => setJitters(prev => prev.map(() => 0.8 + Math.random() * 0.4)), 50);
      return () => clearInterval(interval);
    } else setJitters(new Array(12).fill(1));
  }, [volume]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current || isCalibrating) return;
      const rect = containerRef.current.getBoundingClientRect();
      setMousePos({ x: (e.clientX - rect.left - rect.width / 2) / 100, y: (e.clientY - rect.top - rect.height / 2) / 100 });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isCalibrating]);

  const resetCamera = () => {
    setCameraConfig?.({ zoom: 1, panX: 0, panY: 0, focus: 0 });
  };

  const handleConfigChange = (key: keyof typeof cameraConfig, value: number) => {
    setCameraConfig?.(prev => ({ ...prev, [key]: value }));
  };

  const cameraStyles: React.CSSProperties = {
    transform: `scale(${cameraConfig.zoom}) translate(${cameraConfig.panX}px, ${cameraConfig.panY}px) rotateY(${mousePos.x + (isProcessing ? 2 : 0)}deg) rotateX(${-mousePos.y + (isProcessing ? -2 : 0)}deg)`,
    filter: `blur(${cameraConfig.focus}px) ${isNeuralScanActive ? 'saturate(130%)' : ''}`,
    transition: isCalibrating ? `transform 0.1s linear, filter 0.1s linear` : `transform 1.2s cubic-bezier(0.19, 1, 0.22, 1), filter 1s ease`,
    transformOrigin: 'center 40%',
  };

  return (
    <div ref={containerRef} className="relative w-full h-full flex flex-col items-center justify-center perspective-[2500px] overflow-hidden bg-[#020205]">
      
      {/* CALIBRATION GRID OVERLAY */}
      {isCalibrating && (
        <div className="absolute inset-0 z-40 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#06b6d4_1px,transparent_1px),linear-gradient(to_bottom,#06b6d4_1px,transparent_1px)] bg-[size:40px_40px]"></div>
          <div className="absolute top-1/2 left-0 w-full h-[1px] bg-cyan-500/40 shadow-[0_0_10px_cyan]"></div>
          <div className="absolute left-1/2 top-0 w-[1px] h-full bg-cyan-500/40 shadow-[0_0_10px_cyan]"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-2 border-cyan-500/20 rounded-full animate-pulse"></div>
          <div className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-black text-cyan-400 uppercase tracking-[0.5em] italic animate-pulse">Neural_Alignment_Active</div>
        </div>
      )}

      {/* CAMERA CONFIG FEEDBACK HUD */}
      {cameraFeedback && (
        <div className="absolute top-10 right-10 z-[100] animate-fade-in pointer-events-none">
          <div className="glass px-6 py-4 rounded-2xl border-cyan-500/40 bg-cyan-500/10 flex flex-col gap-1 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
             <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></div>
                <span className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.2em] italic">Optic_Override</span>
             </div>
             <div className="flex items-baseline gap-3">
                <span className="text-[9px] font-mono text-gray-500 uppercase">{cameraFeedback.param}:</span>
                <span className="text-xl font-black text-white italic tracking-widest animate-pulse">{cameraFeedback.value}</span>
             </div>
             <div className="w-full h-[1px] bg-cyan-500/20 mt-2 relative overflow-hidden">
                <div className="absolute inset-0 bg-cyan-400 animate-[progress_1.5s_linear_forwards]"></div>
             </div>
          </div>
        </div>
      )}

      {/* CALIBRATION CONTROLS PANEL */}
      <div className={`absolute bottom-10 right-10 z-[110] flex flex-col gap-4 items-end transition-all duration-500 ${isCalibrating ? 'translate-y-0' : 'translate-y-4 opacity-40 hover:opacity-100'}`}>
        <button 
          onClick={() => setIsCalibrating(!isCalibrating)}
          className={`p-4 rounded-2xl glass border transition-all flex items-center gap-3 ${isCalibrating ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.2)]' : 'border-white/10 text-gray-500 hover:border-white/30'}`}
        >
          <svg className={`w-5 h-5 ${isCalibrating ? 'animate-spin-slow' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          <span className="text-[10px] font-black uppercase tracking-widest">{isCalibrating ? 'Zatvori_Kalibraciju' : 'Podešavanje_Optike'}</span>
        </button>

        {isCalibrating && (
          <div className="glass p-6 rounded-[32px] border-cyan-500/20 bg-black/80 shadow-2xl w-64 animate-slide-up flex flex-col gap-6">
            <div className="space-y-4">
               {[
                 { label: 'ZOOM', key: 'zoom', min: 0.5, max: 3, step: 0.1 },
                 { label: 'PAN_X', key: 'panX', min: -300, max: 300, step: 1 },
                 { label: 'PAN_Y', key: 'panY', min: -300, max: 300, step: 1 },
                 { label: 'FOCUS', key: 'focus', min: 0, max: 10, step: 0.1 }
               ].map(cfg => (
                 <div key={cfg.key} className="space-y-1.5">
                    <div className="flex justify-between items-center text-[9px] font-black text-gray-500 uppercase tracking-widest">
                       <span>{cfg.label}</span>
                       <span className="text-cyan-400 font-mono">{(cameraConfig as any)[cfg.key]}</span>
                    </div>
                    <input 
                      type="range" min={cfg.min} max={cfg.max} step={cfg.step}
                      value={(cameraConfig as any)[cfg.key]}
                      onChange={(e) => handleConfigChange(cfg.key as any, parseFloat(e.target.value))}
                      className="w-full h-1 bg-white/5 rounded-full appearance-none cursor-pointer accent-cyan-500"
                    />
                 </div>
               ))}
            </div>

            <button 
              onClick={resetCamera}
              className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-gray-400 text-[9px] font-black uppercase tracking-[0.3em] hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 transition-all flex items-center justify-center gap-3"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              Reset_Optike
            </button>
          </div>
        )}
      </div>

      {/* WINDOW PROJECTIONS EFFECT */}
      {isProcessing && (
        <div className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center">
           {windowProjections.map(w => (
             <div 
               key={w.id}
               className="absolute glass border border-purple-500/20 bg-purple-500/5 animate-[orbit_8s_linear_infinite]"
               style={{ 
                 width: `${w.size}px`, 
                 height: `${w.size * 0.7}px`, 
                 animationDelay: `-${w.delay}s`,
                 transform: `rotateY(${w.rotation}deg) translateZ(${w.dist}px)`
               }}
             >
                <div className="w-full h-2 bg-purple-500/20 mb-2"></div>
                <div className="px-2 space-y-1">
                   <div className="w-full h-1 bg-white/5"></div>
                   <div className="w-2/3 h-1 bg-white/5"></div>
                   <div className="w-full h-1 bg-white/5"></div>
                </div>
             </div>
           ))}
        </div>
      )}

      {/* KEYSTREAM OVERLAY */}
      {isProcessing && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          {particles.map(p => (
            <div 
              key={p.id}
              className="absolute text-purple-500/40 font-mono text-xs animate-[float_4s_linear_infinite]"
              style={{ 
                left: `${p.left}%`, 
                top: `${p.top}%`, 
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`
              }}
            >
              {p.char}
            </div>
          ))}
        </div>
      )}

      {/* HUD: HID & HW OVERRIDE MONITOR */}
      <div className={`absolute top-10 left-10 w-64 glass p-6 rounded-[32px] z-[60] border-orange-500/30 bg-black/60 transition-all duration-1000 ${isLinked ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
         <div className="flex items-center gap-3 mb-4">
            <div className={`w-2 h-2 rounded-full animate-pulse shadow-[0_0_10px_orange] ${isProcessing ? 'bg-red-500' : 'bg-orange-500'}`}></div>
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{isProcessing ? 'SYSTEM_ORCHESTRATION' : 'OPTIC_LINK_IDLE'}</span>
         </div>
         <div className="space-y-3 font-mono text-[7px] text-orange-400/70">
            <div className="flex justify-between"><span>POINTER_STATE:</span><span>{isProcessing ? 'LOCKED' : 'SCANNING'}</span></div>
            <div className="flex justify-between"><span>THERMAL_MAP:</span><span className={isProcessing ? 'text-red-500' : ''}>{isProcessing ? '84°C' : '42°C'}</span></div>
            <div className="w-full h-1 bg-white/5 rounded-full mt-2 overflow-hidden">
              <div className={`h-full transition-all duration-1000 ${isProcessing ? 'bg-red-500 w-full' : 'bg-orange-500 w-1/3'}`}></div>
            </div>
         </div>
      </div>

      <div className={`absolute inset-0 pointer-events-none z-50 p-12 flex flex-col justify-between transition-all duration-1000 ${isLinked ? 'opacity-100' : 'opacity-40'}`}>
        <div className="flex justify-between items-start">
          <div className="flex flex-col gap-6 w-80">
            <div className="flex items-center gap-5">
              <div className={`w-5 h-5 rounded-sm rotate-45 border transition-all duration-700 ${isProcessing ? 'bg-orange-500 shadow-[0_0_20px_orange]' : 'bg-cyan-500/20 border-cyan-500/40'}`}></div>
              <span className="text-[13px] font-black tracking-[0.6em] text-white italic uppercase">SRDJAN_HW_V11</span>
            </div>
          </div>
          <div className="text-right">
             <div className="text-2xl font-black text-white italic tracking-widest uppercase">SRDJAN_PRIME</div>
             <div className="text-[10px] text-purple-500 font-bold tracking-[0.4em] uppercase">Hardware Architect</div>
          </div>
        </div>
      </div>

      <div className="relative z-20" style={cameraStyles}>
        <div className={`flex flex-col items-center transition-all duration-1000 ${isProcessing ? 'scale-105' : ''}`}>
          <div className={`w-80 h-[520px] glass border-white/20 rounded-[140px] relative overflow-hidden flex flex-col items-center transition-all duration-700 
            ${shape === AvatarShape.ROBOT ? 'bg-slate-950/95 border-purple-500/40 shadow-2xl' : 'bg-amber-950/5 border-amber-500/40 shadow-2xl'}
            ${isProcessing ? 'shadow-[0_0_60px_rgba(249,115,22,0.3)] border-orange-500/50' : ''}`}>
            
            <div className="mt-24 relative w-64 h-80 flex flex-col items-center">
              {shape === AvatarShape.ROBOT ? (
                 <div className={`w-60 h-68 bg-slate-900/90 rounded-[90px] border-2 flex flex-col items-center justify-center transition-all duration-1000 ${isProcessing ? 'border-orange-500/80 shadow-[inset_0_0_30px_rgba(249,115,22,0.2)]' : 'border-purple-500/20'}`}>
                    <div className="flex gap-20 mb-16">
                       <div className="w-16 h-16 rounded-[28px] bg-black border border-purple-500/40 flex items-center justify-center relative">
                          <div className={`w-8 h-8 rounded-full ${isProcessing ? 'bg-orange-400 shadow-[0_0_20px_orange] scale-110' : 'bg-purple-900/40'} transition-all`}></div>
                       </div>
                       <div className="w-16 h-16 rounded-[28px] bg-black border border-purple-500/40 flex items-center justify-center relative">
                          <div className={`w-8 h-8 rounded-full ${isProcessing ? 'bg-orange-400 shadow-[0_0_20px_orange] scale-110' : 'bg-purple-900/40'} transition-all`}></div>
                       </div>
                    </div>
                    <div className={`w-40 h-12 bg-black/95 rounded-2xl border flex items-center justify-center gap-3 px-6 shadow-inner transition-colors ${isProcessing ? 'border-orange-500/40' : 'border-purple-500/20'}`}>
                       {[...Array(8)].map((_, i) => <div key={i} className={`w-1.5 rounded-full transition-all ${isProcessing ? 'bg-orange-500 shadow-[0_0_10px_orange]' : 'bg-purple-950/50'}`} style={{ height: `${6 + volume * 140 * jitters[i]}px` }}></div>)}
                    </div>
                 </div>
              ) : (
                <div className={`relative w-52 h-60 bg-gradient-to-b from-white/[0.04] to-transparent rounded-[70px] border flex flex-col items-center pt-14 transition-all duration-1000 ${isProcessing ? 'border-orange-400/40 shadow-[0_0_30px_rgba(249,115,22,0.1)]' : 'border-white/5'}`}>
                   <div className="flex gap-18">
                      <div className={`w-8 h-3 bg-amber-400/10 rounded-full transition-all duration-200 ${blink ? 'scale-y-0' : 'scale-y-100'}`}><div className={`w-3 h-3 rounded-full mx-auto ${isProcessing ? 'bg-orange-400 shadow-[0_0_10px_white]' : 'bg-white'}`}></div></div>
                      <div className={`w-8 h-3 bg-amber-400/10 rounded-full transition-all duration-200 ${blink ? 'scale-y-0' : 'scale-y-100'}`}><div className={`w-3 h-3 rounded-full mx-auto ${isProcessing ? 'bg-orange-400 shadow-[0_0_10px_white]' : 'bg-white'}`}></div></div>
                   </div>
                   <div className="mt-16 flex items-end gap-2.5 h-16">
                    {[...Array(6)].map((_, i) => <div key={i} className={`w-2 rounded-full transition-all duration-100 ${isProcessing ? 'bg-orange-500 shadow-[0_0_10px_orange]' : 'bg-amber-500/50'}`} style={{ height: `${10 + volume * 120 * jitters[i]}px` }} />)}
                   </div>
                </div>
              )}
            </div>
            <div className="mt-16 text-center">
              <h2 className={`text-3xl font-black italic tracking-[0.5em] transition-all duration-1000 ${isProcessing ? 'text-orange-400 drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]' : 'text-gray-200'}`}>SRDJAN</h2>
              <p className="text-[8px] font-mono text-gray-500 uppercase tracking-widest mt-2">V11_HARDWARE_KERNEL</p>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes float { 
          from { transform: translateY(0); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          to { transform: translateY(-40px); opacity: 0; }
        }
        @keyframes orbit {
          from { transform: rotateY(0deg) translateZ(300px) rotateY(0deg); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          to { transform: rotateY(360deg) translateZ(300px) rotateY(-360deg); opacity: 0; }
        }
        @keyframes progress {
          from { transform: translateX(-100%); }
          to { transform: translateX(0%); }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
        .animate-spin-slow { animation: spin 8s linear infinite; }
        input[type='range']::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 12px;
          height: 12px;
          background: #06b6d4;
          border-radius: 50%;
          cursor: pointer;
          box-shadow: 0 0 10px #06b6d4;
        }
      `}</style>
    </div>
  );
};

export default SrdjanAvatar;
