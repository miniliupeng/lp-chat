import { useState } from 'react';
import type { Message } from '../types/chat';
import { useAutoScroll } from '../hooks';
import { Button, Icon, LoadingSpinner } from './ui';
import MessageItem from './MessageItem';

interface MessageListProps {
  messages: Message[];
  isLoading?: boolean;
}

export default function MessageList({ messages, isLoading = false }: MessageListProps) {
  const [showScrollButton, setShowScrollButton] = useState(false);
  const { containerRef, scrollToBottom, handleScroll, isNearBottom } = useAutoScroll({ 
    dependency: messages 
  });

  // 监听滚动状态，控制滚动按钮显示
  const onScroll = () => {
    handleScroll();
    setShowScrollButton(!isNearBottom());
  };

  return (
    <div className="relative h-full">
      <div 
        ref={containerRef}
        className="h-full overflow-y-auto px-4 py-6 scroll-smooth"
        onScroll={onScroll}
        style={{ 
          scrollbarWidth: 'thin',
          scrollbarColor: '#cbd5e1 transparent'
        }}
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
              <Icon name="chat" className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-700 mb-3">开始新的对话</h3>
            <p className="text-gray-500 max-w-md leading-relaxed">
              向AI助手提问任何问题，我会为您提供详细的解答和帮助
            </p>
            <div className="flex flex-wrap gap-2 mt-8">
              {['编程问题', '技术架构', '代码优化', '学习建议'].map((tag) => (
                <span 
                  key={tag}
                  className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((message, index) => (
              <div
                key={message.id}
                className="message-fade-in"
                style={{
                  animationDelay: `${Math.min(index * 0.1, 1)}s`
                }}
              >
                <MessageItem message={message} />
              </div>
            ))}
            
            {/* 加载指示器 */}
            {isLoading && (
              <div className="flex items-center justify-center py-8 animate-fade-in">
                <div className="bg-white rounded-2xl shadow-md px-6 py-4 flex items-center space-x-3">
                  <LoadingSpinner size="sm" className="text-blue-500" />
                  <span className="text-gray-600 font-medium">AI正在思考...</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* 快速滚动到底部的按钮 */}
      {showScrollButton && (
        <Button
          className="fixed bottom-24 right-8 w-12 h-12 rounded-full shadow-lg transition-all duration-200 hover:scale-110 focus:ring-4 focus:ring-blue-200 z-10"
          onClick={() => {
            setShowScrollButton(false);
            scrollToBottom();
          }}
          title="滚动到底部"
        >
          <Icon name="down" className="w-6 h-6 mx-auto" />
        </Button>
      )}
    </div>
  );
}
