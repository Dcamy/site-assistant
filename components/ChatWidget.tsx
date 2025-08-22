import React, { useEffect, useRef, useState } from 'react';
import { useAssistant } from '../hooks/useAssistant';

const ChatWidget: React.FC = () => {
  const { messages, sendMessage, isLoading, isOpen, toggleChat, clearChat } = useAssistant();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isLoading]);

  return (
    <>
      <div
        className="fixed bottom-6 right-6 z-50"
        style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 2147483647 }}
      >
        <button
          onClick={toggleChat}
          className="bg-db-accent hover:bg-db-accent-hover text-white w-16 h-16 rounded-full flex items-center justify-center shadow-lg transform hover:scale-110 transition-transform duration-300"
          aria-label="Toggle Chat"
          style={{
            width: 64,
            height: 64,
            borderRadius: 9999,
            background: '#2563eb',
            color: '#fff',
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
          }}
        >
          {isOpen ? '×' : 'AI'}
        </button>
      </div>
      {isOpen && (
        <div
          className="fixed bottom-24 right-6 w-full max-w-sm h-[70vh] max-h-[600px] bg-db-dark-2 rounded-lg shadow-2xl flex flex-col z-50 animate-slide-in-up"
          style={{
            position: 'fixed',
            right: 24,
            bottom: 96,
            width: 'min(100vw - 48px, 380px)',
            height: '70vh',
            maxHeight: 600,
            background: '#1f2937',
            color: '#e5e7eb',
            borderRadius: 12,
            boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 2147483647,
          }}
        >
          <header
            className="p-4 bg-gray-800 rounded-t-lg flex justify-between items-center border-b border-gray-700"
            style={{ padding: 16, background: '#111827', borderTopLeftRadius: 12, borderTopRightRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #374151' }}
          >
            <h3 className="text-lg font-semibold text-db-light" style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>AI Assistant</h3>
            <div className="flex items-center gap-2" style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => { if (confirm('Clear chat?')) clearChat(); }} className="text-db-gray hover:text-white text-sm" style={{ color: '#9ca3af' }}>Clear</button>
              <button onClick={toggleChat} className="text-db-gray hover:text-white text-xl" style={{ color: '#9ca3af', fontSize: 18 }}>×</button>
            </div>
          </header>
          <div className="flex-1 p-4 overflow-y-auto space-y-4" style={{ flex: 1, padding: 16, overflowY: 'auto' }}>
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div
                  className={`max-w-xs md:max-w-sm px-4 py-2 rounded-lg ${m.role === 'user' ? 'bg-db-accent text-white' : 'bg-gray-700 text-db-light'}`}
                  style={{
                    maxWidth: 300,
                    padding: '8px 12px',
                    borderRadius: 10,
                    background: m.role === 'user' ? '#2563eb' : '#374151',
                    color: '#e5e7eb'
                  }}
                >
                  {m.parts.map((p: any, j: number) => 'text' in p ? <p key={j} style={{ margin: 0 }}>{p.text}</p> : null)}
                </div>
              </div>
            ))}
            {isLoading && <div className="text-db-gray text-sm" style={{ color: '#9ca3af', fontSize: 12 }}>Thinking…</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (input.trim() && !isLoading) { sendMessage(input.trim()); setInput(''); } }} className="p-4 border-t border-gray-700" style={{ padding: 16, borderTop: '1px solid #374151' }}>
            <div className="flex items-center bg-gray-700 rounded-lg" style={{ display: 'flex', alignItems: 'center', background: '#374151', borderRadius: 10 }}>
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask me anything…" className="w-full bg-transparent p-3 text-db-light placeholder-db-gray focus:outline-none" style={{ flex: 1, background: 'transparent', border: 0, outline: 'none', padding: 12, color: '#e5e7eb' }} />
              <button type="submit" disabled={isLoading || !input.trim()} className="p-3 text-db-accent hover:text-db-accent-hover disabled:text-db-gray disabled:cursor-not-allowed" style={{ padding: 12, color: '#93c5fd', opacity: isLoading || !input.trim() ? 0.5 : 1 }}>Send</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatWidget;


