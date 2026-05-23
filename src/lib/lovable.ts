import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export async function requireSupabaseAuth() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for Lovable Cloud.');
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('Authentication required');
  }
  return data.user;
}

export async function saveCourseResponse(courseId: string, lessonId: string, responseKey: string, response: unknown) {
  const user = await requireSupabaseAuth();
  if (!supabase) throw new Error('Supabase unavailable');
  return supabase.from('course_responses').upsert({
    user_id: user.id,
    course_id: courseId,
    lesson_id: lessonId,
    response_key: responseKey,
    response,
    updated_at: new Date().toISOString(),
  });
}

export async function saveCourseProgress(
  courseId: string,
  moduleId: string,
  lessonId: string,
  completionPercent: number,
  completedLessons: string[],
) {
  const user = await requireSupabaseAuth();
  if (!supabase) throw new Error('Supabase unavailable');
  return supabase.from('course_progress').upsert({
    user_id: user.id,
    course_id: courseId,
    module_id: moduleId,
    lesson_id: lessonId,
    completion_percent: completionPercent,
    completed_lessons: completedLessons,
    last_visited: lessonId,
    updated_at: new Date().toISOString(),
  });
}

export async function saveAssessmentResult(courseId: string, assessmentType: string, scores: Record<string, number>, interpretation: string) {
  const user = await requireSupabaseAuth();
  if (!supabase) throw new Error('Supabase unavailable');
  return supabase.from('assessment_results').insert({
    user_id: user.id,
    course_id: courseId,
    assessment_type: assessmentType,
    scores,
    interpretation,
  });
}

export async function callCompassAiGateway(prompt: string) {
  const user = await requireSupabaseAuth();
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user_id: user.id,
      model: 'google/gemini-3-flash-preview',
      prompt: `${prompt}\n\nInclude this disclaimer: starting point, not clinical advice.`,
    }),
  });
  if (!response.ok) throw new Error('AI Gateway request failed');
  return response.json();
}
