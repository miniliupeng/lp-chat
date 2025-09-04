import { useChat } from '../hooks';
import { Button, Icon } from './ui';
import MessageList from './MessageList';
import MessageInput from './MessageInput';

interface ConversationContainerProps {
  apiEndpoint?: string;
}

export default function ConversationContainer({ 
  apiEndpoint = 'http://localhost:3001/api/chat' 
}: ConversationContainerProps) {
  const { 
    messages, 
    isLoading, 
    error, 
    sendMessage, 
    stopGeneration, 
    clearConversation 
  } = useChat({ apiEndpoint });

  return (
    <div className="flex flex-col h-full rounded-none sm:rounded-2xl overflow-hidden">
      {/* 顶部导航栏 */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
            <Icon name="chat" size="lg" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold truncate">AI智能助手</h1>
            <p className="text-blue-100 text-xs sm:text-sm truncate hidden sm:block">随时为您提供帮助</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
          {isLoading && (
            <Button 
              variant="danger"
              size="sm"
              onClick={stopGeneration}
              className="space-x-1 sm:space-x-2"
            >
              <Icon name="stop" size="sm" />
              <span className="text-xs sm:text-sm hidden sm:inline">停止</span>
            </Button>
          )}
          <Button 
            variant="ghost"
            size="sm"
            onClick={clearConversation}
            disabled={isLoading}
            className="space-x-1 sm:space-x-2"
          >
            <Icon name="clear" size="sm" />
            <span className="text-xs sm:text-sm hidden sm:inline">清空</span>
          </Button>
        </div>
      </div>
      
      {/* 消息列表区域 */}
      <div className="flex-1 overflow-hidden">
        <MessageList 
          messages={messages}
          isLoading={isLoading}
        />
      </div>
      
      {/* 输入区域 */}
      <div className="border-t border-gray-200 bg-gray-50/50 p-3 sm:p-4">
        <MessageInput 
          onSendMessage={sendMessage}
          disabled={isLoading}
        />
      </div>
      
      {/* 错误提示 */}
      {error && (
        <div className="fixed top-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg z-50 animate-slide-up">
          <div className="flex items-center space-x-2">
            <Icon name="error" size="lg" className="flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}
    </div>
  );
}
