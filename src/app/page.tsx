'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { v4 as uuidv4 } from 'uuid';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { EmptyChatIcon, LoadingDots, SendIcon } from './Icons';
import type { ModelOption } from './types/chat';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

async function getModels(): Promise<ModelOption[]> {
  const response = await fetch('/api/models');
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to load models');
  }
  if (!data.configured) {
    throw new Error('Please configure AI_GATEWAY_BASE_URL and AI_GATEWAY_API_KEY.');
  }
  return data.models;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [availableModels, setAvailableModels] = useState<ModelOption[]>([]);
  const [currentModel, setCurrentModel] = useState<ModelOption>();
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [modelError, setModelError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState('');
  const [isModelOpen, setIsModelOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const isInitialized = useRef(false);

  useEffect(() => {
    const initialize = async () => {
      if (isInitialized.current) return;
      isInitialized.current = true;

      try {
        const models = await getModels();
        setAvailableModels(models);
        setCurrentModel(models[0]);
      } catch (error) {
        setModelError(error instanceof Error ? error.message : 'Failed to load models');
      } finally {
        setIsLoadingModels(false);
      }
    };
    initialize();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
        setIsModelOpen(false);
      }
    };
    if (isModelOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isModelOpen]);

  const handleSend = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoadingModels || isLoading) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: trimmedInput,
      timestamp: Date.now(),
    };

    const assistantMessageId = uuidv4();

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          model: currentModel?.id,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to get response';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();

      setMessages((prev) => [
        ...prev,
        { id: assistantMessageId, role: 'assistant', content: '', timestamp: Date.now() },
      ]);

      let done = false;
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId ? { ...msg, content: msg.content + chunk } : msg
            )
          );
        }
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      setMessages((prev) => {
        const existing = prev.find((msg) => msg.id === assistantMessageId);
        if (existing) {
          return prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, content: msg.content || `Something went wrong: ${err.message}` }
              : msg
          );
        }
        return [
          ...prev,
          {
            id: assistantMessageId,
            role: 'assistant' as const,
            content: `Something went wrong: ${err.message}`,
            timestamp: Date.now(),
          },
        ];
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 300)}px`;
  };

  const modelLabel = currentModel?.name ?? (isLoadingModels ? 'Loading models…' : 'Gateway default model');

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-[#0A0A0A]">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-8">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-20">
              <div className="mb-8">
                <EmptyChatIcon className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto" />
              </div>
              <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                Hello, I&apos;m Chatbot
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Start a conversation</p>
            </div>
          ) : (
            <>
              {messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <div key={message.id} className={`flex w-full mb-8 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div className={`flex gap-4 max-w-[80%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div className="flex-shrink-0 pt-1">
                        {isUser ? (
                          <div className="w-8 h-8 rounded-full bg-black dark:bg-white flex items-center justify-center">
                            <svg
                              className="w-4 h-4 text-white dark:text-black"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                              />
                            </svg>
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                            <svg
                              className="w-4 h-4 text-gray-600 dark:text-gray-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                              />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-center text-sm text-gray-900 dark:text-gray-100">
                        {isUser ? (
                          <p className="leading-relaxed whitespace-pre-wrap">{message.content}</p>
                        ) : (
                          <div className="markdown-body prose dark:prose-invert max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {isLoading && <LoadingDots />}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0A0A0A] px-4 py-6">
        <div className="max-w-4xl mx-auto">
          <div className="relative px-6 py-4 rounded-3xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0A0A0A] shadow-sm">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              disabled={isLoading}
              rows={1}
              className="chat-composer-input w-full bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 resize-none disabled:opacity-50 disabled:cursor-not-allowed text-base min-h-[80px] pb-12"
            />
            <div className="flex items-center justify-between mt-2">
              <div className="relative" ref={modelDropdownRef}>
                <button
                  onClick={() => setIsModelOpen(!isModelOpen)}
                  disabled={availableModels.length === 0}
                  className="flex items-center gap-1.5 px-0 py-0 hover:opacity-70 transition-opacity text-sm"
                >
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    {modelLabel}
                  </span>
                  <svg
                    className={`w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform ${
                      isModelOpen ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {isModelOpen && (
                  <div className="absolute bottom-full mb-2 left-0 w-56 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50">
                    <div className="p-1.5">
                      {availableModels.map((model, index) => (
                        <button
                          key={`${model.owned_by}:${model.id}:${index}`}
                          onClick={() => {
                            setCurrentModel(model);
                            setIsModelOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-md transition-colors ${
                            model === currentModel
                              ? 'bg-gray-100 dark:bg-gray-700'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{model.name}</p>
                            {model === currentModel && (
                              <svg
                                className="w-4 h-4 text-gray-900 dark:text-white flex-shrink-0 ml-2"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={handleSend}
                disabled={isLoading || isLoadingModels || !input.trim()}
                className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center justify-center flex-shrink-0"
              >
                <SendIcon className="w-5 h-5" />
              </button>
            </div>
            {modelError && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{modelError}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
