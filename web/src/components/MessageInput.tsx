import { useState, useRef, type FormEvent } from 'react';
import { Button, Icon, LoadingSpinner } from './ui';

interface MessageInputProps {
  onSendMessage: (content: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function MessageInput({ 
  onSendMessage, 
  disabled = false, 
  placeholder = "输入您的问题..." 
}: MessageInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const content = input.trim();
    if (!content || disabled) return;
    
    onSendMessage(content);
    setInput('');
    
    // 重置textarea高度
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as FormEvent);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    
    // 自动调整textarea高度
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="relative flex items-center space-x-2 sm:space-x-4">
        {/* 输入框容器 */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className={`
              w-full px-3 py-2 sm:px-4 sm:py-3 pr-10 sm:pr-12 
              bg-white border border-gray-300 rounded-xl sm:rounded-2xl 
              resize-none transition-all duration-200
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              disabled:bg-gray-100 disabled:cursor-not-allowed
              placeholder:text-gray-400
              text-gray-900 leading-relaxed text-sm sm:text-base
              shadow-sm hover:shadow-md focus:shadow-lg
              min-h-[40px] sm:min-h-[48px] max-h-[100px] sm:max-h-[120px]
            `}
          />
          
          {/* 字符计数器 - 桌面端显示 */}
          {input.length > 0 && (
            <div className="absolute bottom-2 right-12 sm:right-16 text-xs text-gray-400 hidden sm:block">
              {input.length}
            </div>
          )}
        </div>

        {/* 发送按钮 */}
        <Button
          type="submit"
          disabled={disabled || !input.trim()}
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl shadow-lg transform hover:scale-105 active:scale-95 focus:ring-4 focus:ring-blue-200 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:from-gray-300 disabled:to-gray-300"
        >
          {disabled ? (
            <LoadingSpinner size="sm" className="text-gray-500" />
          ) : (
            <Icon name="send" size="lg" />
          )}
        </Button>
      </div>

      {/* 提示文本 */}
      <div className="flex items-center justify-between mt-2 px-1 sm:px-2">
        <div className="flex items-center space-x-2 sm:space-x-4 text-xs text-gray-500">
          <span className="hidden sm:inline">按 Enter 发送，Shift + Enter 换行</span>
          <span className="sm:hidden">长按发送按钮</span>
          {input.length > 0 && (
            <span className="sm:hidden text-gray-400">{input.length} 字符</span>
          )}
        </div>
        
        {/* 快捷操作 */}
        <div className="flex items-center space-x-2">
          {input.trim() && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setInput('')}
              className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 h-auto"
            >
              清空
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
