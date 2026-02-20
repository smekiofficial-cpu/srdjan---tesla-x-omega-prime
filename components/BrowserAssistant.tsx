
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { ChatMessage, TerminalLog } from '../types';

interface BrowserAssistantProps {
  onThinkingChange?: (t: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
}

const BrowserAssistant: React.FC<BrowserAssistantProps> = ({ onThinkingChange, addLog }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [viewportStatus, setViewportStatus] = useState<'idle' | 'loading' | 'streaming'>('idle');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const getUserLocation = (): Promise<{ latitude: number; longitude: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 5000 }
      );
    });
  };

  const handleSearch = async () => {
    if (!query.trim() || isSearching) return;
    
    const userMsg: ChatMessage = { role: 'user', text: query, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setQuery('');
    setIsSearching(true);
    setViewportStatus('loading');
    onThinkingChange?.(true);
    addLog?.(`WEB_ANALIZA_POKRENUTA: ${query}`, 'command');

    try {
      const location = await getUserLocation();
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const config: any = {
        tools: [{ googleSearch: {} }, { googleMaps: {} }],
        systemInstruction: "Ti si SRDJAN_ISTRUŽIVAČ v4.0. Tvoja misija je dubinska analiza globalne mreže i lokalnih informacija. Koristi Google Search i Google Maps za prikupljanje najrelevantnijih podataka. Odgovaraj na srpskom jeziku stručnim tonom. Uvek navedi kredibilne izvore informacija i lokacijske linkove ako su dostupni."
      };

      if (location) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
                latitude: location.latitude,
                longitude: location.longitude
            }
          }
        };
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: query,
        config
      });

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources: { uri: string; title: string }[] = [];

      groundingChunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({ uri: chunk.web.uri, title: chunk.web.title || 'Veb Resurs' });
        }
        if (chunk.maps) {
          sources.push({ uri: chunk.maps.uri, title: chunk.maps.title || 'Lokacija na mapi' });
        }
      });

      if (sources.length > 0) {
        const firstUrl = sources.find(s => s.uri.startsWith('http'))?.uri;
        if (firstUrl) {
          setCurrentUrl(firstUrl);
          setViewportStatus('streaming');
        }
      }

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: response.text || "Pretraga nije pronašla podatke koji zadovoljavaju Omega standard.",
        timestamp: Date.now(),
        sources
      };

      setMessages(prev => [...prev, assistantMsg]);
      addLog?.('SRDJAN: Istraživanje veba i mapa uspešno završeno.', 'success');
    } catch (err) {
      console.error(err);
      addLog?.('MREZA_ERR: Neuspešna sinhronizacija sa globalnim čvorovima.', 'error');
      setViewportStatus('idle');
    } finally {
      setIsSearching(false);
      onThinkingChange?.(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 animate-fade-in font-sans overflow-hidden">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <div>
          <h3 className="text-2xl font-black text-sky-400 italic flex items-center gap-4">
             <div className="w-10 h-10 bg-sky-500/10 rounded-xl flex items-center justify-center border border-sky-500/20 shadow-[0_0_15px_rgba(56,189,248,0.2)]">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9" /></svg>
             </div>
             ISTRAŽIVAČKI_MODUL_OMEGA_GROUNDED
          </h3>
        </div>
        <div className="flex gap-4">
           {isSearching && (
              <div className="px-4 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center gap-3">
                 <span className="text-[8px] font-black text-purple-400 uppercase tracking-widest">Grounding_Search</span>
                 <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping"></div>
              </div>
           )}
           <div className="px-4 py-1.5 glass rounded-xl border-sky-500/20 flex items-center gap-3">
              <span className="text-[8px] font-black text-gray-500 uppercase tracking-widest">MAPS_V2_ACTIVE</span>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
           </div>
        </div>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden">
        <div className="flex-[1.5] flex flex-col glass bg-black/80 rounded-[40px] border-white/5 overflow-hidden relative shadow-2xl">
           <div className="h-12 bg-white/[0.03] border-b border-white/5 flex items-center px-6 gap-4 shrink-0">
              <div className="flex-1 glass bg-black/40 rounded-lg px-4 py-1 flex items-center gap-3 border border-white/5">
                 <svg className="w-3 h-3 text-sky-500/50" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /></svg>
                 <span className="text-[10px] font-mono text-gray-500 truncate select-all">{currentUrl || 'srdjan://grounding-core'}</span>
              </div>
           </div>

           <div className="flex-1 relative bg-[#050508] overflow-hidden group/viewport">
              {currentUrl ? (
                <div className="w-full h-full relative">
                   <iframe 
                     src={currentUrl} 
                     className="w-full h-full border-none opacity-80 group-hover/viewport:opacity-100 transition-opacity duration-1000"
                     title="Srdjan Grounding Preview"
                   />
                   <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-sky-500/[0.03] to-transparent h-20 animate-[scan_6s_linear_infinite]"></div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center space-y-8 p-20 text-center">
                   <div className="w-32 h-32 rounded-full border border-dashed border-sky-500/20 flex items-center justify-center">
                      <svg className="w-12 h-12 text-sky-500/20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                   </div>
                   <div className="space-y-2">
                      <h4 className="text-sm font-black text-gray-600 uppercase tracking-[0.4em]">Maps_&_Search_Standby</h4>
                      <p className="text-[10px] text-gray-700 uppercase leading-relaxed max-w-xs">Srdjan je spreman da locira i istraži bilo koji entitet na svetu.</p>
                   </div>
                </div>
              )}

              {viewportStatus === 'loading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md z-50">
                   <div className="w-16 h-16 border-4 border-t-transparent border-purple-500 rounded-full animate-spin mb-6"></div>
                   <p className="text-[10px] font-mono text-purple-400 uppercase tracking-[0.5em] animate-pulse">Sakupljanje_Lokalnih_Podataka...</p>
                </div>
              )}
           </div>
        </div>

        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
           <div ref={scrollRef} className="flex-1 glass bg-black/40 rounded-[32px] p-6 overflow-y-auto custom-scrollbar border-white/5 space-y-6 shadow-inner">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                  <div className={`max-w-[95%] p-6 rounded-[24px] ${msg.role === 'user' ? 'bg-sky-500/5 border border-sky-500/20' : 'glass border-white/5 bg-black/20'}`}>
                    <p className="text-[13px] leading-relaxed text-gray-300 font-medium whitespace-pre-wrap">{msg.text}</p>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-white/5">
                        <div className="grid grid-cols-1 gap-2">
                          {msg.sources.map((source, si) => (
                            <button 
                              key={si} 
                              onClick={() => { if(source.uri.startsWith('http')) { setCurrentUrl(source.uri); setViewportStatus('streaming'); } }}
                              className="flex items-center gap-3 bg-white/[0.02] hover:bg-sky-500/10 border border-white/5 p-2 rounded-xl text-sky-400/70 hover:text-sky-300 transition-all text-left"
                            >
                              <div className="shrink-0">
                                {source.uri.includes('maps.google.com') ? (
                                  <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"/></svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.92 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.987 7.987 0 0 1 5.08 16zm2.95-8H5.08a7.987 7.987 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.34.16-2h4.68c.09.66.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"/></svg>
                                )}
                              </div>
                              <span className="text-[9px] font-bold truncate uppercase tracking-tighter">{source.title}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
           </div>

           <div className="glass bg-black/80 rounded-[24px] p-4 border border-white/10 flex items-center gap-4 group focus-within:border-sky-500/40 transition-all shadow-2xl shrink-0">
              <input 
                type="text" 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Lociraj, istraži ili pitaj Srdjana..."
                className="flex-1 bg-transparent border-none focus:outline-none text-[13px] text-gray-200 placeholder:text-gray-700 ml-2"
              />
              <button 
                onClick={handleSearch}
                disabled={isSearching || !query.trim()}
                className="w-10 h-10 bg-purple-600 hover:bg-purple-500 rounded-xl flex items-center justify-center text-white transition-all shadow-lg shadow-purple-600/20"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default BrowserAssistant;
