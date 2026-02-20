
import React, { useState, useEffect } from 'react';
import { TerminalLog } from '../types';

interface HardwareManagerProps {
  telemetry: any;
  onThinkingChange?: (t: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
  isOverclocking?: boolean;
  setIsOverclocking?: (v: boolean) => void;
}

const HardwareManager: React.FC<HardwareManagerProps> = ({ telemetry, onThinkingChange, addLog, isOverclocking, setIsOverclocking }) => {
  const [thermalProfile, setThermalProfile] = useState<'Silent' | 'Balanced' | 'Overdrive'>('Balanced');
  const [fanSpeed, setFanSpeed] = useState(45);

  const toggleOverclock = () => {
    const newState = !isOverclocking;
    setIsOverclocking?.(newState);
    onThinkingChange?.(newState);
    if (newState) {
      setThermalProfile('Overdrive');
      setFanSpeed(100);
      addLog?.('WIN10_KERNEL: Aktivirano ubrzanje sistemskog odziva i I/O prioriteta.', 'warning');
    } else {
      setThermalProfile('Balanced');
      setFanSpeed(45);
      addLog?.('WIN10_KERNEL: Sistemski parametri vraćeni u balansirani mod.', 'info');
    }
  };

  useEffect(() => {
    if (isOverclocking) {
      setThermalProfile('Overdrive');
      setFanSpeed(100);
    } else {
      setThermalProfile('Balanced');
      setFanSpeed(45);
    }
  }, [isOverclocking]);

  const runDiagnostics = async () => {
    addLog?.('WIN10_KERNEL: Analiziram System32, drivere i procese...', 'command');
    onThinkingChange?.(true);
    await new Promise(r => setTimeout(r, 2000));
    addLog?.(`WIN10_KERNEL: Dijagnostika završena. OS: Windows 10. Stanje: BESPREKORNO.`, 'success');
    onThinkingChange?.(false);
  };

  const optimizeRegistry = async () => {
    addLog?.('WIN10_REG: Optimizujem HKEY_LOCAL_MACHINE za razvojne performanse...', 'command');
    onThinkingChange?.(true);
    await new Promise(r => setTimeout(r, 1500));
    addLog?.('WIN10_REG: Registry čišćenje i optimizacija uspešna.', 'success');
    onThinkingChange?.(false);
  };

  return (
    <div className="h-full flex flex-col p-8 font-sans overflow-hidden animate-fade-in relative">
      <div className="flex items-center justify-between mb-10 shrink-0">
        <div>
          <h3 className="text-3xl font-black text-blue-400 italic flex items-center gap-4">
             <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20 shadow-[0_0_20px_rgba(59,130,246,0.2)]">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
             </div>
             WIN10_SYSTEM_BRIDGE_V11
          </h3>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-[0.4em] mt-2 italic">PLATFORMA: {telemetry.os} | JEZGARA: {telemetry.cores}</p>
        </div>
        <div className="flex gap-4">
           {isOverclocking && (
             <div className="px-5 py-2 bg-blue-500/10 border border-blue-500/30 rounded-full flex items-center gap-3 animate-pulse">
                <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_blue]"></div>
                <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">WIN10_BOOST_ON</span>
             </div>
           )}
           <div className={`px-5 py-2 glass rounded-full flex items-center gap-3 border transition-colors ${telemetry.battery < 20 ? 'border-red-500 text-red-400' : 'border-emerald-500/20 text-emerald-400'}`}>
              <span className="text-[10px] font-black uppercase tracking-widest italic">PWR: {telemetry.battery}%</span>
           </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 overflow-hidden">
        <div className="space-y-6 flex flex-col overflow-hidden">
           <div className="glass p-8 rounded-[40px] border-white/5 bg-black/40 flex-1 space-y-8 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 -mr-16 -mt-16 rounded-full blur-3xl"></div>
              
              <div className="grid grid-cols-2 gap-8">
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                       <span className="text-[11px] font-black text-white/40 uppercase tracking-widest">SISTEMSKI_TERET</span>
                       <span className="text-2xl font-black text-white italic">{telemetry.cpu}%</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                       <div className="h-full bg-blue-500 transition-all duration-500 shadow-[0_0_10px_blue]" style={{ width: `${telemetry.cpu}%` }}></div>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                       <span className="text-[11px] font-black text-white/40 uppercase tracking-widest">WIN_MEM_ALLOC</span>
                       <span className="text-2xl font-black text-emerald-400 italic">{telemetry.ram} GB</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                       <div className="h-full bg-emerald-500 transition-all duration-500 shadow-[0_0_10px_emerald]" style={{ width: `${(telemetry.ram / 16) * 100}%` }}></div>
                    </div>
                 </div>
                 
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                       <span className="text-[11px] font-black text-indigo-400 uppercase tracking-widest">DIRECTX_LOAD</span>
                       <span className="text-2xl font-black text-indigo-400 italic">{telemetry.gpu}%</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                       <div className="h-full bg-indigo-500 transition-all duration-500 shadow-[0_0_10px_indigo]" style={{ width: `${telemetry.gpu}%` }}></div>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <div className="flex justify-between items-end">
                       <span className="text-[11px] font-black text-orange-400 uppercase tracking-widest">CORE_TEMP</span>
                       <span className={`text-2xl font-black italic transition-colors ${telemetry.temp > 70 ? 'text-red-500' : 'text-orange-400'}`}>{telemetry.temp}°C</span>
                    </div>
                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                       <div className={`h-full transition-all duration-500 ${telemetry.temp > 70 ? 'bg-red-500 shadow-[0_0_10px_red]' : 'bg-orange-400 shadow-[0_0_10px_orange]'}`} style={{ width: `${telemetry.temp}%` }}></div>
                    </div>
                 </div>
              </div>

              <div className="flex-1 bg-black/60 rounded-[32px] border border-white/5 p-6 relative overflow-hidden flex flex-col items-center justify-center group">
                 <div className={`w-32 h-32 border-2 border-dashed border-blue-500/20 rounded-full flex items-center justify-center transition-all duration-[2000ms] ${isOverclocking ? 'animate-[spin_2s_linear_infinite]' : 'animate-[spin_20s_linear_infinite]'}`}>
                    <div className={`w-16 h-1 rounded-full ${isOverclocking ? 'bg-blue-500 shadow-[0_0_20px_blue]' : 'bg-blue-500/40'}`}></div>
                 </div>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.5em] mb-2">WIN_COOLING</span>
                    <span className="text-2xl font-black text-white italic">{fanSpeed}% PWR</span>
                 </div>
              </div>
           </div>
        </div>

        <div className="flex flex-col gap-6">
           <div className="glass p-8 rounded-[40px] border-white/5 bg-black/40 space-y-8">
              <h4 className="text-lg font-black text-white uppercase italic tracking-tighter">Win10_Kernel_Direct_Access</h4>
              <div className="space-y-4">
                 <button 
                  onClick={toggleOverclock}
                  className={`w-full p-6 rounded-3xl border transition-all flex items-center justify-between group ${isOverclocking ? 'bg-blue-500/20 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.2)]' : 'bg-white/5 border-white/10 hover:border-white/30'}`}
                 >
                    <div className="flex items-center gap-6">
                       <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isOverclocking ? 'bg-blue-500 text-white animate-pulse' : 'bg-white/5 text-gray-500'}`}>
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                       </div>
                       <div className="text-left">
                          <span className={`block font-black text-sm tracking-widest uppercase ${isOverclocking ? 'text-blue-400' : 'text-gray-400'}`}>Win10_Boost_v3</span>
                          <span className="text-[10px] text-gray-500 uppercase font-mono tracking-tighter">Maksimalna alokacija resursa za Windows Kernel</span>
                       </div>
                    </div>
                    <div className={`w-12 h-6 rounded-full flex items-center px-1 border transition-all ${isOverclocking ? 'bg-blue-500/40 border-blue-500' : 'bg-gray-800 border-white/10'}`}>
                       <div className={`w-4 h-4 rounded-full transition-all ${isOverclocking ? 'bg-white translate-x-6' : 'bg-gray-600'}`}></div>
                    </div>
                 </button>

                 <div className="grid grid-cols-2 gap-4">
                    <button onClick={runDiagnostics} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex flex-col items-center gap-3">
                       <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                       <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sys_Check</span>
                    </button>
                    <button onClick={optimizeRegistry} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex flex-col items-center gap-3">
                       <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                       <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Reg_Opt</span>
                    </button>
                 </div>
              </div>
           </div>

           <div className="flex-1 glass p-8 rounded-[40px] border-white/5 bg-black/40 flex flex-col justify-center gap-6">
              <div className="flex items-center gap-6 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl">
                 <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-400">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                 </div>
                 <div>
                    <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest block mb-1">Win10_Power_Throttle</span>
                    <p className="text-[11px] text-gray-500 font-medium uppercase leading-tight italic">Srdjan kontroliše Windows Task Scheduler prioritete.</p>
                 </div>
              </div>
              <div className="flex items-center gap-6 p-4 bg-blue-500/5 border border-blue-500/20 rounded-2xl">
                 <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                 </div>
                 <div>
                    <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest block mb-1">Win32_Legacy_Support</span>
                    <p className="text-[11px] text-gray-500 font-medium uppercase leading-tight italic">Aktivirana podrška za x86 i x64 Windows 10 biblioteke.</p>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default HardwareManager;
