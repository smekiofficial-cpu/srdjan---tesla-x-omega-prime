
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { VideoGenerationState } from '../types';

interface VideoCreatorProps {
  apiKeySelected: boolean;
  onOpenKey: () => void;
  onThinkingChange?: (t: boolean) => void;
}

interface ImagePreset {
  id: string;
  base64: string;
  preview: string;
  mimeType: string;
  timestamp: number;
}

const VideoCreator: React.FC<VideoCreatorProps> = ({ apiKeySelected, onOpenKey, onThinkingChange }) => {
  const [prompt, setPrompt] = useState('');
  const [videoState, setVideoState] = useState<VideoGenerationState & { phase: 'idle' | 'planning' | 'generating' | 'completed' | 'error' }>({ 
    status: 'idle', 
    phase: 'idle' 
  });
  const [selectedImage, setSelectedImage] = useState<{ base64: string; preview: string; mimeType: string } | null>(null);
  const [imagePresets, setImagePresets] = useState<ImagePreset[]>([]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [conceptSketch, setConceptSketch] = useState<string | null>(null);
  const [isGeneratingConcept, setIsGeneratingConcept] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load presets from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('srdjan_image_presets');
    if (saved) {
      try {
        setImagePresets(JSON.parse(saved));
      } catch (e) {
        console.error("Greška pri učitavanju biblioteke slika.");
      }
    }
  }, []);

  // Save presets to localStorage when changed
  useEffect(() => {
    localStorage.setItem('srdjan_image_presets', JSON.stringify(imagePresets));
  }, [imagePresets]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setSelectedImage({
        base64: result.split(',')[1],
        preview: result,
        mimeType: file.type
      });
    };
    reader.readAsDataURL(file);
  };

  const saveAsPreset = () => {
    if (!selectedImage) return;
    const newPreset: ImagePreset = {
      id: Math.random().toString(36).substring(2, 9),
      ...selectedImage,
      timestamp: Date.now()
    };
    setImagePresets(prev => [newPreset, ...prev].slice(0, 10)); // Limit to 10 presets
  };

  const loadPreset = (preset: ImagePreset) => {
    setSelectedImage({
      base64: preset.base64,
      preview: preset.preview,
      mimeType: preset.mimeType
    });
  };

  const deletePreset = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setImagePresets(prev => prev.filter(p => p.id !== id));
  };

  const generateStoryboard = async () => {
    setIsGeneratingConcept(true);
    onThinkingChange?.(true);
    setVideoState(prev => ({ ...prev, phase: 'planning', progressMessage: 'Generišem Neuralni Storyboard...' }));

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const contents: any[] = [];
      if (selectedImage) {
        contents.push({
          inlineData: {
            data: selectedImage.base64,
            mimeType: selectedImage.mimeType
          }
        });
      }
      
      contents.push({
        text: `Kao SRDJAN_VEO_EXPERT, kreiraj preciznu filmsku skicu (storyboard) za video. 
        Opis: ${prompt || 'Animiraj ovu sliku'}. 
        Stil: Cinematic blueprint, technical storyboard, high contrast. 
        Prikaži ključne tačke fokusa i planirane vektore pokreta.`
      });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: contents },
        config: {
            imageConfig: { aspectRatio: aspectRatio }
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const sketch = `data:image/png;base64,${part.inlineData.data}`;
          setConceptSketch(sketch);
          setIsGeneratingConcept(false);
          onThinkingChange?.(false);
          return sketch;
        }
      }
    } catch (err) {
      console.error("Storyboard generation failed", err);
    } finally {
      setIsGeneratingConcept(false);
      onThinkingChange?.(false);
    }
    return null;
  };

  const handleGenerate = async (customPrompt?: string) => {
    const activePrompt = customPrompt || prompt;
    if ((!activePrompt.trim() && !selectedImage) || videoState.status === 'generating') return;
    
    if (!apiKeySelected) {
      onOpenKey();
      return;
    }

    setVideoState({ status: 'generating', phase: 'generating', progressMessage: 'Inicijalizujem VEO Hyper-Core...' });
    onThinkingChange?.(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const config: any = {
        model: 'veo-3.1-fast-generate-preview',
        prompt: activePrompt,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: aspectRatio
        }
      };

      if (selectedImage) {
        config.image = {
          imageBytes: selectedImage.base64,
          mimeType: selectedImage.mimeType
        };
      }

      let operation = await ai.models.generateVideos(config);

      setVideoState({ status: 'generating', phase: 'generating', progressMessage: 'Neuralno renderovanje pokreta (2-4 min)...' });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        setVideoState({ status: 'generating', phase: 'generating', progressMessage: 'Finalizacija MP4 kontejnera...' });
        const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const videoBlob = await videoResponse.blob();
        const videoUrl = URL.createObjectURL(videoBlob);
        setVideoState({ status: 'completed', phase: 'completed', url: videoUrl });
      } else {
        throw new Error("Link za video nije generisan.");
      }
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
          onOpenKey();
      }
      setVideoState({ status: 'error', phase: 'error', error: "Srdjan nije uspeo da generiše video." });
    } finally {
      onThinkingChange?.(false);
    }
  };

  const generateSrdjanPreview = () => {
    const srdjanPrompt = "Cinematic 8k trailer of a futuristic AI robot named SRDJAN. The robot is a Tesla-X Omega Prime model with glowing purple neural circuits, standing in a high-tech laboratory with neon lights and holograms. Dramatic camera pan around the robot, shallow depth of field, photorealistic, epic sci-fi lighting.";
    setPrompt(srdjanPrompt);
    handleGenerate(srdjanPrompt);
  };

  const resetSelection = () => {
    setSelectedImage(null);
    setConceptSketch(null);
    setVideoState({ status: 'idle', phase: 'idle' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex-1 flex flex-col p-8 font-sans h-full overflow-hidden animate-fade-in relative">
      <div className="flex items-center justify-between mb-8 shrink-0">
        <div>
          <h3 className="text-3xl font-black text-purple-400 italic flex items-center gap-4">
             <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center border border-purple-500/20 shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
             </div>
             NEURAL_MOTION_LAB_V11
          </h3>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-[0.4em] mt-2">VEO ENGINE v3.1 // Neural Storyboard Active</p>
        </div>
        
        <div className="flex gap-4 items-center">
          <button 
            onClick={generateSrdjanPreview}
            disabled={videoState.status === 'generating'}
            className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-purple-600/20 transition-all flex items-center gap-3 group/preview"
          >
            <svg className="w-4 h-4 group-hover/preview:animate-pulse" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71L12 2z"/></svg>
            Srdjan_Preview_Video
          </button>
          <div className="flex gap-2">
            <button 
              onClick={() => setAspectRatio('16:9')}
              className={`px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all ${aspectRatio === '16:9' ? 'bg-purple-600 text-white shadow-[0_0_15px_purple]' : 'bg-white/5 text-gray-500'}`}
            >
              16:9
            </button>
            <button 
              onClick={() => setAspectRatio('9:16')}
              className={`px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all ${aspectRatio === '9:16' ? 'bg-purple-600 text-white shadow-[0_0_15px_purple]' : 'bg-white/5 text-gray-500'}`}
            >
              9:16
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex gap-8 overflow-hidden">
        <div className="flex-1 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-2">
          <div 
            onClick={() => !selectedImage && fileInputRef.current?.click()}
            className={`relative h-60 rounded-[40px] border-2 border-dashed transition-all flex flex-col items-center justify-center group overflow-hidden ${selectedImage ? 'border-purple-500/40 bg-black/40' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05] cursor-pointer'}`}
          >
            {selectedImage ? (
              <>
                <img src={selectedImage.preview} alt="Selected" className="w-full h-full object-cover opacity-60" />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                   <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-4">Referentna_Slika_Učitana</p>
                   <div className="flex gap-3">
                     <button 
                      onClick={(e) => { e.stopPropagation(); saveAsPreset(); }}
                      className="px-6 py-2 bg-emerald-500/20 border border-emerald-500/40 text-emerald-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/30 flex items-center gap-2"
                     >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 5h14M12 5v14m-7-7h14" /></svg>
                        Sačuvaj_Preset
                     </button>
                     <button 
                      onClick={(e) => { e.stopPropagation(); resetSelection(); }}
                      className="px-6 py-2 bg-red-500/20 border border-red-500/40 text-red-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-500/30"
                     >
                       Ukloni_Sliku
                     </button>
                   </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-gray-600 mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002-2z" /></svg>
                </div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-widest text-center px-8">Prevucite sliku ili kliknite za upload osnovnog frejma</p>
              </>
            )}
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
          </div>

          <div className="space-y-4">
             <div className="flex items-center justify-between px-4">
                <label className="text-[10px] font-black text-gray-600 uppercase tracking-widest italic">Neuralna_Biblioteka_Sredstava</label>
                <span className="text-[8px] font-mono text-gray-700 uppercase">{imagePresets.length}/10_SLOTOVA</span>
             </div>
             <div className="flex gap-4 overflow-x-auto custom-scrollbar pb-4 px-2">
                {imagePresets.map((preset) => (
                  <div 
                    key={preset.id} 
                    onClick={() => loadPreset(preset)}
                    className="relative w-24 h-24 shrink-0 rounded-2xl overflow-hidden border border-white/10 group/preset cursor-pointer hover:border-purple-500/50 transition-all shadow-lg"
                  >
                    <img src={preset.preview} alt="Preset" className="w-full h-full object-cover opacity-50 group-hover/preset:opacity-100 transition-opacity" />
                    <div 
                      onClick={(e) => deletePreset(e, preset.id)}
                      className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-lg flex items-center justify-center opacity-0 group-hover/preset:opacity-100 hover:bg-red-500 transition-all"
                    >
                       <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </div>
                  </div>
                ))}
                {imagePresets.length === 0 && (
                  <div className="w-full h-24 rounded-2xl border border-dashed border-white/5 flex items-center justify-center">
                    <span className="text-[9px] font-black text-gray-800 uppercase tracking-widest italic">Biblioteka_Prazna</span>
                  </div>
                )}
             </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-gray-600 uppercase tracking-widest ml-4 italic">Neuralna_Instrukcija_Pokreta</label>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Gazda, opiši cinematic viziju ovde..."
              className="w-full h-28 glass bg-black/40 border border-white/10 rounded-[32px] p-6 text-sm text-gray-200 placeholder:text-gray-700 focus:outline-none focus:border-purple-500 transition-all resize-none font-sans"
            />
          </div>

          <div className="flex gap-4">
            <button 
                onClick={generateStoryboard}
                disabled={isGeneratingConcept || (!prompt.trim() && !selectedImage)}
                className="flex-1 py-5 rounded-[24px] bg-white/5 border border-white/10 text-gray-300 font-black text-[10px] uppercase tracking-widest hover:bg-white/10 hover:border-emerald-500/40 transition-all flex items-center justify-center gap-3 group"
            >
                {isGeneratingConcept ? (
                    <div className="w-4 h-4 border-2 border-t-transparent border-emerald-400 rounded-full animate-spin"></div>
                ) : (
                    <svg className="w-4 h-4 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002-2z" /></svg>
                )}
                SKICIRAJ_KONCEPT
            </button>
            <button 
                onClick={() => handleGenerate()}
                disabled={videoState.status === 'generating' || (!prompt.trim() && !selectedImage)}
                className={`flex-[1.5] py-5 rounded-[24px] font-black text-[10px] uppercase tracking-[0.3em] transition-all flex items-center justify-center gap-3 relative overflow-hidden group shadow-xl ${
                videoState.status === 'generating' ? 'bg-purple-950/20 text-purple-400 cursor-wait' : 'bg-purple-600 hover:bg-purple-500 text-white'
                }`}
            >
                {videoState.status === 'generating' ? (
                <>
                    <div className="w-4 h-4 border-2 border-t-transparent border-purple-400 rounded-full animate-spin"></div>
                    <span className="animate-pulse italic">PROCESSING_HYPERCORE...</span>
                </>
                ) : (
                <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    POKRENI_VEO_GEN
                </>
                )}
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-6 overflow-hidden">
          <div className="h-48 glass bg-black/40 rounded-[32px] border-white/5 relative overflow-hidden flex flex-col group/concept shadow-2xl">
             <div className="absolute top-4 left-6 flex items-center gap-3 z-10">
                <div className={`w-2 h-2 rounded-full ${conceptSketch ? 'bg-emerald-500 shadow-[0_0_10px_emerald]' : 'bg-gray-700'}`}></div>
                <span className="text-[9px] font-black text-white uppercase tracking-[0.4em] italic">Neural_Storyboard_V2</span>
             </div>
             
             {conceptSketch ? (
                <div className="w-full h-full relative p-2 flex gap-1">
                   <div className="absolute top-0 left-0 w-full h-2 flex justify-around px-2 opacity-20 pointer-events-none">
                      {[...Array(20)].map((_, i) => <div key={i} className="w-1.5 h-1.5 bg-white rounded-sm" />)}
                   </div>
                   <div className="absolute bottom-0 left-0 w-full h-2 flex justify-around px-2 opacity-20 pointer-events-none">
                      {[...Array(20)].map((_, i) => <div key={i} className="w-1.5 h-1.5 bg-white rounded-sm" />)}
                   </div>
                   
                   <div className="w-full h-full relative overflow-hidden rounded-2xl border border-white/10">
                      <img src={conceptSketch} alt="Concept" className="w-full h-full object-cover opacity-60 transition-opacity group-hover/concept:opacity-90 duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                      
                      <div className="absolute bottom-4 left-6">
                         <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Blueprint_Active</p>
                         <p className="text-[7px] text-gray-500 font-mono uppercase italic tracking-tighter">Faza: Pre-vizuelizacija filmske kompozicije</p>
                      </div>
                      
                      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-emerald-500/[0.08] to-transparent h-14 animate-[scan_2.5s_linear_infinite]"></div>
                   </div>
                </div>
             ) : (
                <div className="flex-1 flex flex-col items-center justify-center opacity-10">
                   <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" /></svg>
                   <span className="text-[8px] font-black uppercase tracking-[0.5em] italic">Čekam_Inicijalizaciju_Skice</span>
                </div>
             )}
          </div>

          <div className="flex-1 glass bg-black/40 rounded-[40px] border-white/5 relative overflow-hidden flex flex-col items-center justify-center shadow-inner">
            {videoState.url ? (
              <div className="w-full h-full flex flex-col p-4">
                 <div className="flex-1 rounded-[30px] overflow-hidden border border-white/10 relative group/video animate-subtle-pulse">
                    <video src={videoState.url} controls autoPlay loop className="w-full h-full object-contain bg-black" />
                    <div className="absolute top-6 right-6 glass px-4 py-2 rounded-xl border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                       <span className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.2em] italic">Render_Verified</span>
                    </div>
                 </div>
                 <div className="mt-4 flex gap-4">
                    <a href={videoState.url} download="Srdjan_Neural_Motion.mp4" className="flex-1 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] flex items-center justify-center gap-3 transition-all shadow-lg active:scale-95">
                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                       PREUZMI_MP4_FAJL
                    </a>
                    <button onClick={() => setVideoState({ status: 'idle', phase: 'idle' })} className="px-8 py-4 glass border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/5 transition-all text-gray-400 hover:text-white italic">Novi_Projekat</button>
                 </div>
              </div>
            ) : videoState.status === 'generating' || videoState.phase === 'planning' ? (
              <div className="flex flex-col items-center space-y-10 p-12 text-center animate-fade-in">
                 <div className="w-40 h-40 relative">
                    <div className="absolute inset-0 border-4 border-purple-500/10 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-t-purple-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-6 border border-dashed border-purple-400/20 rounded-full animate-[spin_12s_linear_infinite_reverse]"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                       <svg className={`w-12 h-12 ${videoState.phase === 'planning' ? 'text-emerald-500/40' : 'text-purple-500/40'} animate-pulse`} fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <h4 className="text-sm font-black text-white uppercase tracking-[0.5em] italic">{videoState.progressMessage}</h4>
                    <div className="flex flex-col items-center gap-1 opacity-50">
                       <p className="text-[8px] text-gray-500 font-mono uppercase tracking-widest">Faza: {videoState.phase === 'planning' ? 'NEURAL_BLUEPRINTING' : 'HYPER_CORE_RENDERING'}</p>
                       <p className="text-[7px] text-gray-700 font-mono uppercase">VEO_ENGINE_3.1.2_STABLE</p>
                    </div>
                 </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center opacity-30 text-center space-y-8 p-12">
                 <div className="w-28 h-28 rounded-full border-2 border-dashed border-purple-500/20 flex items-center justify-center group-hover:border-purple-500/40 transition-all">
                    <svg className="w-14 h-14 text-purple-500/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                 </div>
                 <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.6em] italic text-purple-400">Omega_Render_Ready</p>
                    <p className="text-[9px] text-gray-600 uppercase tracking-widest leading-relaxed">Sistem čeka na inženjersku instrukciju pokreta.</p>
                 </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes scan { from { transform: translateY(-50px); } to { transform: translateY(200px); } }
        @keyframes subtle-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.01); }
        }
        .animate-subtle-pulse {
          animation: subtle-pulse 5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default VideoCreator;
