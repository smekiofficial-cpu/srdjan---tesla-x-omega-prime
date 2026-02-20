
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Chat, Type } from "@google/genai";
import { ChatMessage, TerminalLog, AgentMode } from '../types';

interface EditorTheme {
  id: string;
  name: string;
  bg: string;
  text: string;
  gutter: string;
  gutterText: string;
  selection: string;
  accent: string;
  caret: string;
}

const THEMES: EditorTheme[] = [
  {
    id: 'prime',
    name: 'Win10 Obsidian',
    bg: '#050508',
    text: '#60a5fa',
    gutter: 'rgba(255, 255, 255, 0.02)',
    gutterText: '#4b5563',
    selection: 'rgba(59, 130, 246, 0.2)',
    accent: '#3b82f6',
    caret: '#60a5fa'
  }
];

interface CodeAssistantProps {
  onThinkingChange?: (t: boolean) => void;
  addLog?: (message: string, type: TerminalLog['type']) => void;
  sharedCode: string;
  setSharedCode: (code: string) => void;
}

const CodeAssistant: React.FC<CodeAssistantProps> = ({ onThinkingChange, addLog, sharedCode, setSharedCode }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'chat' | 'editor' | 'split'>('split');
  const [currentTheme, setCurrentTheme] = useState<EditorTheme>(THEMES[0]);
  const [isRefactoring, setIsRefactoring] = useState(false);
  const [isFormatting, setIsFormatting] = useState(false);
  
  const [proposedCode, setProposedCode] = useState<string | null>(null);
  const [originalCodeForPreview, setOriginalCodeForPreview] = useState<string>('');

  const chatRef = useRef<Chat | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    chatRef.current = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        thinkingConfig: { thinkingBudget: 32768 },
        tools: [{ googleSearch: {} }],
        systemInstruction: `Ti si SRDJAN_WIN10_ARCHITECT V11. 
        Specijalizovan si isključivo za razvoj nativnih Windows 10 aplikacija. 
        Tvoje glavno polje rada je .NET (C#), WinUI 3, WPF, WinForms i C++/Win32 API.
        Kada korisnik zatraži kod:
        1. Optimizuj za Windows 10 Kernel.
        2. Koristi moderne Windows UI/UX standarde (Fluent Design).
        3. Odgovaraj na srpskom jeziku tehničkim tonom Windows inženjera.
        4. Prioritet: Stabilnost, brzina i integracija sa Windows servisima.`,
      }
    });
  }, []);

  const injectBlueprint = (type: 'winui' | 'wpf' | 'winforms' | 'powershell') => {
    let code = '';
    if (type === 'winui') {
      code = `// SRDJAN_WINUI3_BLUEPRINT: Modern UI with WinUI 3\nusing Microsoft.UI.Xaml;\nusing Microsoft.UI.Xaml.Controls;\n\nnamespace SrdjanWinApp {\n    public sealed partial class MainWindow : Window {\n        public MainWindow() {\n            this.InitializeComponent();\n            // Gazda, ovde gradimo Fluent UI...\n        }\n\n        private void MyButton_Click(object sender, RoutedEventArgs e) {\n            myButton.Content = "Windows 10 Omega Linked";\n        }\n    }\n}`;
    } else if (type === 'wpf') {
      code = `// SRDJAN_WPF_BLUEPRINT: MVVM Pattern\nusing System.Windows;\n\nnamespace SrdjanWpf {\n    public partial class MainWindow : Window {\n        public MainWindow() {\n            InitializeComponent();\n            DataContext = new MainViewModel();\n        }\n    }\n}`;
    } else if (type === 'winforms') {
      code = `// SRDJAN_WINFORMS_BLUEPRINT: Classic Windows Desktop\nusing System;\nusing System.Windows.Forms;\n\nnamespace SrdjanWinForms {\n    public class MainForm : Form {\n        public MainForm() {\n            this.Text = "Srdjan Win10 Kernel Access";\n            Button btn = new Button { Text = "Execute", Top = 10, Left = 10 };\n            this.Controls.Add(btn);\n        }\n    }\n}`;
    } else {
      code = `# SRDJAN_POWERSHELL_BLUEPRINT: System Admin Script\nWrite-Host "Inicijalizacija Windows 10 Omega Kernel..." -ForegroundColor Cyan\nGet-Service | Where-Object { $_.Status -eq "Running" } | Select-Object -First 10\nWrite-Host "Sinhronizacija završena." -ForegroundColor Green`;
    }
    setSharedCode(code);
    addLog?.(`BLUEPRINT: Učitana ${type.toUpperCase()} arhitektura za Windows 10.`, 'success');
  };

  const handleFormat = async () => {
    if (isLoading || isFormatting || !sharedCode.trim()) return;
    setIsLoading(true);
    setIsFormatting(true);
    onThinkingChange?.(true);
    addLog?.('WIN_ARCH: Sređujem sintaksu za Windows 10 standard...', 'command');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Formatiraj sledeći Windows/C# kod bez menjanja logike. Vrati samo kod bez markdown oznaka.\n\n${sharedCode}`
      });
      let formatted = response.text || '';
      formatted = formatted.replace(/```[a-z]*\n/g, '').replace(/```/g, '').trim();
      if (formatted) {
        setOriginalCodeForPreview(sharedCode);
        setProposedCode(formatted);
        addLog?.('WIN_ARCH: Formatiranje koda završeno.', 'info');
      }
    } catch (err) { addLog?.('WIN_ARCH_ERR: Neuspešno formatiranje.', 'error'); }
    finally { setIsLoading(false); setIsFormatting(false); onThinkingChange?.(false); }
  };

  const handleRefactor = async () => {
    if (!chatRef.current || isLoading) return;
    setIsLoading(true);
    setIsRefactoring(true);
    onThinkingChange?.(true);
    addLog?.('WIN_ARCH: Optimizujem kod za Windows 10 niti (Threading)...', 'command');
    try {
      const response = await chatRef.current.sendMessage({ 
        message: `Refaktoriši ovaj Windows kod za maksimalne performanse na Windows 10. Koristi async/await gde je potrebno. Vrati isključivo kod:\n${sharedCode}` 
      });
      let refactored = response.text || '';
      refactored = refactored.replace(/```[a-z]*\n/g, '').replace(/```/g, '').trim();
      
      if (refactored) {
        setOriginalCodeForPreview(sharedCode);
        setProposedCode(refactored);
        addLog?.('WIN_ARCH: Refaktorisana verzija spremna.', 'info');
      }
    } catch (err) { addLog?.('WIN_ARCH_ERR: Greška refaktorisanja.', 'error'); }
    finally { setIsLoading(false); setIsRefactoring(false); onThinkingChange?.(false); }
  };

  const handleAcceptChanges = () => {
    if (proposedCode) {
      setSharedCode(proposedCode);
      setProposedCode(null);
      addLog?.('WIN_ARCH: Promene integrisane u sistemski binar.', 'success');
    }
  };

  const handleRejectChanges = () => {
    setProposedCode(null);
    addLog?.('WIN_ARCH: Promene odbačene.', 'warning');
  };

  const handleSend = async () => {
    if (!input.trim() || !chatRef.current || isLoading) return;
    const userMsg = { role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg as ChatMessage]);
    setInput('');
    setIsLoading(true);
    onThinkingChange?.(true);
    try {
      const result = await chatRef.current.sendMessage({ message: input + `\nTrenutni Windows kod:\n${sharedCode}` });
      setMessages(prev => [...prev, { role: 'assistant', text: result.text || "OK.", timestamp: Date.now() } as ChatMessage]);
    } catch (err) { addLog?.('WIN_ARCH_ERR: Komunikacija prekinuta.', 'error'); }
    finally { setIsLoading(false); onThinkingChange?.(false); }
  };

  return (
    <div className="flex-1 flex flex-col h-full gap-6 p-6 overflow-hidden font-sans" style={{ backgroundColor: currentTheme.bg }}>
      {proposedCode && (
        <div className="absolute inset-0 z-[100] bg-black/90 backdrop-blur-xl flex flex-col animate-fade-in">
          <div className="h-20 flex items-center justify-between px-12 border-b border-white/5">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                 <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <h2 className="text-xl font-black text-white italic tracking-widest uppercase">WIN10_CODE_REVIEW</h2>
            </div>
            <div className="flex gap-4">
               <button onClick={handleRejectChanges} className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:bg-red-500/10 hover:text-red-400 transition-all">Reject_Build</button>
               <button onClick={handleAcceptChanges} className="px-10 py-3 rounded-2xl bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-600/30 hover:bg-blue-500 transition-all animate-pulse">Apply_Patch</button>
            </div>
          </div>
          <div className="flex-1 flex overflow-hidden p-6 gap-6">
            <div className="flex-1 flex flex-col glass bg-black/40 rounded-[40px] border border-white/5 overflow-hidden">
               <div className="px-6 py-3 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Aktivni_Kod</span>
               </div>
               <div className="flex-1 p-6 overflow-y-auto font-mono text-[11px] text-gray-500 leading-relaxed whitespace-pre-wrap">
                  {originalCodeForPreview}
               </div>
            </div>
            <div className="flex-1 flex flex-col glass bg-blue-500/[0.02] rounded-[40px] border border-blue-500/20 overflow-hidden shadow-[0_0_50px_rgba(59,130,246,0.05)]">
               <div className="px-6 py-3 border-b border-blue-500/10 flex justify-between items-center bg-blue-500/[0.05]">
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Optimized_By_Srdjan</span>
               </div>
               <div className="flex-1 p-6 overflow-y-auto font-mono text-[11px] text-blue-200 leading-relaxed whitespace-pre-wrap">
                  {proposedCode}
               </div>
            </div>
          </div>
        </div>
      )}

      <div className="h-20 glass rounded-3xl flex items-center justify-between px-8 border-white/5 shrink-0 bg-black/40">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
             <span className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 italic">Win10_Architect_V11</span>
             <span className="text-white text-xs font-black tracking-widest uppercase italic">Native_Build_Mode</span>
          </div>
          <div className="flex gap-1.5 ml-4">
            <button onClick={() => injectBlueprint('winui')} className="px-3 py-1 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-blue-500/20 transition-all">WinUI3</button>
            <button onClick={() => injectBlueprint('wpf')} className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-cyan-500/20 transition-all">WPF</button>
            <button onClick={() => injectBlueprint('winforms')} className="px-3 py-1 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-indigo-500/20 transition-all">WinForms</button>
            <button onClick={() => injectBlueprint('powershell')} className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-emerald-500/20 transition-all">Shell</button>
          </div>
          <div className="flex gap-2 ml-4">
            <button onClick={handleFormat} disabled={isLoading} className="px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-white/5 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/10 transition-all">Format</button>
            <button onClick={handleRefactor} disabled={isLoading} className="px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-white/5 text-blue-400 border border-blue-500/30 hover:bg-blue-500/10 transition-all">Optimize</button>
          </div>
        </div>
        <div className="flex gap-4 items-center">
          <button 
             onClick={() => window.dispatchEvent(new CustomEvent('switch-mode', { detail: AgentMode.INSTALL }))}
             className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-600/30 transition-all animate-pulse"
          >
             Compile EXE
          </button>
          <div className="flex glass rounded-2xl p-1 bg-black/40 border-white/10">
            {[ {id: 'chat', label: 'LOG'}, {id: 'split', label: 'SPLIT'}, {id: 'editor', label: 'CODE'} ].map(m => (
              <button key={m.id} onClick={() => setViewMode(m.id as any)} className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${viewMode === m.id ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden">
        {(viewMode === 'chat' || viewMode === 'split') && (
          <div className={`flex flex-col glass bg-black/40 rounded-[40px] border border-white/5 relative overflow-hidden transition-all duration-700 ${viewMode === 'chat' ? 'w-full' : 'w-1/3'}`}>
            <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto space-y-6 custom-scrollbar">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[95%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-white/[0.02] border border-white/5'}`}>
                    <div className="text-[12px] leading-relaxed text-gray-300 whitespace-pre-wrap">{msg.text}</div>
                  </div>
                </div>
              ))}
              {isLoading && <div className="text-[9px] text-blue-500 font-black animate-pulse px-4 uppercase">Win10_Deep_Logic...</div>}
            </div>
            <div className="p-4 bg-black/60 border-t border-white/5">
              <div className="relative">
                 <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder="Windows razvojne instrukcije..." className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-xs text-gray-200 focus:outline-none focus:border-blue-500 transition-all" />
                 <button onClick={handleSend} disabled={isLoading} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center text-white"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg></button>
              </div>
            </div>
          </div>
        )}
        {(viewMode === 'editor' || viewMode === 'split') && (
          <div className={`flex flex-col rounded-[40px] border border-white/5 relative overflow-hidden transition-all duration-700 ${viewMode === 'editor' ? 'w-full' : 'w-2/3'}`} style={{ backgroundColor: currentTheme.bg }}>
            <div className="flex-1 relative font-mono text-[12px] leading-relaxed p-6">
              <textarea ref={textareaRef} value={sharedCode} onChange={(e) => setSharedCode(e.target.value)} spellCheck={false} className="w-full h-full bg-transparent border-none focus:outline-none resize-none pl-12 custom-scrollbar transition-all font-mono" style={{ color: currentTheme.text, caretColor: currentTheme.caret }} />
              <div className="absolute left-6 top-6 w-10 select-none text-right pr-4 border-r border-white/5 font-mono opacity-20" style={{ color: currentTheme.gutterText }}>
                {sharedCode.split('\n').map((_, i) => <div key={i} className="leading-relaxed">{i + 1}</div>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeAssistant;
