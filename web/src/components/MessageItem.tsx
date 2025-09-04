import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import type { Message } from '../types/chat';
import { Icon, LoadingSpinner } from './ui';

interface MessageItemProps {
  message: Message;
}

export default function MessageItem({ message }: MessageItemProps) {
  const isUser = message.role === 'user';
  const isStreaming = message.status === 'receiving';
  const hasError = message.status === 'error';

  // 自定义代码块渲染组件
  const CodeBlock = ({ inline, className, children, ...props }: React.HTMLAttributes<HTMLElement> & {
    inline?: boolean;
  }) => {
    const match = /language-(\w+)/.exec(className || '');
    const language = match ? match[1] : '';
    
    return !inline && language ? (
      <div style={{ margin: 0, borderRadius: '6px', overflow: 'hidden' }}>
        <SyntaxHighlighter
          style={oneDark as { [key: string]: React.CSSProperties }}
          language={language}
          PreTag="div"
        >
          {String(children).replace(/\n$/, '')}
        </SyntaxHighlighter>
      </div>
    ) : (
      <code className="inline-code" {...props}>
        {children}
      </code>
    );
  };

  // 自定义组件映射
  const components = {
    code: CodeBlock,
    // 自定义链接组件，防止页面跳转
    a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
      <a 
        {...props}
        target="_blank" 
        rel="noopener noreferrer" 
        className="message-link"
      >
        {props.children}
      </a>
    ),
    // 自定义表格样式
    table: (props: React.TableHTMLAttributes<HTMLTableElement>) => (
      <div className="table-wrapper">
        <table className="message-table" {...props}>
          {props.children}
        </table>
      </div>
    )
  };

  // 状态指示器
  const renderStatusIndicator = () => {
    if (isUser) {
      return (
        <div className="absolute -bottom-1 -right-1">
          {message.status === 'sending' && (
            <div className="flex items-center space-x-1 text-xs text-white/70">
              <LoadingSpinner size="sm" className="text-white/70" />
              <span>发送中</span>
            </div>
          )}
          {message.status === 'sent' && (
            <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
              <Icon name="bot" size="sm" className="w-2.5 h-2.5 text-white" />
            </div>
          )}
          {message.status === 'error' && (
            <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
              <Icon name="error" size="sm" className="w-2.5 h-2.5 text-white" />
            </div>
          )}
        </div>
      );
    }
    
    if (isStreaming) {
      return (
        <div className="flex items-center space-x-1 mt-2">
          <div className="flex space-x-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"
                style={{
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: '1s'
                }}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500 ml-2">正在输入...</span>
        </div>
      );
    }
    
    return null;
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group`}>
      <div className={`flex max-w-[95%] sm:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start space-x-2 sm:space-x-3 ${isUser ? 'space-x-reverse' : ''}`}>
        {/* 头像 */}
        <div className="flex-shrink-0">
          {isUser ? (
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md">
              <Icon name="user" size="sm" className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
            </div>
          ) : (
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-md">
              <Icon name="bot" size="sm" className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
            </div>
          )}
        </div>

        {/* 消息内容 */}
        <div className="flex flex-col min-w-0">
          {/* 消息头部信息 */}
          <div className={`flex items-center space-x-2 mb-1 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <span className="text-xs font-medium text-gray-600">
              {isUser ? '你' : 'AI助手'}
            </span>
            <span className="text-xs text-gray-400">
              {formatTime(message.timestamp)}
            </span>
          </div>

          {/* 消息气泡 */}
          <div 
            className={`
              relative px-3 py-2 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl shadow-sm transition-all duration-200 group-hover:shadow-md
              ${isUser 
                ? 'bg-gradient-to-br from-blue-500 to-purple-600 text-white' 
                : hasError 
                  ? 'bg-red-50 border border-red-200 text-red-800' 
                  : 'bg-white border border-gray-200 text-gray-800'
              }
              ${isUser ? 'rounded-br-sm' : 'rounded-bl-sm'}
            `}
          >
            {isUser ? (
              // 用户消息
              <div className="prose prose-sm max-w-none text-white">
                {message.content.split('\n').map((line, index) => (
                  <div key={index} className="leading-relaxed">
                    {line || '\u00A0'}
                  </div>
                ))}
              </div>
            ) : (
              // AI消息 - Markdown渲染
              <div className="prose prose-sm max-w-none prose-gray text-gray-800">
                <ReactMarkdown
                  components={components}
                  rehypePlugins={[rehypeRaw, rehypeSanitize]}
                  skipHtml={false}
                >
                  {message.content || ''}
                </ReactMarkdown>
              </div>
            )}

            {/* 状态指示器 */}
            {renderStatusIndicator()}
          </div>

          {/* 错误提示 */}
          {hasError && (
            <div className="mt-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <Icon name="error" className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span className="text-sm text-red-700">消息发送失败，请重试</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
