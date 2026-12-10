import { NextRequest, NextResponse } from 'next/server';
import { streamText } from 'ai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { gatewayConfigError, getGatewayConfig } from '../gateway';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, model } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Invalid request: messages array is required' },
        { status: 400 }
      );
    }

    const config = getGatewayConfig();
    if (!config) {
      return NextResponse.json({ error: gatewayConfigError }, { status: 503 });
    }

    const { baseURL, apiKey, defaultModel } = config;
    const modelId = (typeof model === 'string' && model.trim()) || defaultModel;
    const gateway = createOpenAICompatible({ name: 'byteplus', baseURL, apiKey });

    const formattedMessages = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    }));

    const result = streamText({
      model: gateway(modelId) as any,
      messages: formattedMessages,
      system: '你是一个乐于助人的助手，能够回答问题并帮助完成任务',
    });

    return result.toTextStreamResponse();
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred while processing your request' },
      { status: 500 }
    );
  }
}
