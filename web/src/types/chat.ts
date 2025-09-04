// 消息类型定义
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status: 'sending' | 'sent' | 'receiving' | 'completed' | 'error' | 'cancelled';
  timestamp: number;
}

// 对话状态
export interface ConversationState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

// API响应类型
export interface ChatResponse {
  success: boolean;
  data?: any;
  error?: string;
}

// 流式响应数据结构
export interface StreamChunk {
  type: 'start' | 'content' | 'error' | 'done';
  content?: string;
  error?: string;
  index?: number;
  total?: number;
}
