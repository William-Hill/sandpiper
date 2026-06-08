import { OpenAI } from "openai";
import applySchemaToRequest from "../helpers/applySchemaToRequest.js";
import registerLLM from "../helpers/registerLLM.js";

registerLLM("OPEN_AI", {
  init: (config?: { timeout?: number }) => {
    const openai = new OpenAI({
      apiKey: process.env.OPEN_AI_KEY,
      maxRetries: 0,
      timeout: config?.timeout ?? 180_000,
    });
    return openai;
  },
  createChat: async ({
    llm,
    messages,
    schema,
  }: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    llm: any;
    options: unknown;
    messages: Array<{ role: string; content: string }>;
    schema?: object;
  }) => {
    const requestParams: Record<string, unknown> = {
      model: "gpt-4o",
      messages: messages,
    };

    applySchemaToRequest(requestParams, schema);

    // OpenAI rejects response_format `json_object` unless the word "json"
    // appears in the messages (no such constraint on `json_schema` or on the
    // AI Gateway). Inject a minimal instruction so schema-less calls (e.g. file
    // conversion) don't 400.
    const responseFormat = requestParams.response_format as
      | { type?: string }
      | undefined;
    if (
      responseFormat?.type === "json_object" &&
      !messages.some((m) => /json/i.test(m.content))
    ) {
      requestParams.messages = [
        { role: "system", content: "Respond with valid JSON." },
        ...messages,
      ];
    }

    const chatCompletion = await llm.chat.completions.create(requestParams);
    const message = chatCompletion.choices[0].message;

    const content = JSON.parse(message.content);

    return {
      content,
      usage: {
        inputTokens: chatCompletion.usage?.prompt_tokens ?? 0,
        outputTokens: chatCompletion.usage?.completion_tokens ?? 0,
        providerCost: 0,
      },
    };
  },
});
