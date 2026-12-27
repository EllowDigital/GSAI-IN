import { withCors } from '../_shared/cors.ts';
import type {} from '../_shared/ai-gateway/models.d.ts';
import {
  generateEmbeddings,
  streamResponse,
  GatewayError,
} from 'npm:@lovable.dev/ai-gateway@0.3.8';
import { z } from 'npm:zod@4';
import { programCatalog } from '../_shared/programCatalog.ts';
import {
  eligiblePrograms,
  cosineSimilarity,
  validateSelections,
} from '../_shared/programFinderRules.ts';

const Input = z
  .object({
    age: z.number().int().min(4).max(100),
    interests: z
      .array(
        z.enum([
          'Fitness & stamina',
          'Self-defence',
          'Confidence & discipline',
          'Competition',
          'Traditional martial arts',
          'Striking & boxing',
          'Grappling',
        ])
      )
      .min(1)
      .max(7),
    experience: z.enum(['beginner', 'some', 'experienced']),
    consent: z.literal(true),
  })
  .strict();
const Output = z
  .object({
    summary: z.string().min(1).max(700),
    recommendations: z
      .array(
        z
          .object({
            slug: z.string(),
            reason: z.string().min(1).max(650),
            firstFocus: z.string().min(1).max(350),
          })
          .strict()
      )
      .min(1)
      .max(3),
  })
  .strict();
const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

// Intentionally public: prospective students do not need an academy account.
// Only validated preferences go to fixed models; no private data, arbitrary prompts or model selection.
Deno.serve(
  withCors(async (req) => {
    if (Number(req.headers.get('content-length') || 0) > 4096)
      return json({ error: 'The form is too large.' }, 400);
    let input: z.infer<typeof Input>;
    try {
      const body = await req.text();
      if (body.length > 4096)
        return json({ error: 'The form is too large.' }, 400);
      const result = Input.safeParse(JSON.parse(body));
      if (!result.success)
        return json(
          {
            error:
              'Please provide an age from 4 to 100, your interests, experience and consent.',
          },
          400
        );
      input = result.data;
    } catch {
      return json({ error: 'Please check your form and try again.' }, 400);
    }
    const eligible = eligiblePrograms(
      programCatalog,
      input.age,
      input.experience
    );
    if (!eligible.length)
      return json({
        summary:
          'Please contact the academy to discuss an age-appropriate starting point.',
        recommendations: [],
      });
    try {
      const preference = `Student age: ${input.age}. Experience: ${input.experience}. Goals: ${input.interests.join(', ')}.`;
      const embeddings = await generateEmbeddings({
        model: 'google/gemini-embedding-2',
        input: [
          preference,
          ...eligible.map(
            (p) =>
              `${p.title}: ${p.desc}. ${p.fullDescription} Benefits: ${p.benefits.join(', ')}. Level: ${p.level}. Age: ${p.ageGroup}.`
          ),
        ],
      });
      const vectors = [...embeddings.data]
        .sort((a, b) => a.index - b.index)
        .map((v) => v.embedding);
      if (
        vectors.length !== eligible.length + 1 ||
        !vectors.every((v) => Array.isArray(v))
      )
        throw new Error('Incomplete embedding response');
      const ranked = eligible
        .map((p, i) => ({
          p,
          score: cosineSimilarity(vectors[0], vectors[i + 1]),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((v) => v.p);
      const stream = await streamResponse({
        model: 'openai/gpt-6-astra',
        reasoning: { effort: 'low' },
        instructions:
          'You are the Ghatak Sports Academy India program guide. Give concise, respectful English explanations for the supplied eligible academy programs, ranked by semantic match. Recommend these programs only. Explain why each fits the student and an appropriate first training focus using only the provided facts. Do not invent fees, timetables, certifications, admission guarantees, trial offers or medical advice. For children, mention parent or guardian involvement. The academy coach must confirm suitability. Do not change eligibility. Return the specified JSON.',
        input: [
          {
            role: 'user',
            content: JSON.stringify({ student: input, programs: ranked }),
          },
        ],
        text: {
          format: {
            type: 'json_schema',
            name: 'program_advice',
            strict: true,
            schema: {
              type: 'object',
              additionalProperties: false,
              required: ['summary', 'recommendations'],
              properties: {
                summary: { type: 'string' },
                recommendations: {
                  type: 'array',
                  minItems: 1,
                  maxItems: 3,
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['slug', 'reason', 'firstFocus'],
                    properties: {
                      slug: { type: 'string', enum: ranked.map((p) => p.slug) },
                      reason: { type: 'string' },
                      firstFocus: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      });
      let text = '',
        completed = false,
        refused = false;
      for await (const event of stream) {
        if (event.type === 'response.output_text.delta') text += event.delta;
        if (event.type === 'response.completed') completed = true;
        if (event.type === 'response.refusal.delta') refused = true;
        if (event.type === 'response.incomplete')
          throw new Error('Incomplete advice');
      }
      if (!completed || refused) throw new Error('Advice unavailable');
      const advice = Output.parse(JSON.parse(text));
      if (
        !validateSelections(
          advice.recommendations.map((p) => p.slug),
          ranked
        )
      )
        throw new Error('Invalid advice');
      return json({
        ...advice,
        recommendations: advice.recommendations.map((r) => {
          const p = ranked.find((p) => p.slug === r.slug)!;
          return { ...r, title: p.title, ageGroup: p.ageGroup, level: p.level };
        }),
      });
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error('Program finder gateway failure', {
          code: error.code,
          ids: error.ids,
        });
        const creditOrPolicy =
          error.code === 'payment_required' ||
          error.code === 'permission_denied';
        return json(
          {
            error: creditOrPolicy
              ? 'AI guidance is temporarily unavailable. You can still browse programs or apply directly.'
              : 'We could not complete your guidance. Your choices are preserved. Please try again or browse programs.',
          },
          503
        );
      }
      console.error('Program finder could not complete advice');
      return json(
        {
          error:
            'We could not complete your guidance. Your choices are preserved. Please try again or browse programs.',
        },
        503
      );
    }
  })
);
