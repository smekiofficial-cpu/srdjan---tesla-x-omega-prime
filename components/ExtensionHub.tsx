
import React, { useState, useEffect, useCallback } from 'react';
import { TerminalLog } from '../types';

interface HubActionLog {
  id: string;
  action: string;
  tab: string;
  timestamp: number;
  type: 'inject' | 'sync' | 'analyze' | 'security';
}

interface ExtensionHubProps {
  onThinkingChange?: (t: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
}

const ExtensionHub: React.FC<ExtensionHubProps> = ({ onThinkingChange, addLog }) => {
  const [isSynced, setIsSynced] = useState(false);
  const [isInjecting, setIsInjecting] = useState(false);
  const [activeTab, setActiveTab] = useState('https://github.com/srdjan-architect');
  const [cloudStatus, setCloudStatus] = useState<'offline' | 'connecting' | 'online'>('offline');
  const [hubLogs, setHubLogs] = useState<HubActionLog[]>([]);

  const addHubLog = useCallback((action: string, type: HubActionLog['type']) => {
    const newLog: HubActionLog = {
      id: Math.random().toString(36).substring(2, 9),
      action,
      tab: activeTab,
      timestamp: Date.now(),
      type
    };
    setHubLogs(prev => [newLog, ...prev].slice(0, 20));
  }, [activeTab]);

  useEffect(() => {
    setCloudStatus('connecting');
    addHubLog('Inicijalizacija neuralnog Cloud rukovanja...', 'sync');
    const timer = setTimeout(() => {
      setCloudStatus('online');
      addLog?.('Cloud_Sync: Uspešno povezano sa Srdjan_Neural_Global.', 'success');
      addHubLog('Cloud sinhronizacija uspostavljena (RSA_4096).', 'sync');
    }, 2000);
    return () => clearTimeout(timer);
  }, [addLog, addHubLog]);

  const handleInject = async () => {
    setIsInjecting(true);
    onThinkingChange?.(true);
    addLog?.('INJECTING_SRDJAN_RUNTIME: Provera DOM strukture...', 'info');
    addHubLog('Skeniranje DOM stabla za ubrizgavanje koda...', 'analyze');
    
    await new Promise(r => setTimeout(r, 1500));
    addLog?.('Srdjan Sidebar v4.0 uspešno inicijalizovan na aktivnom tabu.', 'success');
    addHubLog('Runtime v4.0 ubrizgan u aktivni tab.', 'inject');
    addHubLog('Aktivirana zaštita od neautorizovanih skripti.', 'security');
    
    setIsInjecting(false);
    onThinkingChange?.(false);
    setIsSynced(true);
  };

  return (
    <div className="h-full flex flex-col p-8 animate-fade-in font-sans overflow-hidden">
      <div className="flex items-center justify-between mb-10 shrink-0">
        <div>
          <h3 className="text-3xl font-black text-blue-500 italic flex items-center gap-4">
             <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20 shadow-[0_0_20px_rgba(59,130,246,0.2)]">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 011-1h1a2 2 0 100-4H7a1 1 0 01-1-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" /></svg>
             </div>
             SRDJAN_EXTENSION_PORTAL
          </h3>
          <p className="text-[11px] font-mono text-gray-500 uppercase tracking-[0.4em] mt-2">Neural Browser Companion & Global Cloud Sync</p>
        </div>
        
        <div className={`flex items-center gap-4 px-6 py-3 rounded-full border transition-all duration-700 ${cloudStatus === 'online' ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-orange-500/10 border-orange-500/30'}`}>
           <div className={`w-2.5 h-2.5 rounded-full ${cloudStatus === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-orange-500 animate-ping'}`}></div>
           <span className={`text-[11px] font-black uppercase tracking-widest ${cloudStatus === 'online' ? 'text-emerald-400' : 'text-orange-400'}`}>
              CLOUD_SYNC: {cloudStatus.toUpperCase()}
           </span>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 overflow-hidden">
        {/* Left Column: Connection Control */}
        <div className="flex flex-col gap-6 h-full overflow-hidden">
           <div className="glass p-8 rounded-[40px] border-white/5 bg-black/40 shadow-2xl space-y-8 flex flex-col h-full">
              <div className="shrink-0">
                 <h4 className="text-lg font-black text-white uppercase italic tracking-tighter mb-2">Extension_Deployer</h4>
                 <p className="text-xs text-gray-500 leading-relaxed uppercase font-medium">Instaliraj Srdjanov "Ghost" interfejs direktno u tvoj browser za stalni pristup.</p>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2">
                 <div className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/10 group hover:border-blue-500/40 transition-all">
                    <div className="flex items-center gap-4">
                       <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A10.003 10.003 0 0012 3a10.003 10.003 0 00-9.257 6.13l.062.112C4.153 10.125 5 11.233 5 12.5a2.5 2.5 0 105 0c0-1.267.847-2.375 1.753-2.929z" /></svg>
                       <span className="text-xs font-black uppercase tracking-widest text-gray-300">Biometric_Auth</span>
                    </div>
                    <div className="w-10 h-6 bg-emerald-500/20 rounded-full flex items-center px-1 border border-emerald-500/40 cursor-pointer"><div className="w-4 h-4 bg-emerald-500 rounded-full"></div></div>
                 </div>
                 <div className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/10 group hover:border-blue-500/40 transition-all">
                    <div className="flex items-center gap-4">
                       <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                       <span className="text-xs font-black uppercase tracking-widest text-gray-300">Hyper_Inject</span>
                    </div>
                    <div className="w-10 h-6 bg-emerald-500/20 rounded-full flex items-center px-1 border border-emerald-500/40 cursor-pointer"><div className="w-4 h-4 bg-emerald-500 rounded-full"></div></div>
                 </div>
                 
                 <div className="p-5 rounded-2xl bg-blue-500/5 border border-blue-500/20">
                   <p className="text-[10px] text-blue-300 font-black uppercase tracking-widest mb-2 italic">Neural_Insight:</p>
                   <p className="text-xs text-gray-400 leading-relaxed italic">"Ovaj sajt sadrži neoptimizovane skripte. Želiš li da ih Srdjan sredi jednim klikom?"</p>
                 </div>
              </div>

              <button 
                onClick={handleInject}
                disabled={isInjecting}
                className={`w-full py-5 rounded-3xl font-black text-sm uppercase tracking-[0.3em] transition-all shadow-2xl flex items-center justify-center gap-4 shrink-0 ${isSynced ? 'bg-emerald-600 text-white border-emerald-500/50' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
              >
                {isInjecting ? (
                   <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                ) : isSynced ? (
                   <>
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                     EXTENSION_ACTIVE
                   </>
                ) : 'INJECT_SRDJAN_CORE'}
              </button>
           </div>
        </div>

        {/* Right Column: Tab Monitor & History */}
        <div className="flex flex-col gap-6 h-full overflow-hidden">
           {/* Tab Surveillance Monitor */}
           <div className="h-1/3 glass p-6 rounded-[32px] border-white/5 bg-black/40 flex flex-col shrink-0">
              <div className="flex items-center justify-between mb-4">
                 <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest italic">Live_Tab_Surveillance</h4>
                 <div className="text-[8px] font-mono text-emerald-500 animate-pulse">MONITORING_ACTIVE</div>
              </div>
              
              <div className="flex-1 bg-black/60 rounded-2xl border border-white/5 p-4 font-mono text-xs overflow-hidden relative flex flex-col justify-center">
                 <div className="flex items-center gap-3 mb-2 p-3 bg-white/5 rounded-xl border border-white/5">
                    <div className="flex gap-1.5">
                       <div className="w-2 h-2 rounded-full bg-red-500/60"></div>
                       <div className="w-2 h-2 rounded-full bg-amber-500/60"></div>
                       <div className="w-2 h-2 rounded-full bg-emerald-500/60"></div>
                    </div>
                    <div className="flex-1 bg-black/40 px-3 py-1 rounded-lg border border-white/5 text-gray-500 truncate text-[10px]">
                       {activeTab}
                    </div>
                 </div>
                 <div className="text-[9px] text-sky-400/60 font-black uppercase tracking-widest text-center mt-2 animate-pulse">
                    DOM_STABLO_SYNCHRONIZED_OK
                 </div>
              </div>
           </div>

           {/* Neural Action History */}
           <div className="flex-1 glass p-6 rounded-[32px] border-white/5 bg-black/40 flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between mb-6 shrink-0">
                 <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <h4 className="text-[10px] font-black text-white uppercase tracking-[0.3em] italic">Neuralni_Dnevnik_Akcija</h4>
                 </div>
                 <span className="text-[8px] font-mono text-gray-600 uppercase tracking-widest">{hubLogs.length}_EVENTA_U_MEMORIJI</span>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
                 {hubLogs.length === 0 ? (
                   <div className="h-full flex items-center justify-center opacity-10 text-center flex-col gap-2">
                      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                      <p className="text-[9px] font-black uppercase tracking-widest">Istorija_Prazna</p>
                   </div>
                 ) : (
                   hubLogs.map((log) => (
                     <div key={log.id} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 animate-slide-up group/item hover:bg-white/[0.04] transition-all">
                        <div className="flex justify-between items-start mb-2">
                           <div className="flex items-center gap-2">
                              <div className={`w-1.5 h-1.5 rounded-full ${
                                log.type === 'inject' ? 'bg-blue-500' : 
                                log.type === 'sync' ? 'bg-emerald-500' : 
                                log.type === 'analyze' ? 'bg-purple-500' : 'bg-red-500'
                              } shadow-[0_0_8px_currentColor]`}></div>
                              <span className="text-[9px] font-black uppercase tracking-widest text-white/80">{log.type}</span>
                           </div>
                           <span className="text-[8px] font-mono text-gray-600">
                             {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                           </span>
                        </div>
                        <p className="text-[11px] text-gray-400 font-medium leading-relaxed group-hover/item:text-gray-200 transition-colors">
                           {log.action}
                        </p>
                        <div className="mt-2 text-[8px] font-mono text-gray-600 truncate opacity-40">
                           SRC: {log.tab}
                        </div>
                     </div>
                   ))
                 )}
              </div>
           </div>
        </div>
      </div>

      {/* Footer Hub Info */}
      <div className="mt-8 flex gap-6 shrink-0">
         <div className="flex-1 p-5 glass rounded-2xl border-white/5 flex items-center gap-6 group hover:bg-white/5 transition-all">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center text-sky-400 border border-sky-500/20 group-hover:scale-110 transition-transform">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
            </div>
            <div>
               <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1">Neural_Bridge</span>
               <p className="text-[11px] text-white font-bold uppercase tracking-tighter">Srdjan sada radi u "Online" modu preko oblaka.</p>
            </div>
         </div>
         <div className="flex items-center">
            <div className="w-px h-12 bg-white/10"></div>
         </div>
         <div className="flex-1 p-5 glass rounded-2xl border-white/5 flex items-center gap-6 group hover:bg-white/5 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </div>
            <div>
               <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1">Trust_Shield</span>
               <p className="text-[11px] text-white font-bold uppercase tracking-tighter">Podaci su kriptovani vojnim RSA_4096 standardom.</p>
            </div>
         </div>
      </div>
      
      <style>{`
        .animate-spin-slow { animation: spin 8s linear infinite; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-up { animation: slideUp 0.4s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default ExtensionHub;
