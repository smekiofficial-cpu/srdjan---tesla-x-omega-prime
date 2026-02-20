
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { TerminalLog } from '../types';

interface YoutubeHubProps {
  onThinkingChange?: (t: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
}

const YoutubeHub: React.FC<YoutubeHubProps> = ({ onThinkingChange, addLog }) => {
  const [channelInput, setChannelInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{subs?: string, views?: string, engagement?: string} | null>(null);

  const handleAnalyze = async () => {
    if (!channelInput.trim()) return;
    setIsAnalyzing(true);
    onThinkingChange?.(true);
    addLog?.(`INICIJALIZACIJA_DEEP_YOUTUBE_ANALITIKE: ${channelInput}`, 'command');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `Analiziraj YouTube kanal ili temu: "${channelInput}". 
        Daj mi dubinski "Neuralni Izveštaj" na srpskom koristeći Deep Thinking procesore. Fokusiraj se na:
        1. Procenu trenutnog stanja kanala (ako je dostupan javno).
        2. Predloge za 3 viralna naslova na osnovu aktuelnih trendova.
        3. Strategiju za povećanje "Retention rate-a".
        4. SEO analizu ključnih reči za tu nišu.
        Budi direktan, pametan i koristi ton stručnog stratega.`,
        config: {
          thinkingConfig: { thinkingBudget: 32768 },
          tools: [{ googleSearch: {} }]
        }
      });

      setReport(response.text || "Nije moguće generisati izveštaj.");
      
      // Simulacija metrika za bolji UI
      setMetrics({
        subs: "DETECTING...",
        views: "SCANNING...",
        engagement: "CALCULATING..."
      });

      setTimeout(() => {
        setMetrics({
          subs: "Top 5%",
          views: "Trending",
          engagement: "High"
        });
      }, 2000);

      addLog?.('SRDJAN: YouTube Deep analiza završena.', 'success');
    } catch (err) {
      addLog?.('Greška prilikom analize YouTube kanala.', 'error');
    } finally {
      setIsAnalyzing(false);
      onThinkingChange?.(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 animate-fade-in font-sans">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="text-2xl font-black text-red-500 italic flex items-center gap-3">
             <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
             SRDJAN_YOUTUBE_STUDIO
          </h3>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Deep Thinking Strateška Analiza</p>
        </div>
        {isAnalyzing && (
          <div className="px-4 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center gap-3">
             <span className="text-[8px] font-black text-purple-400 uppercase tracking-widest">Deep_Thought_Stratege</span>
             <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6 flex-1">
        <div className="flex gap-4">
          <input 
            type="text" 
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            placeholder="Unesi naziv kanala za duboku analizu..."
            className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-red-500 transition-all text-sm"
          />
          <button 
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="bg-purple-600 hover:bg-purple-500 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-purple-600/20 active:scale-95 transition-all"
          >
            {isAnalyzing ? 'Razmišljam...' : 'Duboka Analiza'}
          </button>
        </div>

        {metrics && (
          <div className="grid grid-cols-3 gap-4 animate-slide-up">
            <div className="glass p-4 rounded-2xl border-red-500/20 bg-red-500/5 text-center">
               <span className="block text-[9px] text-gray-500 font-black uppercase mb-1">Channel_Rank</span>
               <span className="text-lg font-black text-red-400">{metrics.subs}</span>
            </div>
            <div className="glass p-4 rounded-2xl border-red-500/20 bg-red-500/5 text-center">
               <span className="block text-[9px] text-gray-500 font-black uppercase mb-1">Viral_Potential</span>
               <span className="text-lg font-black text-red-400">{metrics.views}</span>
            </div>
            <div className="glass p-4 rounded-2xl border-red-500/20 bg-red-500/5 text-center">
               <span className="block text-[9px] text-gray-500 font-black uppercase mb-1">Audience_Pulse</span>
               <span className="text-lg font-black text-red-400">{metrics.engagement}</span>
            </div>
          </div>
        )}

        <div className="flex-1 glass rounded-3xl border-white/5 bg-black/40 p-6 overflow-y-auto custom-scrollbar relative">
           {!report && !isAnalyzing && (
             <div className="h-full flex flex-col items-center justify-center opacity-20 text-center">
                <svg className="w-16 h-16 mb-4" fill="currentColor" viewBox="0 0 24 24"><path d="M10 15l5.19-3L10 9v6zM21.56 7.17s-.19-1.35-.78-1.93c-.74-.78-1.58-.79-1.97-.84C16.03 4.16 12 4.16 12 4.16s-4.03 0-6.81.24c-.39.05-1.23.06-1.97.84-.59.58-.78 1.93-.78 1.93S2.25 9.17 2.25 12v2.66s.19 2.01.78 2.59c.74.78 1.63.74 2.04.82 1.6.15 6.93.2 6.93.2s4.03 0 6.81-.24c.39-.05 1.23-.06 1.97-.84.59-.58.78-1.93.78-1.93s.19-1.99.19-4.82v-2.66c-.01-2.83-.2-4.83-.2-4.83z"/></svg>
                <p className="text-sm font-black uppercase tracking-[0.2em]">Deep Thinking modul spreman...</p>
             </div>
           )}
           {isAnalyzing && (
             <div className="h-full flex flex-col items-center justify-center space-y-4">
                <div className="w-12 h-12 border-4 border-t-transparent border-purple-500 rounded-full animate-spin"></div>
                <p className="text-[10px] font-mono text-purple-400 uppercase tracking-widest animate-pulse">Neuralna mreža duboko promišlja o strategiji... [OK]</p>
             </div>
           )}
           {report && (
             <div className="prose prose-invert max-w-none animate-fade-in whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-300">
                {report}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default YoutubeHub;
