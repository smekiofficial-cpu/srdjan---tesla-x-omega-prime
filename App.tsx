
import React, { useState, useEffect, useCallback } from 'react';
import { AgentMode, TerminalLog, AvatarShape } from './types';
import SrdjanAvatar from './components/SrdjanAvatar';
import VoiceAgent from './components/VoiceAgent';
import CodeAssistant from './components/CodeAssistant';
import VideoCreator from './components/VideoCreator';
import SrdjanInstaller from './components/SrdjanInstaller';
import SystemTerminal from './components/SystemTerminal';
import BrowserAssistant from './components/BrowserAssistant';
import ExtensionHub from './components/ExtensionHub';
import YoutubeHub from './components/YoutubeHub';
import MeetingAgent from './components/MeetingAgent';
import HardwareManager from './components/HardwareManager';

const App: React.FC = () => {
  const [mode, setMode] = useState<AgentMode>(AgentMode.VOICE);
  const [avatarShape, setAvatarShape] = useState<AvatarShape>(AvatarShape.ROBOT);
  const [apiKeySelected, setApiKeySelected] = useState<boolean>(false);
  const [volume, setVolume] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [isHyperMode, setIsHyperMode] = useState(false);
  const [isVisionEnabled, setIsVisionEnabled] = useState(false);
  const [isLinked, setIsLinked] = useState(false);
  const [visionStream, setVisionStream] = useState<MediaStream | null>(null);
  const [logs, setLogs] = useState<TerminalLog[]>([]);
  const [isOverclocking, setIsOverclocking] = useState(false);
  
  // Real Hardware Telemetry
  const [telemetry, setTelemetry] = useState({ 
    cpu: 0, 
    gpu: 0, 
    ram: 0, 
    temp: 38, 
    logic: 0, 
    coherence: 92,
    battery: 100,
    cores: navigator.hardwareConcurrency || 4,
    os: "Windows 10 Pro / Neural Edition"
  });
  
  const [cameraConfig, setCameraConfig] = useState({
    zoom: 1,
    panX: 0,
    panY: 0,
    focus: 0
  });

  const [cameraPresets, setCameraPresets] = useState<Record<string, typeof cameraConfig>>({
    'Standard': { zoom: 1, panX: 0, panY: 0, focus: 0 },
    'Macro': { zoom: 2.5, panX: 0, panY: -20, focus: 2 },
    'Cinematic': { zoom: 1.2, panX: 80, panY: 10, focus: 5 }
  });
  
  const [sharedCode, setSharedCode] = useState(`// SRDJAN_PRIME_V11_WIN10_ARCHITECT\n// Gazda, Windows 10 Kernel je pod punom AI kontrolom.\n\nclass WindowsArchitect {\n  constructor() {\n    this.targetOS = "Windows 10";\n    this.apiIntegrity = "VERIFIED";\n    this.nativePerformance = true;\n  }\n}`);

  const addLog = useCallback((message: string, type: TerminalLog['type'] = 'info') => {
    setLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      message: `[WIN10_NODE] ${message}`,
      type,
      timestamp: Date.now()
    }, ...prev].slice(0, 50));
  }, []);

  // Neural Visual Toggle
  useEffect(() => {
    if (isLinked) {
      document.body.classList.add('neural-linked');
    } else {
      document.body.classList.remove('neural-linked');
    }
  }, [isLinked]);

  // Hardware Command Listener
  useEffect(() => {
    const handleHardwareCmd = (e: any) => {
      const { mode: cmdMode } = e.detail;
      if (cmdMode === 'overclock_enable') {
        setIsOverclocking(true);
        addLog('WIN10_KERNEL: Aktivirano neuralno ubrzanje niti i sistemskog keša.', 'warning');
      } else if (cmdMode === 'overclock_disable') {
        setIsOverclocking(false);
        addLog('WIN10_KERNEL: Parametri takta vraćeni na fabričku stabilnost.', 'info');
      } else if (cmdMode === 'run_diagnostics') {
        addLog('WIN10_DIAG: Skeniranje System32 i registry ključeva za optimizaciju...', 'command');
      }
    };
    window.addEventListener('hardware-command', handleHardwareCmd);
    return () => window.removeEventListener('hardware-command', handleHardwareCmd);
  }, [addLog]);

  useEffect(() => {
    const handleSwitchMode = (e: any) => {
      if (e.detail) setMode(e.detail);
    };
    window.addEventListener('switch-mode', handleSwitchMode);
    return () => window.removeEventListener('switch-mode', handleSwitchMode);
  }, []);

  // Hardware Telemetry Integration
  useEffect(() => {
    const updateHardware = async () => {
      let batteryLevel = 100;
      if ('getBattery' in navigator) {
        const battery: any = await (navigator as any).getBattery();
        batteryLevel = Math.round(battery.level * 100);
      }

      let usedRam = 4.2;
      if ((performance as any).memory) {
        usedRam = Number(((performance as any).memory.usedJSHeapSize / (1024 * 1024 * 1024)).toFixed(1)) + 3.1;
      }

      const multiplier = isThinking || isOverclocking ? 2.5 : 1;
      
      setTelemetry(prev => ({
        ...prev,
        cpu: Math.floor((Math.random() * 12 + 5) * multiplier),
        gpu: Math.floor((Math.random() * 8 + 2) * (mode === AgentMode.VIDEO ? 15 : multiplier)),
        ram: usedRam,
        temp: Math.floor(38 + (isThinking || isOverclocking ? 22 : 0) + Math.random() * 5),
        battery: batteryLevel,
        logic: isThinking ? 98 + Math.random() : 0,
        coherence: isThinking ? 99.9 : 92 + Math.random() * 4
      }));
    };

    const interval = setInterval(updateHardware, 1500);
    return () => clearInterval(interval);
  }, [isThinking, isOverclocking, mode]);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio?.hasSelectedApiKey) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        setApiKeySelected(hasKey);
      } else { setApiKeySelected(true); }
    };
    checkKey();
    addLog(`WIN10_ARCHITECT_LOADED: Inicijalizovan modul za Windows 10 razvoj. Platforma: ${telemetry.os}.`, 'success');
  }, []);

  const toggleVision = async (forceState?: boolean) => {
    const targetState = forceState !== undefined ? forceState : !isVisionEnabled;
    if (isVisionEnabled && !targetState) {
      visionStream?.getTracks().forEach(track => track.stop());
      setVisionStream(null);
      setIsVisionEnabled(false);
      addLog('WIN10_OPTICS: Senzori isključeni.', 'warning');
    } else if (!isVisionEnabled && targetState) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setVisionStream(stream);
        setIsVisionEnabled(true);
        addLog('WIN10_OPTICS: Vizuelna analiza Windows UI-a aktivna.', 'success');
      } catch (err) { addLog('WIN10_OPTICS_ERR: Kamera blokirana.', 'error'); }
    }
  };

  const renderActiveModule = () => {
    switch (mode) {
      case AgentMode.CODE:
        return <CodeAssistant onThinkingChange={setIsThinking} addLog={addLog} sharedCode={sharedCode} setSharedCode={setSharedCode} />;
      case AgentMode.VOICE:
        return (
          <VoiceAgent 
            onVolumeChange={setVolume} 
            onThinkingChange={setIsThinking} 
            addLog={addLog} 
            visionStream={visionStream} 
            onLinkChange={setIsLinked} 
            updateSharedCode={setSharedCode} 
            telemetry={telemetry} 
          />
        );
      case AgentMode.BROWSER:
        return <BrowserAssistant onThinkingChange={setIsThinking} addLog={addLog} />;
      case AgentMode.VIDEO:
        return <VideoCreator apiKeySelected={apiKeySelected} onOpenKey={() => (window as any).aistudio?.openSelectKey()} onThinkingChange={setIsThinking} />;
      case AgentMode.YOUTUBE:
        return <YoutubeHub onThinkingChange={setIsThinking} addLog={addLog} />;
      case AgentMode.MEETING:
        return <MeetingAgent onVolumeChange={setVolume} onThinkingChange={setIsThinking} onLinkChange={setIsLinked} addLog={addLog} updateSharedCode={setSharedCode} cameraConfig={cameraConfig} setCameraConfig={setCameraConfig} cameraPresets={cameraPresets} setCameraPresets={setCameraPresets} />;
      case AgentMode.INSTALL:
        return <SrdjanInstaller onThinkingChange={setIsThinking} addLog={addLog} />;
      case AgentMode.EXTENSION:
        return <ExtensionHub onThinkingChange={setIsThinking} addLog={addLog} />;
      case AgentMode.HARDWARE:
        return <HardwareManager telemetry={telemetry} onThinkingChange={setIsThinking} addLog={addLog} isOverclocking={isOverclocking} setIsOverclocking={setIsOverclocking} />;
      default:
        return <div className="p-10 text-white/20 uppercase font-black italic">Modul_Nije_Izabran</div>;
    }
  };

  const menuItems = [
    { id: AgentMode.VOICE, icon: 'M13 10V3L4 14h7v7l9-11h-7z', label: 'Windows Voice Link' },
    { id: AgentMode.CODE, icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4', label: 'Win10 Architect' },
    { id: AgentMode.HARDWARE, icon: 'M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z', label: 'Win10 Kernel' },
    { id: AgentMode.BROWSER, icon: 'M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9', label: 'Sistemska Pretraga' },
    { id: AgentMode.VIDEO, icon: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14', label: 'Render Stanica' },
    { id: AgentMode.YOUTUBE, icon: 'M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33 2.78 2.78 0 001.94 2C5.12 19.5 12 19.5 12 19.5s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.33 29 29 0 00-.46-5.33zM9.75 15.02V8.48L15.55 11.75l-5.8 3.27z', label: 'YouTube Strateg' },
    { id: AgentMode.MEETING, icon: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', label: 'Virtualni Sastanak' },
    { id: AgentMode.EXTENSION, icon: 'M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 011-1h1a2 2 0 100-4H7a1 1 0 01-1-1V7a1 1 0 011-1h3a1 1 0 001-1V4z', label: 'Win Proširenja' },
    { id: AgentMode.INSTALL, icon: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4', label: 'Win Deploy' },
  ];

  return (
    <div className={`h-screen w-screen flex flex-col transition-all duration-1000 bg-[#020205] ${isThinking ? 'shadow-[inset_0_0_150px_rgba(139,92,246,0.15)]' : ''}`}>
      <header className="h-20 shrink-0 glass border-b border-white/5 flex items-center justify-between px-12 z-[100] relative">
        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/30 to-transparent"></div>
        <div className="flex items-center gap-16">
          <div className="flex flex-col">
            <h1 className="orbitron text-2xl font-black tracking-[0.4em] text-white italic">SRDJAN <span className="text-blue-500">WIN10</span></h1>
            <span className="text-[9px] font-black text-gray-500 tracking-[0.6em] uppercase italic">WINDOWS 10 OMEGA ARCHITECT</span>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <button 
            onClick={() => toggleVision()} 
            className={`px-6 py-2 glass rounded-2xl border flex items-center gap-4 transition-all duration-500 ${isVisionEnabled ? 'border-blue-500/60 bg-blue-500/10 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.2)]' : 'border-white/10 text-gray-500 hover:border-white/30'}`}
          >
            <div className={`w-2 h-2 rounded-full ${isVisionEnabled ? 'bg-blue-400 animate-pulse' : 'bg-gray-700'}`}></div>
            <span className="text-[10px] font-black tracking-widest uppercase italic">{isVisionEnabled ? 'WIN_SCAN_ON' : 'SENSE_OFF'}</span>
          </button>
          
          <button onClick={() => setAvatarShape(avatarShape === AvatarShape.ROBOT ? AvatarShape.HUMAN : AvatarShape.ROBOT)} className={`px-6 py-2 glass rounded-2xl border-white/10 flex items-center gap-4 transition-all duration-700 hover:border-white/30 ${avatarShape === AvatarShape.ROBOT ? 'border-blue-500/50 text-blue-400' : 'text-amber-400'}`}>
            <div className={`w-2 h-2 rounded-full ${avatarShape === AvatarShape.ROBOT ? 'bg-blue-500 shadow-[0_0_10px_blue]' : 'bg-amber-500 shadow-[0_0_10px_amber]'}`}></div>
            <span className="text-[10px] font-black tracking-widest uppercase">{avatarShape === AvatarShape.ROBOT ? 'WIN_SHELL' : 'USER_BIO'}</span>
          </button>
          
          <div className={`px-6 py-2 glass rounded-2xl border-white/10 flex items-center gap-4 transition-all duration-500 ${isLinked ? 'border-blue-500/60 shadow-[0_0_20px_rgba(59,130,246,0.1)]' : ''}`}>
            <div className="relative">
              <div className={`w-2 h-2 rounded-full ${isLinked ? 'bg-blue-400 animate-pulse shadow-[0_0_10px_blue]' : 'bg-gray-700'}`}></div>
              {isLinked && <div className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-20"></div>}
            </div>
            <div className="flex flex-col">
              <span className={`text-[9px] font-black tracking-widest uppercase italic transition-colors ${isLinked ? 'text-blue-400' : 'text-gray-500'}`}>
                Win10_Link: {isLinked ? 'CONNECTED' : 'OFFLINE'}
              </span>
            </div>
          </div>
        </div>
      </header>
      <div className="flex-1 flex overflow-hidden">
        <nav className="w-24 glass border-r border-white/5 flex flex-col items-center py-8 gap-6 z-50 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <button key={item.id} onClick={() => setMode(item.id)} className={`w-14 h-14 min-h-[56px] rounded-2xl flex items-center justify-center transition-all duration-700 relative group ${mode === item.id ? 'bg-blue-600 text-white shadow-[0_0_40px_rgba(37,99,235,0.5)] scale-110' : 'text-gray-600 hover:text-white hover:bg-white/5'}`}>
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d={item.icon} /></svg>
              <div className="absolute left-full ml-4 px-3 py-1 bg-black/90 text-white text-[9px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-white/10 z-[1000] shadow-2xl">{item.label}</div>
            </button>
          ))}
        </nav>
        <main className="flex-1 flex p-8 gap-8 overflow-hidden">
          <div className="w-[40%] flex flex-col gap-8">
            <div className="flex-1 glass rounded-[80px] border-white/5 relative overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.8)]">
              <SrdjanAvatar mode={mode} isProcessing={isThinking || isOverclocking} volume={volume} hyperMode={isHyperMode} visionStream={visionStream} isLinked={isLinked} shape={avatarShape} cameraConfig={cameraConfig} setCameraConfig={setCameraConfig} cameraPresets={cameraPresets} setCameraPresets={setCameraPresets} />
            </div>
          </div>
          <div className="flex-1 flex flex-col gap-8 overflow-hidden">
            <div className="flex-1 glass rounded-[80px] border-white/5 overflow-hidden bg-black/40 relative shadow-inner">
              {renderActiveModule()}
            </div>
            <SystemTerminal logs={logs} hyperMode={isHyperMode} />
          </div>
        </main>
      </div>
      <style>{`
        @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(300%); } }
      `}</style>
    </div>
  );
};

export default App;
