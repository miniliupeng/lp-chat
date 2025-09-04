import { useRef, useEffect } from 'react';

interface UseAutoScrollOptions {
  dependency?: unknown;
  threshold?: number;
}

export function useAutoScroll({ dependency, threshold = 100 }: UseAutoScrollOptions = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isUserScrollingRef = useRef(false);

  // 滚动到底部
  const scrollToBottom = (smooth = true) => {
    if (!containerRef.current) return;
    
    containerRef.current.scrollTo({
      top: containerRef.current.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto'
    });
    isUserScrollingRef.current = false;
  };

  // 检查是否在底部附近
  const isNearBottom = () => {
    if (!containerRef.current) return false;
    
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    return scrollHeight - scrollTop - clientHeight <= threshold;
  };

  // 处理滚动事件
  const handleScroll = () => {
    if (!isNearBottom()) {
      isUserScrollingRef.current = true;
    } else {
      isUserScrollingRef.current = false;
    }
  };

  // 当依赖项变化时自动滚动（如新消息）
  useEffect(() => {
    if (!isUserScrollingRef.current) {
      requestAnimationFrame(() => scrollToBottom());
    }
  }, [dependency]);

  // 初始化时滚动到底部
  useEffect(() => {
    scrollToBottom(false);
  }, []);

  return {
    containerRef,
    scrollToBottom,
    isNearBottom,
    handleScroll,
    showScrollButton: isUserScrollingRef.current
  };
}
