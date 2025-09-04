import { useState, useRef } from 'react';
import type { Message, ConversationState } from '../types/chat';
import { parseSSEData, fetchWithTimeout } from '../utils/streamUtils';

interface UseChatOptions {
  apiEndpoint?: string;
}

export function useChat({ apiEndpoint = 'http://localhost:3001/api/chat' }: UseChatOptions = {}) {
  const [state, setState] = useState<ConversationState>({
    messages: [],
    isLoading: false,
    error: null
  });
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // 生成消息ID
  const generateMessageId = () => 
    `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // 更新消息内容
  const updateMessage = (messageId: string, newContent: string) => {
    setState(prev => ({
      ...prev,
      messages: prev.messages.map(msg =>
        msg.id === messageId
          ? { ...msg, content: newContent }
          : msg
      )
    }));
  };

  // 处理流式响应
  const processStreamResponse = async (
    response: Response, 
    assistantMessageId: string
  ): Promise<void> => {
    if (!response.body) {
      throw new Error('响应体为空');
    }

    // 获取响应流的读取器，用于逐块读取数据
    const reader = response.body.getReader();
    // 创建文本解码器，将二进制数据解码为UTF-8字符串
    const decoder = new TextDecoder('utf-8');
    
    // buffer: 用于存储不完整的数据行，因为网络传输可能会分块到达
    // 例如: 一个完整的SSE行可能被分成两个网络包传输
    let buffer = '';
    
    // fullContent: 累积所有接收到的内容，用于构建完整的AI回复
    let fullContent = '';

    try {
      // 持续读取流数据，直到流结束
      while (true) {
        // 读取一个数据块 (Uint8Array格式的二进制数据)
        const { value, done } = await reader.read();
        
        // 如果流已结束，退出循环
        if (done) break;
        
        // 将二进制数据解码为字符串
        // { stream: true } 确保多字节字符不会被截断
        const chunk = decoder.decode(value, { stream: true });
        
        // 将新数据块添加到缓冲区
        // 这里可能包含完整的行，也可能包含不完整的行
        buffer += chunk;

        // 解析缓冲区中的SSE数据，提取所有完整的事件
        const events = parseSSEData(buffer);
        
        // 处理每个解析出的事件
        for (const event of events) {
          if (event.type === 'start') {
            // 流开始信号 - 表示AI开始生成回复
            // 通常用于初始化状态或显示"正在思考"的指示器
          } else if (event.type === 'content' && event.content) {
            // 内容事件 - 包含AI生成的文本片段
            // 将新内容追加到完整内容中
            fullContent += event.content;
            // 立即更新UI显示，实现打字机效果
            updateMessage(assistantMessageId, fullContent);
          } else if (event.type === 'done') {
            // 完成事件 - 表示AI回复生成完毕
            setState(prev => ({
              ...prev,
              messages: prev.messages.map(msg =>
                msg.id === assistantMessageId
                  ? { ...msg, status: 'completed' }
                  : msg
              ),
              isLoading: false
            }));
            return; // 结束处理
          } else if (event.type === 'error') {
            // 错误事件 - 服务器报告错误
            throw new Error(event.error || '服务器返回错误');
          }
        }
        
        // 缓冲区管理：保留最后一行（可能不完整）
        // 例如: buffer = "line1\nline2\npartial"
        // 处理完 line1 和 line2 后，保留 "partial" 等待下一个数据块
        const lines = buffer.split('\n');
        buffer = lines[lines.length - 1] || '';
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        setState(prev => ({
          ...prev,
          messages: prev.messages.map(msg =>
            msg.id === assistantMessageId
              ? { ...msg, status: 'cancelled', content: fullContent || '对话已被中断' }
              : msg
          ),
          isLoading: false
        }));
      } else {
        throw error;
      }
    } finally {
      reader.releaseLock();
    }
  };

  // 发送消息
  const sendMessage = async (content: string) => {
    const userMessageId = generateMessageId();
    const assistantMessageId = generateMessageId();

    const userMessage: Message = {
      id: userMessageId,
      role: 'user',
      content,
      status: 'sent',
      timestamp: Date.now()
    };

    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      status: 'receiving',
      timestamp: Date.now()
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage, assistantMessage],
      isLoading: true,
      error: null
    }));

    abortControllerRef.current = new AbortController();

    try {
      const requestBody = {
        messages: [...state.messages, userMessage].map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        stream: true
      };

      const response = await fetchWithTimeout(apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: abortControllerRef.current.signal
      }, 60000);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      await processStreamResponse(response, assistantMessageId);

    } catch (error) {
      console.error('发送消息失败:', error);
      
      let errorMessage = '发送失败，请重试';
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          return;
        }
        errorMessage = error.message;
      }

      setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg =>
          msg.id === assistantMessageId
            ? { ...msg, status: 'error', content: errorMessage }
            : msg
        ),
        isLoading: false,
        error: errorMessage
      }));
    }
  };

  // 停止当前对话
  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  // 清空对话
  const clearConversation = () => {
    stopGeneration();
    setState({
      messages: [],
      isLoading: false,
      error: null
    });
  };

  return {
    ...state,
    sendMessage,
    stopGeneration,
    clearConversation
  };
}
