const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件配置
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'], // Vite和React默认端口
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 健康检查接口
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 流式对话API接口
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, stream = true } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: '无效的消息格式' });
    }

    // 获取用户的最新消息
    const userMessage = messages[messages.length - 1];
    if (!userMessage || userMessage.role !== 'user') {
      return res.status(400).json({ error: '缺少用户消息' });
    }



    if (!stream) {
      // 非流式响应
      const response = await generateMockResponse(userMessage.content);
      return res.json({
        success: true,
        message: {
          role: 'assistant',
          content: response
        }
      });
    }

    // 设置标准SSE响应头
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': req.headers.origin || '*',
      'Access-Control-Allow-Credentials': 'true',
      'X-Accel-Buffering': 'no' // 禁用Nginx缓冲
    });

    // 开始流式响应
    await streamMockResponse(userMessage.content, res);
    
  } catch (error) {
    console.error('对话处理错误:', error);
    
    if (!res.headersSent) {
      res.status(500).json({ error: '服务器内部错误' });
    } else {
      // 如果已经开始流式响应，发送错误信息
      res.write(`data: ${JSON.stringify({ type: 'error', error: '服务器内部错误' })}\n\n`);
      res.end();
    }
  }
});

// 生成模拟AI响应（非流式）
async function generateMockResponse(userInput) {
  // 模拟思考时间
  await sleep(1000);
  
  return generateContextualResponse(userInput);
}

// 流式模拟AI响应 - 业界标准实现
async function streamMockResponse(userInput, res) {
  const response = generateContextualResponse(userInput);
  
  try {
    // 发送初始心跳，确保连接建立
    res.write(`data: ${JSON.stringify({ type: 'start' })}\n\n`);
    
    // 按词组分割响应，而不是字符
    const chunks = response;
    // const chunks = splitIntoChunks(response);
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // 检查客户端是否断开连接
      if (res.destroyed) {
        console.log('客户端已断开连接');
        return;
      }
      
      // 发送数据块
      const data = {
        type: 'content',
        content: chunk,
        index: i,
        total: chunks.length
      };
      
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      
      // 优化的延迟策略：短词组用短延迟，长词组用长延迟
      const delay = Math.min(chunk.length * 8 + Math.random() * 30, 150);
      await sleep(delay);
    }
    
    // 发送结束信号
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
    
  } catch (error) {
    console.error('流式响应错误:', error);
    if (!res.destroyed) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: '响应流中断' })}\n\n`);
      res.end();
    }
  }
}

 
function splitIntoChunks(text) {
  return text.split('\n');
}

// 判断是否应该分块
function shouldBreakChunk(chunk, lastChar) {
  // 块太长时强制分割
  if (chunk.length > 80) return true;
  
  // 在句子结束处分割
  if (/[.!?。！？]/.test(lastChar) && chunk.length > 20) return true;
  
  // 在段落结束处分割
  if (lastChar === '\n' && chunk.includes('\n\n')) return true;
  
  // 在列表项结束处分割
  if (lastChar === '\n' && /^[-*+]\s/.test(chunk.trim())) return true;
  
  return false;
}

// 生成上下文相关的模拟响应
function generateContextualResponse(userInput) {
  const input = userInput.toLowerCase();
  
  // 编程相关问题
  if (input.includes('代码') || input.includes('编程') || input.includes('javascript') || input.includes('react')) {
    return `好的！关于编程问题，我来帮您分析一下：

\`\`\`javascript
// 这是一个React组件示例
function ExampleComponent() {
  const [count, setCount] = useState(0);
  
  return (
    <div>
      <h1>计数器: {count}</h1>
      <button onClick={() => setCount(count + 1)}>
        点击增加
      </button>
    </div>
  );
}
\`\`\`

这个例子展示了React中状态管理的基本用法。如果您有具体的编程问题，请随时告诉我！`;
  }
  
  // 技术架构问题
  if (input.includes('架构') || input.includes('设计') || input.includes('系统')) {
    return `关于系统架构设计，我建议从以下几个方面考虑：

## 1. 前端架构
- **组件化设计**：采用React的组件化思想，将UI拆分为可复用的组件
- **状态管理**：使用useState、useContext或Redux等管理应用状态
- **路由管理**：使用React Router进行页面路由

## 2. 后端架构
- **API设计**：RESTful API设计原则
- **数据层**：数据库选择和ORM框架
- **中间件**：身份验证、日志记录、错误处理

## 3. 部署架构
- **容器化**：使用Docker进行应用容器化
- **负载均衡**：Nginx或其他负载均衡器
- **监控**：应用性能监控和日志收集

您具体想了解哪个方面的架构设计呢？`;
  }
  
  // 流式响应相关
  if (input.includes('流式') || input.includes('stream') || input.includes('打字机')) {
    return `流式响应是一种很棒的用户体验优化技术！让我详细解释一下实现原理：

### 核心原理
1. **Server-Sent Events (SSE)**：服务端通过HTTP连接持续推送数据
2. **ReadableStream API**：前端使用Stream API处理数据流
3. **分片传输**：将完整响应分解为小的数据块逐步传输

### 关键技术点
- \`Transfer-Encoding: chunked\`：启用分块传输编码
- \`data: {JSON}\n\n\`：SSE标准数据格式
- **批量更新**：使用requestAnimationFrame优化渲染性能
- **错误处理**：AbortController实现中断控制

### 用户体验优势
✓ **即时反馈**：用户立即看到响应开始
✓ **减少等待焦虑**：打字机效果让等待变得有趣
✓ **可中断性**：用户可以随时停止生成

这种技术特别适合AI对话、代码生成等场景。您想了解实现的具体细节吗？`;
  }
  
  // 默认响应
  const responses = [
    `您好！我是AI助手，很高兴为您服务。您提到了"${userInput}"，这是一个很有趣的话题。

我可以帮您：
- 解答技术问题
- 分析代码逻辑  
- 讨论架构设计
- 提供学习建议

请告诉我您具体想了解什么，我会尽力为您提供详细的解答！`,

    `感谢您的提问："${userInput}"。作为AI助手，我很乐意与您探讨这个话题。

让我从几个角度来分析：

**📋 问题理解**
您的问题涉及了一个重要的概念，我需要为您详细解释。

**💡 解决思路**  
基于我的理解，我建议我们可以这样来思考这个问题...

**🚀 实际应用**
在实际项目中，这类问题通常有多种解决方案。

您希望我重点讲解哪个方面呢？`,

    `好问题！关于"${userInput}"这个话题，让我为您提供一个全面的分析。

## 背景介绍
这是一个在现代软件开发中经常遇到的问题。

## 核心要点
1. **理论基础** - 我们首先需要理解基本概念
2. **实践方法** - 然后学习如何在项目中应用
3. **最佳实践** - 最后掌握业界推荐的做法

## 示例演示
让我通过一个具体的例子来说明...

您对哪个部分最感兴趣？我可以深入展开讲解。`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)];
}

// 工具函数：延迟执行
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('服务器错误:', error);
  res.status(500).json({ error: '服务器内部错误' });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 服务器已启动在端口 ${PORT}`);
  console.log(`📋 健康检查: http://localhost:${PORT}/health`);
  console.log(`💬 对话接口: http://localhost:${PORT}/api/chat`);
  console.log(`⏰ 启动时间: ${new Date().toLocaleString()}`);
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('🛑 收到SIGTERM信号，正在关闭服务器...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 收到SIGINT信号，正在关闭服务器...');
  process.exit(0);
});
