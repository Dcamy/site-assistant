/// <reference path="../types/react-shim.d.ts" />
import React, { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react';
import type { ChatSession } from '@google/generative-ai';
import type { AssistantAdapters, ChatMessage, SiteIndex } from '../types';
import { defaultSiteSearch } from '../utils/siteSearch';
import { createChatSessionStandalone } from '../services/geminiService';

interface Ctx {
  messages: ChatMessage[];
  sendMessage: (message: string) => void;
  isLoading: boolean;
  isOpen: boolean;
  toggleChat: () => void;
  clearChat: () => void;
}

const AssistantContext = createContext<Ctx | undefined>(undefined);

export const AssistantProvider: React.FC<React.PropsWithChildren<AssistantAdapters>> = ({
  children,
  getSiteIndex,
  siteSearch,
  navigate,
  getPageContent,
  modelConfig,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const chatRef = useRef<ChatSession | null>(null);
  const indexRef = useRef<SiteIndex | null>(null);
  const memoryKeyRef = useRef<string>('site-assistant-memories');

  const historyForModel = useCallback((msgs: ChatMessage[]): ChatMessage[] => {
    const firstUserIndex = msgs.findIndex((m: any) => m?.role === 'user');
    return firstUserIndex >= 0 ? msgs.slice(firstUserIndex) : [];
  }, []);

  const loadMemories = useCallback((): Array<{ text: string; ts: number }> => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(memoryKeyRef.current) : null;
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(m => typeof m?.text === 'string' && typeof m?.ts === 'number');
      return [];
    } catch {
      return [];
    }
  }, []);

  const addMemory = useCallback((text: string) => {
    const current = loadMemories();
    const next = [...current, { text, ts: Date.now() }].slice(-50);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(memoryKeyRef.current, JSON.stringify(next));
      }
    } catch {
      // ignore storage errors
    }
  }, [loadMemories]);

  useEffect(() => {
    const initialMsgs: ChatMessage[] = [
      { role: 'model', parts: [{ text: "Hello! I'm the site assistant. How can I help?" }] } as any,
    ];
    setMessages(initialMsgs);
    try {
      // Do NOT pass greeting to model; Gemini expects first history item to be 'user'
      chatRef.current = createChatSessionStandalone([], modelConfig);
    } catch (err: any) {
      const msg = typeof err?.message === 'string' && err.message
        ? `Model init failed: ${err.message}`
        : 'Model init failed.';
      const hint = typeof window !== 'undefined'
        ? `${msg} If this mentions the API key, set VITE_GEMINI_API_KEY in demo/.env or pass modelConfig.apiKey.`
        : msg;
      setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: hint }] } as any]);
      chatRef.current = null;
    }
  }, [modelConfig]);

  const toggleChat = useCallback(() => setIsOpen((p: boolean) => !p), []);

  const clearChat = useCallback(() => {
    const welcome: ChatMessage = { role: 'model', parts: [{ text: "Hello! I'm the site assistant. How can I help?" }] } as any;
    setMessages([welcome]);
    try {
      // Start fresh; keep greeting only in UI
      chatRef.current = createChatSessionStandalone([], modelConfig);
    } catch (err: any) {
      const msg = typeof err?.message === 'string' && err.message
        ? `Model init failed: ${err.message}`
        : 'Model init failed.';
      const hint = typeof window !== 'undefined'
        ? `${msg} If this mentions the API key, set VITE_GEMINI_API_KEY in demo/.env or pass modelConfig.apiKey.`
        : msg;
      setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: hint }] } as any]);
      chatRef.current = null;
    }
  }, [modelConfig]);

  const sendMessage = useCallback(async (message: string) => {
    if (!chatRef.current) {
      try {
        chatRef.current = createChatSessionStandalone(historyForModel(messages) as any, modelConfig);
      } catch (err: any) {
        const msg = 'Model not initialized. Ensure API key is set.';
        setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: msg }] } as any]);
        setIsLoading(false);
        return;
      }
    }
    setIsLoading(true);
    const userMsg: ChatMessage = { role: 'user', parts: [{ text: message }] } as any;
    setMessages((prev: ChatMessage[]) => [...prev, userMsg]);

    try {
      if (!indexRef.current) {
        indexRef.current = getSiteIndex ? await Promise.resolve(getSiteIndex()) : { chunks: [], posts: [] };
      }

      const pageText = (getPageContent ? getPageContent() : (document.querySelector('main')?.textContent || ''))
        .slice(0, 4000);
      const memories = loadMemories().slice(-10).map((m: { text: string; ts: number }) => `- ${m.text}`).join('\n');
      const memoryBlock = memories ? `\nMEMORIES (last ${Math.min(10, loadMemories().length)}):\n${memories}` : '';
      const contextPrompt = `CONTEXT: ${pageText}${memoryBlock}`;

      const response = await chatRef.current.sendMessage(contextPrompt + "\n\nUSER: " + message);

      // Handle potential tool call
      const callsFromMethod = (response as any)?.response?.functionCalls?.() || [];
      const parts = (response as any)?.response?.candidates?.[0]?.content?.parts || [];
      const fcPart = callsFromMethod[0] || parts.find((p: any) => p?.functionCall)?.functionCall;
      if (fcPart) {
        const { name, args } = fcPart;
        if (name === 'navigate_to_page' && args?.path && navigate) {
          navigate(String(args.path));
          const fr = await chatRef.current.sendMessage([{ functionResponse: { name: 'navigate_to_page', response: { success: true } } }] as any);
          const merged = [
            (response as any)?.response?.text?.(),
            (fr as any)?.response?.text?.(),
          ].filter(Boolean).join(' ');
          if (merged) setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: merged }] } as any]);
          setIsLoading(false);
          return;
        }
        if (name === 'site_search' && indexRef.current) {
          const hits = (siteSearch || defaultSiteSearch)(indexRef.current, String(args?.query || message), Number(args?.limit ?? 10));
          const fr = await chatRef.current.sendMessage([{ functionResponse: { name: 'site_search', response: { success: true, hits } } }] as any);
          const merged = [
            (response as any)?.response?.text?.(),
            (fr as any)?.response?.text?.(),
          ].filter(Boolean).join(' ');
          if (merged) setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: merged }] } as any]);
          setIsLoading(false);
          return;
        }
        if (name === 'add_memory' && args?.text) {
          addMemory(String(args.text));
          const fr = await chatRef.current.sendMessage([{ functionResponse: { name: 'add_memory', response: { success: true } } }] as any);
          const merged = [
            (response as any)?.response?.text?.(),
            (fr as any)?.response?.text?.(),
          ].filter(Boolean).join(' ');
          if (merged) setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: merged || 'Saved that to memory.' }] } as any]);
          setIsLoading(false);
          return;
        }
      }

      const maybeText = (response as any)?.response?.text?.();
      if (maybeText) {
        setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: maybeText }] } as any]);
      }
    } catch (e) {
      setMessages((prev: ChatMessage[]) => [...prev, { role: 'model', parts: [{ text: 'Sorry, something went wrong.' }] } as any]);
    } finally {
      setIsLoading(false);
    }
  }, [getSiteIndex, getPageContent, siteSearch, navigate, modelConfig]);

  return (
    <AssistantContext.Provider value={{ messages, sendMessage, isLoading, isOpen, toggleChat, clearChat }}>
      {children}
    </AssistantContext.Provider>
  );
};

export const useAssistant = (): Ctx => {
  const ctx = useContext(AssistantContext);
  if (!ctx) throw new Error('useAssistant must be used within AssistantProvider');
  return ctx;
};


