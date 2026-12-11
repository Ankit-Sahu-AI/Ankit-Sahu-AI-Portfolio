// supabase/functions/portfolio-ai-chat/index.ts
// Supabase Edge Function: Live Context / RAG Portfolio Assistant for Ankit Sahu
// Queries live `projects` and `reviews` from Supabase, combines with structured profile/roadmap context,
// calls Google Gemini API via server-side GEMINI_API_KEY, and falls back gracefully if no key is set.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface ProjectRecord {
  title: string;
  slug: string;
  summary: string;
  description: string;
  tech_stack: string[];
  github_url: string;
  live_url: string | null;
}

interface ReviewSummary {
  totalReviews: number;
  averageRating: number | null;
}

interface ChatRequestBody {
  question?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

const ANKIT_PROFILE = {
  name: 'Ankit Sahu',
  headline: 'Aspiring AI & LLM Engineer | Python & Automation Builder',
  tagline:
    'Building practical Python automation tools, modular CLI systems, and real-world AI workflows on a self-directed 2026–2029 AI Engineering roadmap.',
  location: 'Haridwar, Uttarakhand, India',
  education: 'BCA (1st Year), FoCSIT, Motherhood University, Roorkee',
  email: 'ankitsahuupco@gmail.com',
  github: 'https://github.com/AnkitSahuAI',
  instagram: 'https://instagram.com/ankit.codecraft',
  youtubeLabel: "Ankit's Adventure Mode",
  skills: [
    'Python',
    'Prompt Engineering',
    'CLI Automation',
    'Git & GitHub',
    'Supabase (PostgreSQL & RLS)',
    'NumPy & Pandas (Foundations)',
    'C (Academic)',
  ],
  roadmap: [
    {
      year: 'Year 1 (2026–2027)',
      focus: 'Core Python, Problem Solving, OOPs, Git/GitHub, Data Handling (NumPy/Pandas), DSA, FastAPI',
    },
    {
      year: 'Year 2 (2027–2028)',
      focus: 'Machine Learning, PyTorch, Applied Math, Production RAG Systems, AI Agents, LLM Fine-Tuning',
    },
    {
      year: 'Year 3 (2028–2029)',
      focus: 'Scalable AI System Design, MLOps/Monitoring, Flagship Deployments & Tier-1 Tech Readiness',
    },
  ],
};

function buildFallbackReply(
  question: string,
  projects: ProjectRecord[],
  reviewSummary: ReviewSummary
): string {
  const q = question.toLowerCase();

  if (q.includes('project') || q.includes('built') || q.includes('github') || q.includes('cli')) {
    if (projects.length === 0) {
      return `Ankit Sahu focuses on Python automation tools and modular CLI systems. You can explore his repositories on GitHub at ${ANKIT_PROFILE.github}.`;
    }
    const lines = projects.map(
      (p, idx) =>
        `${idx + 1}. **${p.title}** — ${p.summary} (Tech: ${p.tech_stack.join(', ')}${
          p.live_url ? ` | Live: ${p.live_url}` : ''
        })`
    );
    return `Here are Ankit Sahu's current portfolio projects:\n\n${lines.join('\n\n')}\n\nGitHub: ${ANKIT_PROFILE.github}`;
  }

  if (q.includes('roadmap') || q.includes('2026') || q.includes('2029') || q.includes('plan') || q.includes('future') || q.includes('goal')) {
    const roadmapText = ANKIT_PROFILE.roadmap
      .map((r) => `• **${r.year}:** ${r.focus}`)
      .join('\n');
    return `Ankit is following a structured 3-Year AI Engineering Roadmap (2026–2029):\n\n${roadmapText}`;
  }

  if (q.includes('skill') || q.includes('stack') || q.includes('python') || q.includes('tech')) {
    return `Ankit's current core skills include: ${ANKIT_PROFILE.skills.join(', ')}. He applies these to Python CLI automation, REST API integrations, and Supabase PostgreSQL/RLS backends.`;
  }

  if (q.includes('contact') || q.includes('email') || q.includes('reach') || q.includes('hire') || q.includes('social')) {
    return `You can reach Ankit Sahu via email at ${ANKIT_PROFILE.email}, on GitHub (${ANKIT_PROFILE.github}), or on Instagram (${ANKIT_PROFILE.instagram}). You can also send a direct message using the Contact form on this portfolio.`;
  }

  if (q.includes('education') || q.includes('college') || q.includes('bca') || q.includes('location') || q.includes('who') || q.includes('about')) {
    const ratingLine =
      reviewSummary.totalReviews > 0 && reviewSummary.averageRating !== null
        ? ` His portfolio currently holds an average visitor rating of ${reviewSummary.averageRating.toFixed(1)}/5 across ${reviewSummary.totalReviews} review(s).`
        : '';
    return `${ANKIT_PROFILE.name} (${ANKIT_PROFILE.headline}) is based in ${ANKIT_PROFILE.location} and is pursuing ${ANKIT_PROFILE.education}. He is a resourceful, execution-first builder focusing on Python automation, clean modular logic, version control, and transitioning into AI/LLM engineering.${ratingLine}`;
  }

  if (q.includes('review') || q.includes('rating') || q.includes('star')) {
    if (reviewSummary.totalReviews === 0 || reviewSummary.averageRating === null) {
      return 'There are no visitor reviews submitted yet. Visitors can leave a 5-star rating and comment directly in the Reviews section!';
    }
    return `Ankit's portfolio currently has ${reviewSummary.totalReviews} visitor review(s) with an average rating of ${reviewSummary.averageRating.toFixed(1)} / 5 stars.`;
  }

  const projectNames = projects.map((p) => p.title).join(' and ');
  return `${ANKIT_PROFILE.name} is an ${ANKIT_PROFILE.headline} from ${ANKIT_PROFILE.location} (${ANKIT_PROFILE.education}). He builds practical Python automation tools and modular CLI systems${
    projectNames ? ` such as ${projectNames}` : ''
  }, and is executing a 2026–2029 AI Engineering roadmap. Ask me about his projects, skills, 3-year AI roadmap, or how to contact him!`;
}

function buildSystemPrompt(projects: ProjectRecord[], reviewSummary: ReviewSummary): string {
  const projectContext =
    projects.length > 0
      ? projects
          .map(
            (p) =>
              `- ${p.title}: ${p.summary}\n  Details: ${p.description}\n  Tech Stack: ${p.tech_stack.join(', ')}\n  GitHub: ${p.github_url}${
                p.live_url ? `\n  Live URL: ${p.live_url}` : ''
              }`
          )
          .join('\n')
      : 'No projects currently returned from database.';

  const reviewContext =
    reviewSummary.totalReviews > 0 && reviewSummary.averageRating !== null
      ? `Total visitor reviews: ${reviewSummary.totalReviews}, Average rating: ${reviewSummary.averageRating.toFixed(2)} / 5.`
      : 'Total visitor reviews: 0 so far.';

  const roadmapContext = ANKIT_PROFILE.roadmap.map((r) => `- ${r.year}: ${r.focus}`).join('\n');

  return `You are Ankit's AI Portfolio Assistant. Answer concisely, accurately, and professionally using ONLY the verified facts below. Never invent fake metrics, fake jobs, street addresses, or phone numbers.

PROFILE:
- Name: ${ANKIT_PROFILE.name}
- Title: ${ANKIT_PROFILE.headline}
- Tagline: ${ANKIT_PROFILE.tagline}
- Location: ${ANKIT_PROFILE.location}
- Education: ${ANKIT_PROFILE.education}
- Public Email: ${ANKIT_PROFILE.email}
- GitHub: ${ANKIT_PROFILE.github}
- Instagram: ${ANKIT_PROFILE.instagram}
- YouTube Channel Name: ${ANKIT_PROFILE.youtubeLabel}

CORE SKILLS:
${ANKIT_PROFILE.skills.join(', ')}

3-YEAR AI ENGINEERING ROADMAP (2026–2029):
${roadmapContext}

LIVE PROJECTS FROM SUPABASE:
${projectContext}

LIVE VISITOR REVIEWS SUMMARY:
${reviewContext}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await req.json()) as ChatRequestBody;
    const question = (body.question ?? '').trim().slice(0, 600);

    if (!question) {
      return new Response(JSON.stringify({ error: 'Please provide a question.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey =
      Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    let projects: ProjectRecord[] = [];
    let reviewSummary: ReviewSummary = { totalReviews: 0, averageRating: null };

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);

      const [projectsRes, reviewsRes] = await Promise.all([
        supabase
          .from('projects')
          .select('title, slug, summary, description, tech_stack, github_url, live_url')
          .order('display_order', { ascending: true }),
        supabase.from('reviews').select('rating'),
      ]);

      if (!projectsRes.error && Array.isArray(projectsRes.data)) {
        projects = projectsRes.data as ProjectRecord[];
      }

      if (!reviewsRes.error && Array.isArray(reviewsRes.data) && reviewsRes.data.length > 0) {
        const total = reviewsRes.data.length;
        const sum = reviewsRes.data.reduce((acc, row) => acc + Number(row.rating || 0), 0);
        reviewSummary = {
          totalReviews: total,
          averageRating: Number((sum / total).toFixed(2)),
        };
      }
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();

    if (!geminiApiKey) {
      const answer = buildFallbackReply(question, projects, reviewSummary);
      return new Response(
        JSON.stringify({
          answer,
          mode: 'fallback',
          contextStats: {
            projectsCount: projects.length,
            totalReviews: reviewSummary.totalReviews,
            averageRating: reviewSummary.averageRating,
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const systemPrompt = buildSystemPrompt(projects, reviewSummary);
    const historyTurns = (body.history ?? []).slice(-4).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(turn.content ?? '').slice(0, 600) }],
    }));

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiApiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            ...historyTurns,
            {
              role: 'user',
              parts: [{ text: question }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 450,
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      const fallbackAnswer = buildFallbackReply(question, projects, reviewSummary);
      return new Response(
        JSON.stringify({
          answer: fallbackAnswer,
          mode: 'fallback',
          contextStats: {
            projectsCount: projects.length,
            totalReviews: reviewSummary.totalReviews,
            averageRating: reviewSummary.averageRating,
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const geminiJson = await geminiResponse.json();
    const generatedText: string | undefined =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    const finalAnswer = generatedText || buildFallbackReply(question, projects, reviewSummary);

    return new Response(
      JSON.stringify({
        answer: finalAnswer,
        mode: generatedText ? 'gemini' : 'fallback',
        contextStats: {
          projectsCount: projects.length,
          totalReviews: reviewSummary.totalReviews,
          averageRating: reviewSummary.averageRating,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(
      JSON.stringify({
        answer: buildFallbackReply('', [], { totalReviews: 0, averageRating: null }),
        mode: 'fallback',
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
