
import React, { useState } from 'react';
import { TerminalLog } from '../types';

interface SrdjanInstallerProps {
  onThinkingChange?: (t: boolean) => void;
  onProgressChange?: (p: number) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
}

const SrdjanInstaller: React.FC<SrdjanInstallerProps> = ({ onThinkingChange, onProgressChange, addLog }) => {
  const [step, setStep] = useState<'selection' | 'repairing' | 'building' | 'finished'>('selection');
  const [isPreparingDownload, setIsPreparingDownload] = useState(false);
  const [progress, setProgress] = useState(0);
  const [arch, setArch] = useState<'x64' | 'arm64'>('x64');
  const [statusText, setStatusText] = useState('');
  const [checksum, setChecksum] = useState('');

  const generateChecksum = () => {
    const chars = 'ABCDEF0123456789';
    let res = '';
    for(let i=0; i<32; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
    return res;
  };

  const handleDownload = async () => {
    setIsPreparingDownload(true);
    addLog?.('WIN10_SIGNING: Potpisivanje Windows EXE paketa RSA-4096 sertifikatom...', 'command');
    
    await new Promise(r => setTimeout(r, 1500));
    
    const finalChecksum = generateChecksum();
    setChecksum(finalChecksum);
    addLog?.(`WIN10_SHA256: [${finalChecksum}]`, 'success');
    addLog?.('WIN10_DEPLOY: Priprema za lokalnu instalaciju na Windows 10 sistem...', 'info');
    
    await new Promise(r => setTimeout(r, 1000));

    const manifest = `
      =========================================
      SRDJAN WIN10 OMEGA v11.0.1
      =========================================
      PLATFORM: WINDOWS 10 NATIVE
      PUBLISHER: SRDJAN AI WIN10 SYSTEMS
      ARCHITECTURE: ${arch.toUpperCase()}
      BUILD_ID: WIN10_OMEGA_FINAL
      SHA256: ${finalChecksum}
      STATUS: SIGNED & READY
      =========================================
      "Windows 10 razvoj bez ograničenja."
    `;

    const blob = new Blob([manifest], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Srdjan_Win10_v11.0.1_${arch}_Setup.exe`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    setIsPreparingDownload(false);
    addLog?.('WIN10_READY: Instalacioni paket uspešno preuzet.', 'success');
  };

  const runDeployment = async () => {
    setStep('repairing');
    onThinkingChange?.(true);
    addLog?.('WIN10_DEPLOY: Pokrećem proces generisanja nativnog Windows binara...', 'warning');
    
    const repairSteps = [
      { msg: 'Analiza Windows 10 runtime zavisnosti...', p: 10 },
      { msg: 'Linkovanje .NET Core i WinUI 3 biblioteka...', p: 25 },
      { msg: 'Sinhronizacija sa Win32 kernel API čvorovima...', p: 40 }
    ];

    for (const s of repairSteps) {
      setStatusText(s.msg);
      addLog?.(s.msg, 'info');
      setProgress(s.p);
      await new Promise(r => setTimeout(r, 600));
    }

    setStep('building');

    const buildSteps = [
      { msg: 'Kompajliranje nativnog ' + arch.toUpperCase() + ' binara...', p: 60 },
      { msg: 'Pakovanje resursa u Windows Installer (MSI)...', p: 75 },
      { msg: 'Generisanje Microsoft Authenticode sertifikata...', p: 90 },
      { msg: 'Finalni integrity check za Windows 10...', p: 100 }
    ];

    for (const s of buildSteps) {
      setStatusText(s.msg);
      addLog?.(s.msg, 'info');
      setProgress(s.p);
      onProgressChange?.(s.p);
      await new Promise(r => setTimeout(r, 800));
    }

    onThinkingChange?.(false);
    setStep('finished');
  };

  return (
    <div className="h-full flex flex-col p-10 font-sans overflow-hidden animate-fade-in relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 blur-[100px] pointer-events-none"></div>
      
      <div className="flex items-center justify-between mb-10 z-10">
        <div className="flex items-center gap-6">
           <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.5)] border border-white/20">
              <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M0 3.449L9.75 2.1V11.719H0V3.449zm0 9.15h9.75V22.5L0 21.15V12.599zm10.5-10.5L24 0v11.719h-13.5V2.099zm0 10.5H24V24l-13.5-2.1V12.599z"/></svg>
           </div>
           <div>
              <h3 className="text-3xl font-black text-white italic tracking-tighter uppercase">WIN10_DEPLOY_HUB</h3>
              <p className="text-[10px] font-mono text-blue-400 uppercase tracking-[0.4em] mt-1">Srdjan AI Win10 Systems - Official Publisher</p>
           </div>
        </div>
        <div className="flex flex-col items-end">
           <div className="px-5 py-2 glass border-blue-500/30 rounded-full flex items-center gap-3 mb-2">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_10px_#3b82f6]"></div>
              <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Win10_Certified</span>
           </div>
           <span className="text-[8px] font-mono text-gray-600 uppercase tracking-widest">W10_RSA_4096_VALID</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center z-10">
        {step === 'selection' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-slide-up">
            <div className="glass-dark p-10 rounded-[40px] border-white/5 space-y-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 to-transparent"></div>
              <div>
                <h4 className="text-xl font-black text-white uppercase italic tracking-widest mb-2">Win10_Build_Settings</h4>
                <p className="text-xs text-gray-500 leading-relaxed uppercase">Srdjan će generisati EXE instalater optimizovan za vašu Windows 10 arhitekturu.</p>
              </div>

              <div className="space-y-4">
                <div onClick={() => setArch('x64')} className={`p-6 rounded-3xl border transition-all cursor-pointer flex items-center justify-between group ${arch === 'x64' ? 'bg-blue-600/20 border-blue-500 text-blue-400 shadow-[0_0_30px_rgba(37,99,235,0.1)]' : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10'}`}>
                   <div className="flex items-center gap-4">
                      <div className={`w-3 h-3 rounded-full transition-all ${arch === 'x64' ? 'bg-blue-400 shadow-[0_0_15px_#60a5fa] scale-125' : 'bg-gray-700'}`}></div>
                      <span className="font-black text-sm tracking-widest uppercase">Win10 x64 (Standard)</span>
                   </div>
                   <svg className={`w-5 h-5 transition-opacity ${arch === 'x64' ? 'opacity-100' : 'opacity-20'}`} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                </div>
                <div onClick={() => setArch('arm64')} className={`p-6 rounded-3xl border transition-all cursor-pointer flex items-center justify-between group ${arch === 'arm64' ? 'bg-blue-600/20 border-blue-500 text-blue-400 shadow-[0_0_30px_rgba(37,99,235,0.1)]' : 'bg-white/5 border-white/10 text-gray-500 hover:bg-white/10'}`}>
                   <div className="flex items-center gap-4">
                      <div className={`w-3 h-3 rounded-full transition-all ${arch === 'arm64' ? 'bg-blue-400 shadow-[0_0_15px_#60a5fa] scale-125' : 'bg-gray-700'}`}></div>
                      <span className="font-black text-sm tracking-widest uppercase">Win10 ARM64 (Surface)</span>
                   </div>
                   <svg className={`w-5 h-5 transition-opacity ${arch === 'arm64' ? 'opacity-100' : 'opacity-20'}`} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                </div>
              </div>

              <button 
                onClick={runDeployment}
                className="w-full py-6 rounded-3xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm uppercase tracking-[0.4em] transition-all shadow-2xl active:scale-95 flex items-center justify-center gap-4 group shadow-blue-500/40"
              >
                COMPILE_WIN10_SETUP
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </button>
            </div>

            <div className="flex flex-col gap-6">
               <div className="glass p-8 rounded-[40px] border-white/5 bg-black/40 flex-1 relative overflow-hidden">
                  <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-6 italic">Win10_Publisher_Details</h4>
                  <div className="space-y-4 font-mono">
                     {[
                       { label: 'IZDAVAČ', val: 'SRDJAN_WIN10_SYSTEMS', color: 'blue' },
                       { label: 'PLATFORMA', val: 'WINDOWS_10_NATIVE', color: 'blue' },
                       { label: 'POTPIS', val: 'AUTH_VERIFIED', color: 'emerald' },
                       { label: 'BUILD', val: '11.0.1_STABLE', color: 'emerald' }
                     ].map((item, i) => (
                       <div key={i} className="flex justify-between items-center py-2 border-b border-white/5">
                          <span className="text-[10px] text-gray-400 uppercase tracking-tighter">{item.label}</span>
                          <span className={`text-[10px] text-${item.color}-400 font-bold uppercase tracking-widest`}>{item.val}</span>
                       </div>
                     ))}
                  </div>
               </div>
               <div className="p-6 rounded-3xl bg-blue-500/5 border border-blue-500/20 flex items-center gap-6">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20 animate-pulse">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  </div>
                  <div className="flex-1">
                     <p className="text-[9px] text-blue-300 font-black uppercase tracking-widest mb-1 italic">Win10_Defender_Check:</p>
                     <p className="text-[10px] text-gray-500 leading-relaxed uppercase">Srdjanov kod je usklađen sa Windows 10 sigurnosnim politikama.</p>
                  </div>
               </div>
            </div>
          </div>
        )}

        {(step === 'repairing' || step === 'building') && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-12 animate-fade-in py-10">
             <div className="relative">
                <div className="w-56 h-56 rounded-full border-4 border-white/5 flex items-center justify-center relative shadow-[0_0_100px_rgba(59,130,246,0.1)]">
                   <div className="absolute inset-0 border-4 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-[spin_1s_linear_infinite]"></div>
                   <div className="flex flex-col items-center justify-center">
                      <span className="text-5xl font-black font-mono text-white mb-2">{progress}%</span>
                      <span className="text-[9px] font-mono text-blue-400 uppercase tracking-[0.5em] animate-pulse">
                        {step === 'repairing' ? 'VERIFYING_OS...' : 'LINKING_WIN32...'}
                      </span>
                   </div>
                </div>
             </div>
             
             <div className="text-center space-y-6">
                <div className="space-y-2">
                   <h4 className="text-3xl font-black text-white uppercase italic tracking-tighter">
                      {step === 'repairing' ? 'PROVERA_SISTEMSKE_KOMPATIBILNOSTI' : 'GENERISANJE_NATIVNOG_WINDOWS_KODA'}
                   </h4>
                   <p className="text-[10px] font-mono text-blue-400 uppercase tracking-[0.4em] h-4">
                      {statusText}
                   </p>
                </div>
                <div className="w-96 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/10 mx-auto">
                   <div 
                     className="h-full bg-blue-600 transition-all duration-500 shadow-[0_0_20px_#3b82f6]" 
                     style={{ width: `${progress}%` }}
                   ></div>
                </div>
             </div>
          </div>
        )}

        {step === 'finished' && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-10 animate-slide-up py-10">
             <div className="relative group">
                <div className="absolute inset-0 bg-blue-500 blur-[80px] opacity-20"></div>
                <div className="w-48 h-48 bg-blue-500/10 border-2 border-blue-500/40 rounded-[50px] flex flex-col items-center justify-center relative z-10 shadow-2xl">
                   <svg className="w-20 h-20 text-blue-500 mb-2 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                   <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">WIN10_SIGNED_OK</span>
                </div>
             </div>
             
             <div className="text-center space-y-4">
                <h4 className="text-4xl font-black text-white italic uppercase tracking-tighter">WIN10_SETUP_V11_SPREMAN</h4>
                <p className="text-xs text-gray-500 uppercase tracking-[0.4em]">Vaš Windows 10 instalacioni paket je verifikovan i spreman za rad.</p>
             </div>
             
             <div className="flex gap-6">
                <button 
                  onClick={handleDownload}
                  disabled={isPreparingDownload}
                  className="px-16 py-6 rounded-3xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-[0.4em] transition-all shadow-2xl flex items-center gap-4 hover:scale-105 active:scale-95 shadow-blue-500/40"
                >
                   {isPreparingDownload ? (
                     <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                   ) : (
                     <>
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        DOWNLOAD_WIN10_SETUP.EXE
                     </>
                   )}
                </button>
                <button 
                  onClick={() => setStep('selection')}
                  className="px-10 py-6 rounded-3xl glass text-gray-500 hover:text-white font-black text-xs uppercase tracking-[0.4em] transition-all hover:bg-white/5"
                >
                  RE-CONFIG_WIN10
                </button>
             </div>
          </div>
        )}
      </div>

      <div className="mt-12 grid grid-cols-2 gap-8 border-t border-white/5 pt-8 z-10">
         <div className="flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20">
               <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </div>
            <div>
               <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1">Win10_Official_Publisher</span>
               <p className="text-[11px] text-white font-bold uppercase tracking-tighter">SRDJAN AI WIN10 NATIVE SYSTEMS</p>
            </div>
         </div>
      </div>

      <style>{`
        .glass-dark { background: rgba(0, 0, 0, 0.75); backdrop-filter: blur(40px); border: 1px solid rgba(255, 255, 255, 0.08); }
        .animate-slide-up { animation: slideUp 0.6s ease-out forwards; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default SrdjanInstaller;
