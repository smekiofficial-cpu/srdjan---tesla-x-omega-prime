
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, Type, FunctionDeclaration, LiveServerMessage } from '@google/genai';
import { TerminalLog } from '../types';

interface MeetingAgentProps {
  onVolumeChange?: (v: number) => void;
  onThinkingChange?: (t: boolean) => void;
  onLinkChange?: (l: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
  updateSharedCode?: (code: string) => void;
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

const MeetingAgent: React.FC<MeetingAgentProps> = ({ 
  onVolumeChange, onThinkingChange, onLinkChange, addLog, updateSharedCode, cameraConfig, setCameraConfig, cameraPresets, setCameraPresets 
}) => {
  const [isActive, setIsActive] = useState(false);
  const isActiveRef = useRef(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isHIDActive, setIsHIDActive] = useState(false);
  const [transcription, setTranscription] = useState('');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const frameIntervalRef = useRef<number | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  const controlCamera: FunctionDeclaration = {
    name: 'control_camera',
    parameters: {
      type: Type.OBJECT,
      description: 'Adjusts camera view parameters.',
      properties: {
        zoom: { type: Type.NUMBER },
        panX: { type: Type.NUMBER },
        panY: { type: Type.NUMBER },
        focus: { type: Type.NUMBER }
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
    sessionPromiseRef.current?.then(s => s.close()).catch(() => {});
    sessionPromiseRef.current = null;

    setIsActive(false);
    setIsConnecting(false);
    onLinkChange?.(false);
    onThinkingChange?.(false);
    onVolumeChange?.(0);
    setTranscription('');
    addLog?.('MEETING_LINK: Sesija prekinuta.', 'warning');
  }, [onThinkingChange, onVolumeChange, onLinkChange, addLog]);

  const startSession = async () => {
    try {
      setIsConnecting(true);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputNodeRef.current = audioContextRef.current.createGain();
      outputNodeRef.current.connect(audioContextRef.current.destination);

      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          tools: [{ functionDeclarations: [controlCamera] }],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          systemInstruction: 'Ti si SRDJAN na sastanku. Pomozi korisniku, prati razgovor i odgovaraj na pitanja o kôdu ili zadacima.',
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            isActiveRef.current = true;
            setIsConnecting(false);
            onLinkChange?.(true);
            addLog?.('MEETING_LINK: Povezan na audio-vizuelni kanal.', 'success');

            const source = inputAudioContext.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i]*inputData[i];
              onVolumeChange?.(Math.min(1, Math.sqrt(sum / inputData.length) * 15));
              
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              
              sessionPromise.then(session => {
                if (isActiveRef.current) {
                  session.sendRealtimeInput({ media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } });
                }
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);

            frameIntervalRef.current = window.setInterval(() => {
              if (isActiveRef.current && videoRef.current && canvasRef.current) {
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                  ctx.drawImage(videoRef.current, 0, 0, 320, 240);
                  const base64Data = canvasRef.current.toDataURL('image/jpeg', 0.5).split(',')[1];
                  sessionPromise.then(session => {
                    if (isActiveRef.current) {
                      session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } });
                    }
                  });
                }
              }
            }, 1000);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (!isActiveRef.current) return;
            
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'control_camera') {
                  const args = fc.args as any;
                  setCameraConfig?.((prev: any) => ({ ...prev, ...args }));
                }
                sessionPromise.then(s => s.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result: "ok" } } }));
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
              source.start(Math.max(nextStartTimeRef.current, audioContextRef.current.currentTime));
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, audioContextRef.current.currentTime) + audioBuffer.duration;
              sourcesRef.current.add(source);
            }
          },
          onerror: (e) => stopSession(),
          onclose: () => stopSession()
        }
      });
      sessionPromiseRef.current = sessionPromise;
    } catch (err) { setIsConnecting(false); }
  };

  return (
    <div className="h-full flex flex-col p-6 animate-fade-in font-sans relative overflow-hidden">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-black text-blue-500 italic flex items-center gap-3">
           <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
           MEETING_MODE_V11
        </h3>
      </div>
      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        <div className="flex-1 relative glass rounded-[40px] overflow-hidden border-white/5 bg-black/40 group">
          <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover transition-all duration-700 ${isActive ? 'opacity-100' : 'opacity-20 grayscale'}`} />
          <canvas ref={canvasRef} className="hidden" />
          {!isActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
               <button onClick={startSession} disabled={isConnecting} className="px-12 py-6 bg-blue-600 rounded-3xl text-white font-black uppercase tracking-widest shadow-2xl hover:bg-blue-500 transition-all">
                  {isConnecting ? 'POVEZIVANJE...' : 'POKRENI_AUDIO_VIDEO'}
               </button>
            </div>
          )}
          {isActive && (
             <div className="absolute bottom-6 left-6 flex gap-4">
                <button onClick={stopSession} className="px-8 py-3 bg-red-600 rounded-2xl text-white font-black text-[10px] uppercase tracking-widest hover:bg-red-500 transition-all">DISKONEKTUJ_SE</button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeetingAgent;
