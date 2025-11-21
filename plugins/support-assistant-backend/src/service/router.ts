import { LoggerService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import express from 'express';
import Router from 'express-promise-router';
import fetch from 'node-fetch';

export interface RouterOptions {
  logger: LoggerService;
  config: Config;
}

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { logger, config } = options;

  const router = Router();
  router.use(express.json());

  // Health check endpoint
  router.get('/health', (_, response) => {
    logger.info('Health check accessed');
    response.json({ status: 'ok' });
  });

  // Chat endpoint
  router.post('/chat', async (request, response) => {
    const { message, history } = request.body;

    if (!message) {
      return response.status(400).json({ error: 'Message is required' });
    }

    try {
      logger.info(`Processing support question: ${message.substring(0, 50)}...`);

      // Get LLM configuration from app-config.yaml
      const llmProvider = config.getOptionalString('supportAssistant.llm.provider') || 'openai';
      const apiKey = config.getOptionalString('supportAssistant.llm.apiKey');
      const apiUrl = config.getOptionalString('supportAssistant.llm.apiUrl');
      const model = config.getOptionalString('supportAssistant.llm.model') || 'gpt-3.5-turbo';

      // If no API key is configured, return a demo response
      if (!apiKey) {
        logger.warn('No LLM API key configured, returning demo response');
        const demoResponse = generateDemoResponse(message);
        return response.json({ response: demoResponse });
      }

      // Call the LLM API based on provider
      let llmResponse: string;

      if (llmProvider === 'openai') {
        llmResponse = await callOpenAI(message, history, apiKey, model, apiUrl);
      } else if (llmProvider === 'ollama') {
        llmResponse = await callOllama(message, history, apiUrl || 'http://localhost:11434', model);
      } else {
        throw new Error(`Unsupported LLM provider: ${llmProvider}`);
      }

      response.json({ response: llmResponse });
    } catch (error) {
      logger.error(`Error processing chat request: ${error}`);
      response.status(500).json({
        error: 'Failed to process your request',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  return router;
}

// Demo response generator for when no LLM is configured
function generateDemoResponse(message: string): string {
  const responses = [
    `Thank you for your question about "${message}". In a production setup, this would be answered by a real LLM. For now, I'm running in demo mode.`,
    `I understand you're asking about: "${message}". To enable real AI responses, please configure your LLM API key in app-config.yaml.`,
    `That's an interesting question! Currently running in demo mode. Configure an LLM provider to get real AI-powered responses.`,
  ];
  return responses[Math.floor(Math.random() * responses.length)];
}

// OpenAI API call
async function callOpenAI(
  message: string,
  history: any[],
  apiKey: string,
  model: string,
  apiUrl?: string,
): Promise<string> {
  const url = apiUrl || 'https://api.openai.com/v1/chat/completions';

  const messages = [
    {
      role: 'system',
      content: 'You are a helpful support assistant for a developer portal. Provide clear, concise, and helpful answers to technical questions.',
    },
    ...history.slice(-10).map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    })),
    {
      role: 'user',
      content: message,
    },
  ];

  const apiResponse = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 500,
    }),
  });

  if (!apiResponse.ok) {
    throw new Error(`OpenAI API error: ${apiResponse.statusText}`);
  }

  const data: any = await apiResponse.json();
  return data.choices[0].message.content;
}

// Ollama API call (for local LLM)
async function callOllama(
  message: string,
  history: any[],
  apiUrl: string,
  model: string,
): Promise<string> {
  const messages = [
    {
      role: 'system',
      content: 'You are a helpful support assistant for a developer portal. Provide clear, concise, and helpful answers to technical questions.',
    },
    ...history.slice(-10).map((msg: any) => ({
      role: msg.role,
      content: msg.content,
    })),
    {
      role: 'user',
      content: message,
    },
  ];

  const apiResponse = await fetch(`${apiUrl}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
    }),
  });

  if (!apiResponse.ok) {
    throw new Error(`Ollama API error: ${apiResponse.statusText}`);
  }

  const data: any = await apiResponse.json();
  return data.message.content;
}

