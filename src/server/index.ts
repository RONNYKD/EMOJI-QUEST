import express from 'express';
import { InitResponse, IncrementResponse, DecrementResponse } from '../shared/types/api';
import { redis, reddit, createServer, context, getServerPort } from '@devvit/web/server';
import { createPost } from './core/post';

const app = express();

// Middleware for JSON body parsing
app.use(express.json());
// Middleware for URL-encoded body parsing
app.use(express.urlencoded({ extended: true }));
// Middleware for plain text body parsing
app.use(express.text());

const router = express.Router();

router.get<{ postId: string }, InitResponse | { status: string; message: string }>(
  '/api/init',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      console.error('API Init Error: postId not found in devvit context');
      res.status(400).json({
        status: 'error',
        message: 'postId is required but missing from context',
      });
      return;
    }

    try {
      const [count, username] = await Promise.all([
        redis.get('count'),
        reddit.getCurrentUsername(),
      ]);

      res.json({
        type: 'init',
        postId: postId,
        count: count ? parseInt(count) : 0,
        username: username ?? 'anonymous',
      });
    } catch (error) {
      console.error(`API Init Error for post ${postId}:`, error);
      let errorMessage = 'Unknown error during initialization';
      if (error instanceof Error) {
        errorMessage = `Initialization failed: ${error.message}`;
      }
      res.status(400).json({ status: 'error', message: errorMessage });
    }
  }
);

router.post<{ postId: string }, IncrementResponse | { status: string; message: string }, unknown>(
  '/api/increment',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    res.json({
      count: await redis.incrBy('count', 1),
      postId,
      type: 'increment',
    });
  }
);

router.post<{ postId: string }, DecrementResponse | { status: string; message: string }, unknown>(
  '/api/decrement',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    res.json({
      count: await redis.incrBy('count', -1),
      postId,
      type: 'decrement',
    });
  }
);

// --- Gemini AI Proximity Endpoint ---
const GEMINI_API_KEY = 'AIzaSyD-DJ1K1_TZ_gszSFGH9ZOz88gQOrxUxQk';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

type TemperatureLevel = 'correct' | 'hot' | 'warm' | 'cold' | 'freezing';

function scoreToLevel(score: number): TemperatureLevel {
  if (score >= 95) return 'correct';
  if (score >= 61) return 'hot';
  if (score >= 41) return 'warm';
  if (score >= 21) return 'cold';
  return 'freezing';
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function fallbackScore(guess: string, answer: string): number {
  const g = guess.toLowerCase().trim();
  const a = answer.toLowerCase().trim();
  if (g === a) return 100;
  const dist = levenshtein(g, a);
  const maxLen = Math.max(g.length, a.length);
  if (maxLen === 0) return 0;
  const similarity = 1 - dist / maxLen;
  return Math.round(similarity * 100);
}

router.post(
  '/api/check-proximity',
  async (req, res): Promise<void> => {
    try {
      const { guess, answer } = req.body as { guess: string; answer: string };

      if (!guess || !answer) {
        res.status(400).json({ status: 'error', message: 'guess and answer are required' });
        return;
      }

      const normalizedGuess = guess.toLowerCase().trim();
      const normalizedAnswer = answer.toLowerCase().trim();

      // Exact match short-circuit
      if (normalizedGuess === normalizedAnswer) {
        res.json({ level: 'correct', score: 100, message: 'Exact match!' });
        return;
      }

      // Try Gemini AI
      try {
        const prompt = `You are a word similarity judge for a guessing game.
Compare the guess "${normalizedGuess}" to the correct answer "${normalizedAnswer}".

Rate similarity 0-100:
- 95-100 = exact match or trivial typo (e.g., "sherif" vs "sheriff", "cowbo" vs "cowboy")
- 70-94 = very close (direct synonym, minor misspelling, plural/singular difference)
- 41-69 = warm (related concept, same category, same theme)
- 21-40 = cold (loosely related)
- 0-20 = freezing (unrelated)

Spelling similarity is MOST important. A single missing or wrong letter should score 90+.
Return ONLY valid JSON: {"score": <number>}`;

        const geminiRes = await fetch(GEMINI_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 50,
            },
          }),
        });

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const textResponse = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          // Extract JSON from response
          const jsonMatch = textResponse.match(/\{[\s\S]*?"score"\s*:\s*(\d+)[\s\S]*?\}/);
          if (jsonMatch) {
            const score = Math.min(100, Math.max(0, parseInt(jsonMatch[1], 10)));
            const level = scoreToLevel(score);
            res.json({ level, score, message: `AI scored: ${score}` });
            return;
          }
        }
      } catch (geminiError) {
        console.error('Gemini API error, using fallback:', geminiError);
      }

      // Fallback: Levenshtein-based scoring
      const score = fallbackScore(normalizedGuess, normalizedAnswer);
      const level = scoreToLevel(score);
      res.json({ level, score, message: 'Fallback scoring' });
    } catch (error) {
      console.error('check-proximity error:', error);
      res.status(500).json({ status: 'error', message: 'Internal server error' });
    }
  }
);

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

app.use(router);

const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(getServerPort());
