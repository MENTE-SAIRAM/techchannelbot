require('dotenv').config();
const OpenAI = require('openai');

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

async function generateScript(topic) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set — add it to your .env file');
  }
  console.log(`📝 Generating tech script for: "${topic}"...`);

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    response_format: { type: 'json_object' },
    temperature: 0.7,
    messages: [
      {
        role: 'system',
        content:
          'You are a tech educator who creates viral short-form videos explaining programming, ' +
          'computer science, and internet infrastructure concepts in simple, engaging language. ' +
          'Your audience ranges from curious beginners to intermediate developers. ' +
          'Use real-world analogies, concrete examples, and avoid unnecessary jargon. ' +
          'Always respond with valid JSON only.',
      },
      {
        role: 'user',
        content: `Create a complete educational tech video script about: "${topic}"

Return a JSON object with exactly these fields:
{
  "title": "clear, curiosity-driven YouTube title under 70 chars (e.g. 'How DNS Actually Works — Explained Simply')",
  "hook": "opening line that makes the viewer instantly curious — ask a question or drop a surprising fact",
  "narration": "full narration script, conversational and educational tone, EXACTLY 170-200 words (must be 65-75 seconds when spoken at TTS pace) — explain the concept clearly with a real-world analogy, walk through how it works step by step, end with a surprising insight or takeaway — count the words carefully",
  "visualPrompts": [
    "tech-themed cinematic scene 1 for this topic (7 seconds, 9:16 vertical, describe lighting/mood/subjects — e.g. server racks, code on screens, network cables, developer at work)",
    "tech-themed cinematic scene 2 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 3 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 4 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 5 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 6 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 7 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 8 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 9 (7 seconds, 9:16 vertical)",
    "tech-themed cinematic scene 10 (7 seconds, 9:16 vertical)"
  ],
  "hashtags": ["tag1","tag2","tag3","tag4","tag5","tag6","tag7","tag8","tag9","tag10"],
  "description": "YouTube description 2-3 sentences — explain what viewers will learn, include a call to action like subscribe or follow for daily tech explanations"
}

Visual prompts must be tech-themed and cinematic — think glowing server rooms, close-ups of typing hands, network diagrams on whiteboards, data centre corridors, dark-mode code editors.`,
      },
    ],
  });

  const raw = response.choices[0].message.content;
  const script = JSON.parse(raw);

  const required = ['title', 'hook', 'narration', 'visualPrompts', 'hashtags', 'description'];
  for (const field of required) {
    if (!script[field]) throw new Error(`Groq response missing field: ${field}`);
  }
  if (!Array.isArray(script.visualPrompts) || script.visualPrompts.length !== 10) {
    throw new Error('visualPrompts must be an array of exactly 10 items');
  }

  console.log(`✅ Script generated: "${script.title}"`);
  return script;
}

module.exports = { generateScript };
