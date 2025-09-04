import ConversationContainer from './components/ConversationContainer'

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 背景装饰 */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full opacity-10 blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full opacity-10 blur-3xl"></div>
      </div>
      
      {/* 主内容 */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-2 sm:p-4">
        <div className="w-full max-w-6xl h-[95vh] sm:h-[90vh] bg-white/80 backdrop-blur-sm rounded-none sm:rounded-2xl shadow-none sm:shadow-2xl border-0 sm:border border-white/20">
          <ConversationContainer />
        </div>
      </div>
    </div>
  )
}

export default App
