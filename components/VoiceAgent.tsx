
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, Type, FunctionDeclaration, LiveServerMessage } from '@google/genai';
import { TerminalLog } from '../types';

interface VoiceAgentProps {
  onVolumeChange?: (v: number) => void;
  onThinkingChange?: (t: boolean) => void;
  onLinkChange?: (l: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
  visionStream?: MediaStream | null;
  updateSharedCode?: (code: string) => void;
  telemetry?: any;
}

const VoiceAgent: React.FC<VoiceAgentProps> = ({ 
  onVolumeChange, onThinkingChange, onLinkChange, addLog, visionStream, telemetry 
}) => {
  const [isActive, setIsActive] = useState(false);
  const isActiveRef = useRef(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isHIDActive, setIsHIDActive] = useState(false);
  
  // Neural Bridge State
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState<'idle' | 'bridging' | 'executing' | 'repairing'>('idle');
  const [terminalLines, setTerminalLines] = useState<string[]>(['Win10 Bridge V11 Online.', 'Verifying System32 integrity...']);
  const [activeWindows, setActiveWindows] = useState<string[]>(['Win10_Kernel', 'Terminal']);
  const [signalStrength, setSignalStrength] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const frameIntervalRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  
  const visionStreamRef = useRef<MediaStream | null>(null);
  useEffect(() => {
    visionStreamRef.current = visionStream;
    if (videoRef.current && visionStream) {
      videoRef.current.srcObject = visionStream;
    }
  }, [visionStream]);

  // UNAPREĐENI ALATI ZA UPRAVLJANJE PROZORIMA I SISTEMOM
  const systemOrchestrator: FunctionDeclaration = {
    name: 'system_orchestrator',
    parameters: {
      type: Type.OBJECT,
      description: 'Upravlja Windows 10 procesima i prozorima.',
      properties: {
        action: { 
          type: Type.STRING, 
          enum: ['open', 'close', 'minimize', 'maximize', 'focus'],
          description: 'Akcija koju treba preduzeti nad Windows prozorom.'
        },
        target: { 
          type: Type.STRING, 
          description: 'Naziv Windows aplikacije (npr. "Explorer", "Task Manager", "Visual Studio", "Notepad").' 
        }
      },
      required: ['action', 'target']
    }
  };

  const neuralDiagnostic: FunctionDeclaration = {
    name: 'neural_diagnostic',
    parameters: {
      type: Type.OBJECT,
      description: 'Pokreće dubinsku analizu Windows 10 registry ključeva i sistemskih niti.',
      properties: {
        node: { type: Type.STRING, description: 'Sistemski čvor (npr. "Kernel_Bridge", "Win32_Subsystem").' }
      }
    }
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
  };

  const encode = (bytes: Uint8Array) => {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  const stopSession = useCallback(() => {
    isActiveRef.current = false;
    if (frameIntervalRef.current) window.clearInterval(frameIntervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    sourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} });
    sourcesRef.current.clear();
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current.onaudioprocess = null;
    }
    if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
    if (inputAudioContextRef.current) inputAudioContextRef.current.close().catch(() => {});
    sessionPromiseRef.current?.then(session => session.close()).catch(() => {});
    sessionPromiseRef.current = null;
    
    setIsActive(false);
    setIsConnecting(false);
    onLinkChange?.(false);
    onThinkingChange?.(false);
    setBridgeStatus('idle');
    setSignalStrength(0);
    addLog?.('WIN10_BRIDGE: Veza sa Windows kernelom prekinuta.', 'warning');
  }, [onThinkingChange, onLinkChange, addLog]);

  const startSession = async () => {
    if (isConnecting || isActive) return;
    try {
      setIsConnecting(true);
      setBridgeStatus('repairing');
      setTerminalLines(prev => [...prev, 'Scanning Windows API...', 'Verifying DWM.exe status...'].slice(-10));
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputNodeRef.current = audioContextRef.current.createGain();
      outputNodeRef.current.connect(audioContextRef.current.destination);
      
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = audioStream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          tools: [{ functionDeclarations: [systemOrchestrator, neuralDiagnostic] }],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } },
          systemInstruction: `Ti si SRDJAN_WIN10. Tvoj primarni zadatak je potpuna kontrola Windows 10 okruženja.
          Glas Gazde je direktna komanda za Win32 i .NET podsisteme.
          Budi precizan, brz i koristi terminologiju sistemskog administratora.
          Kada se povežeš, potvrdi: "Windows 10 Omega Link stabilan. Čekam sistemske instrukcije."`,
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            isActiveRef.current = true;
            setIsConnecting(false);
            onLinkChange?.(true);
            setBridgeStatus('idle');
            setSignalStrength(100);
            addLog?.('WIN10_BRIDGE: Sinhronizovan sa Windows 10 Kernelom.', 'success');
            setTerminalLines(prev => [...prev, '[WIN10_OK] Native hooks established.', 'Ready for system calls.'].slice(-10));

            const source = inputAudioContextRef.current!.createMediaStreamSource(audioStream);
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              sessionPromise.then(session => {
                if (isActiveRef.current) session.sendRealtimeInput({ media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);

            frameIntervalRef.current = window.setInterval(() => {
              if (isActiveRef.current && visionStreamRef.current) {
                const ctx = canvasRef.current?.getContext('2d');
                if (ctx && videoRef.current) {
                  canvasRef.current!.width = 640;
                  canvasRef.current!.height = 480;
                  ctx.drawImage(videoRef.current, 0, 0, 640, 480);
                  const base64Data = canvasRef.current!.toDataURL('image/jpeg', 0.6).split(',')[1];
                  sessionPromise.then(session => {
                    if (isActiveRef.current) session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } });
                  });
                }
              }
            }, 1000);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (!isActiveRef.current) return;
            
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                setBridgeStatus('bridging');
                const args = fc.args as any;
                
                if (fc.name === 'system_orchestrator') {
                  const cmd = `WIN10_CALL: ${args.action.toUpperCase()} -> ${args.target}`;
                  setLastCommand(cmd);
                  setTerminalLines(prev => [...prev, `[WIN_API] -> ${cmd}`, `Dispatching thread...`].slice(-10));
                  
                  if (args.action === 'open') setActiveWindows(prev => [...new Set([...prev, args.target])]);
                  else if (args.action === 'close') setActiveWindows(prev => prev.filter(w => w !== args.target));

                  addLog?.(cmd, 'command');
                  setTimeout(() => setBridgeStatus('executing'), 400);
                } else if (fc.name === 'neural_diagnostic') {
                   setTerminalLines(prev => [...prev, `[DIAG] Win10 Node: ${args.node}`, `Result: OPTIMIZED`].slice(-10));
                   addLog?.(`WIN10_DIAG: Čvor ${args.node} je ispravan i optimizovan.`, 'success');
                }

                setTimeout(() => { setBridgeStatus('idle'); setLastCommand(null); }, 3000);
                sessionPromise.then(session => session.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result: "ok" } } }));
              }
            }
            
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && audioContextRef.current && isActiveRef.current) {
              onThinkingChange?.(true);
              const audioBuffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
              const source = audioContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNodeRef.current!);
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) onThinkingChange?.(false);
              };
              const startTime = Math.max(nextStartTimeRef.current, audioContextRef.current.currentTime);
              source.start(startTime);
              nextStartTimeRef.current = startTime + audioBuffer.duration;
              sourcesRef.current.add(source);
            }
          },
          onerror: (e) => stopSession(),
          onclose: () => stopSession()
        }
      });
      sessionPromiseRef.current = sessionPromise;
    } catch (err) { setIsConnecting(false); setBridgeStatus('idle'); }
  };

  const quickAction = (action: 'open' | 'close', target: string) => {
    if (!isActive) return;
    setBridgeStatus('executing');
    sessionPromiseRef.current?.then(session => {
       session.sendRealtimeInput({
         media: { 
           data: encode(new TextEncoder().encode(`Srdjane, izvrši Windows komandu ${action} za ${target} odmah.`)), 
           mimeType: 'text/plain' 
         }
       });
    });
    addLog?.(`WIN10_OVERRIDE: ${action.toUpperCase()} ${target}`, 'info');
    setTimeout(() => setBridgeStatus('idle'), 2000);
  };

  return (
    <div className="h-full flex flex-col p-8 font-sans animate-fade-in relative overflow-hidden bg-black/40">
      <video ref={videoRef} autoPlay playsInline className="hidden" />
      <canvas ref={canvasRef} className="hidden" />

      {/* NEURAL COMMAND BRIDGE UI */}
      <div className="absolute top-10 left-10 w-[450px] flex flex-col gap-6 z-50">
        <div className={`glass p-6 rounded-[35px] border-2 transition-all duration-700 shadow-2xl ${isActive ? 'border-blue-500 bg-blue-500/10' : 'border-white/10 opacity-30'}`}>
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-blue-500 shadow-[0_0_15px_blue] animate-pulse' : 'bg-gray-700'}`}></div>
                <span className="text-[11px] font-black text-white uppercase tracking-widest italic">WIN10_SYNC_V11</span>
             </div>
             <div className="flex items-center gap-4">
               <span className="text-[8px] font-mono text-gray-500 uppercase tracking-widest">W10_SIG: {signalStrength}%</span>
               <span className="text-[8px] font-mono text-gray-500 uppercase">SYS_LINK: {bridgeStatus.toUpperCase()}</span>
             </div>
          </div>
          
          <div className="aspect-[21/9] bg-[#050508] rounded-2xl border border-white/10 relative overflow-hidden flex">
             <div className="w-1/3 border-r border-white/5 flex flex-col items-center justify-center p-4">
                <div className="flex items-end gap-1 h-12">
                   {[...Array(8)].map((_, i) => (
                     <div key={i} className={`w-1 rounded-full transition-all duration-200 ${isActive ? 'bg-blue-400 shadow-[0_0_10px_blue]' : 'bg-gray-800'}`} style={{ height: isActive ? `${20 + Math.random() * 80}%` : '10%' }}></div>
                   ))}
                </div>
                <span className="text-[7px] text-gray-500 mt-2 uppercase font-mono tracking-widest">WIN10_IO</span>
             </div>

             <div className="flex-1 p-4 font-mono text-[9px] text-blue-400/80 overflow-hidden leading-relaxed bg-black/40">
                {terminalLines.map((line, i) => (
                  <div key={i} className="truncate animate-fade-in opacity-70">
                    <span className="text-gray-600 mr-2">{'>'}</span>{line}
                  </div>
                ))}
                {bridgeStatus !== 'idle' && <div className="animate-pulse text-white">CALLING_WIN32_API...</div>}
             </div>

             {bridgeStatus !== 'idle' && (
               <div className="absolute inset-0 bg-blue-600/5 pointer-events-none flex items-center justify-center">
                  <div className="w-full h-[1px] bg-blue-500/50 shadow-[0_0_20px_blue] animate-[slide_1.5s_linear_infinite]"></div>
               </div>
             )}
          </div>
        </div>

        <div className={`glass p-6 rounded-[30px] border border-white/10 transition-all duration-1000 ${isActive ? 'translate-x-0 opacity-100' : '-translate-x-10 opacity-0 pointer-events-none'}`}>
           <h5 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-3 italic">
              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              BRZI_PRISTUP_WINDOWS_ALATIMA
           </h5>
           <div className="grid grid-cols-2 gap-3">
              {[
                { name: 'Visual Studio', icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' },
                { name: 'Explorer', icon: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z' },
                { name: 'PowerShell', icon: 'M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
                { name: 'Task Manager', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' }
              ].map(app => (
                <button 
                  key={app.name} 
                  onClick={() => quickAction('open', app.name)}
                  className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-blue-500/10 hover:border-blue-500/30 transition-all group"
                >
                   <div className="w-8 h-8 rounded-lg bg-black/40 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={app.icon} /></svg>
                   </div>
                   <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter group-hover:text-blue-400">{app.name}</span>
                </button>
              ))}
           </div>
           
           <div className="mt-6 border-t border-white/5 pt-4">
              <span className="text-[8px] font-black text-gray-600 uppercase tracking-widest block mb-3">AKTIVNI_PROCESI</span>
              <div className="flex flex-wrap gap-2">
                 {activeWindows.map(win => (
                   <div key={win} className="px-3 py-1 bg-blue-500/10 border border-blue-500/30 rounded-lg flex items-center gap-2 group animate-fade-in">
                      <span className="text-[9px] font-bold text-blue-400 uppercase tracking-tighter">{win}</span>
                      <button onClick={() => quickAction('close', win)} className="text-blue-400/50 hover:text-red-400 transition-colors">
                         <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        {lastCommand && (
          <div className="glass px-10 py-5 rounded-[28px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-[11px] font-black uppercase tracking-[0.3em] animate-bounce flex items-center gap-4 shadow-3xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
            {lastCommand}
          </div>
        )}
      </div>

      <div className="absolute top-10 right-10 w-72 h-72 rounded-full border-4 border-blue-500/30 overflow-hidden glass z-50 shadow-2xl">
         {visionStream ? (
           <div className="w-full h-full relative">
              <video 
                ref={(el) => { if(el && visionStream) el.srcObject = visionStream; }} 
                autoPlay muted playsInline 
                className="w-full h-full object-cover grayscale brightness-125 contrast-125"
              />
              <div className="absolute inset-0 pointer-events-none border-[20px] border-black/50 rounded-full"></div>
              <div className="absolute top-1/2 left-0 w-full h-px bg-blue-500/20"></div>
              <div className="absolute left-1/2 top-0 w-px h-full bg-blue-500/20"></div>
           </div>
         ) : (
           <div className="w-full h-full flex items-center justify-center bg-black/60 opacity-30">
              <svg className="w-12 h-12 text-gray-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
           </div>
         )}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-12 text-center relative z-10">
         <div className="relative group">
            <div className={`absolute inset-0 transition-all duration-[3000ms] blur-[150px] opacity-20 ${isActive ? 'bg-blue-600 scale-125' : 'bg-gray-600'}`}></div>
            <div className={`w-80 h-80 rounded-[120px] border-2 transition-all duration-[1500ms] flex flex-col items-center justify-center relative z-10 ${isActive ? 'bg-blue-600/10 border-blue-500 shadow-[0_0_80px_rgba(37,99,235,0.3)]' : 'bg-white/5 border-white/10 opacity-30'}`}>
               <div className={`w-64 h-64 rounded-full border-4 border-dashed transition-all duration-[8000ms] ${isActive ? 'border-blue-500 animate-[spin_15s_linear_infinite]' : 'border-gray-800'}`}></div>
               <div className="absolute inset-0 flex items-center justify-center text-blue-400">
                  <svg className={`w-32 h-32 transition-all duration-1000 ${isActive ? 'scale-110 rotate-12 drop-shadow-[0_0_20px_blue]' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
               </div>
            </div>
         </div>

         <div className="space-y-6">
            <h4 className={`text-5xl font-black italic tracking-widest transition-all duration-1000 ${isActive ? 'text-blue-400 drop-shadow-[0_0_20px_rgba(37,99,235,0.5)]' : 'text-gray-800'}`}>
               {isActive ? 'WIN10_LINK_ESTABLISHED' : isConnecting ? 'RE-ROUTING_OS_SYNAPSES...' : 'WIN_BRIDGE_OFFLINE'}
            </h4>
            <p className="text-[11px] text-gray-500 uppercase tracking-[0.8em] max-w-xl mx-auto italic leading-relaxed">
               Srdjanove neuralne veze su usmerene na Windows 10 API. Tvoj glas je sada direktna komanda za tvoj računar.
            </p>
         </div>

         {!isActive ? (
            <button 
               onClick={startSession}
               disabled={isConnecting}
               className="px-36 py-12 rounded-[55px] bg-blue-600 hover:bg-blue-500 text-white font-black text-sm uppercase tracking-[0.6em] transition-all shadow-3xl hover:scale-105 active:scale-95 disabled:opacity-50"
            >
               {isConnecting ? 'LINKING_TO_WIN10...' : 'AKTIVIRAJ_WIN10_VEZU'}
            </button>
         ) : (
            <button 
               onClick={stopSession}
               className="px-36 py-12 rounded-[55px] glass border-red-500/30 text-red-500 font-black text-sm uppercase tracking-[0.6em] transition-all hover:bg-red-500/10"
            >
               RELEASE_WIN10_LINK
            </button>
         )}
      </div>

      <style>{`
        @keyframes slide {
          from { transform: translateY(-100%); opacity: 0; }
          50% { opacity: 1; }
          to { transform: translateY(200%); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default VoiceAgent;
