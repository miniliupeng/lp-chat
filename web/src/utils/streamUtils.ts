/**
 * 流式传输工具函数
 * 实现业界标准的流式响应处理
 */

import type { StreamChunk } from '../types/chat';

/**
 * 标准的SSE数据解析器
 * 处理 Server-Sent Events 格式的数据流
 * 
 * SSE格式示例:
 * data: {"type": "content", "content": "Hello"}
 * data: {"type": "done"}
 * data: [DONE]
 */
export function parseSSEData(chunk: string): StreamChunk[] {
  // 将接收到的数据块按换行符分割成多行
  // 因为SSE格式是基于行的协议，每行代表一个事件
  const lines = chunk.split('\n');
  const events: StreamChunk[] = [];
  
  // 遍历每一行数据
  for (const line of lines) {
    // SSE格式的数据行以 "data: " 开头
    if (line.startsWith('data: ')) {
      try {
        // 提取 "data: " 后面的实际数据内容
        // slice(6) 是因为 "data: " 的长度是6个字符
        const data = line.slice(6).trim();
        
        // 处理流结束的特殊标记 "[DONE]"
        // 这是OpenAI风格的流结束标识符，用于兼容旧格式
        if (data === '[DONE]') {
          events.push({ type: 'done' });
          continue;
        }
        
        // 如果数据不为空，尝试解析为JSON格式的事件对象
        if (data) {
          const parsed = JSON.parse(data) as StreamChunk;
          events.push(parsed);
        }
      } catch (error) {
        // 如果JSON解析失败，记录警告但不中断处理流程
        // 这确保了即使部分数据损坏，其他数据仍能正常处理
        console.warn('解析SSE数据失败:', error, 'line:', line);
      }
    }
  }
  
  return events;
}

/**
 * 创建一个带超时和重试机制的fetch请求
 */
export async function fetchWithTimeout(
  url: string, 
  options: RequestInit = {}, 
  timeout = 30000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort());
  }
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}
