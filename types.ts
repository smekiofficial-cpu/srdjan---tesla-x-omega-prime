
export enum AgentMode {
  VOICE = 'VOICE',
  CODE = 'CODE',
  VIDEO = 'VIDEO',
  INSTALL = 'INSTALL',
  YOUTUBE = 'YOUTUBE',
  MEETING = 'MEETING',
  BROWSER = 'BROWSER',
  EXTENSION = 'EXTENSION',
  HARDWARE = 'HARDWARE'
}

export enum AvatarShape {
  HUMAN = 'HUMAN',
  ROBOT = 'ROBOT'
}

export interface Perception {
  id: string;
  label: string;
  confidence: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  code?: string;
  timestamp: number;
  sources?: { uri: string; title: string }[];
}

export interface VideoGenerationState {
  status: 'idle' | 'generating' | 'completed' | 'error';
  url?: string;
  error?: string;
  progressMessage?: string;
}

export interface TerminalLog {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'command';
  message: string;
  timestamp: number;
}
