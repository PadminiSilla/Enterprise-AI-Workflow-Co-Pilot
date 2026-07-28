"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamChatCompletion = streamChatCompletion;
const OPENAI_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_KEY) {
    // do not throw here; callers should validate availability
}
async function streamChatCompletion(prompt, model = process.env.OPENAI_MODEL || 'gpt-4o-mini') {
    if (!OPENAI_KEY)
        throw new Error('OPENAI_API_KEY not set');
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${OPENAI_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model,
            messages: [{ role: 'system', content: 'You are an orchestration agent.' }, { role: 'user', content: prompt }],
            stream: true,
        }),
    });
    if (!res.ok || !res.body)
        throw new Error(`OpenAI API error: ${res.status}`);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    const iterable = {
        async *[Symbol.asyncIterator]() {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                const chunk = decoder.decode(value, { stream: true });
                yield chunk;
            }
        },
    };
    return iterable;
}
