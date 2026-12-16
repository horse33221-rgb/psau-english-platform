import { createClient } from '@supabase/supabase-js';
import type {
  Appearance,
  Branding,
  Category,
  Course,
  FieldsConfig,
  Level,
  PaymentProof,
  Resource,
  SettingsValue,
  StudentRequest,
} from './types';
import { DEFAULT_ACCESS, DEFAULT_APPEARANCE, DEFAULT_BRANDING, DEFAULT_FIELDS } from './types';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

const SETTINGS_KEY = 'main';

async function unwrap<T>(
  p: PromiseLike<{ data: T | null; error: { message: string } | null }>,
): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export async function fetchAllData() {
  const [levels, categories, courses, resources, requests, proofs, settings] = await Promise.all([
    unwrap<Level[]>(supabase.from('levels').select('*').order('position')),
    unwrap<Category[]>(supabase.from('categories').select('*').order('position')),
    unwrap<Course[]>(supabase.from('courses').select('*').order('position')),
    unwrap<Resource[]>(supabase.from('resources').select('*').order('created_at', { ascending: false })),
    unwrap<StudentRequest[]>(supabase.from('requests').select('*').order('created_at', { ascending: false })),
    unwrap<PaymentProof[]>(supabase.from('payment_proofs').select('*').order('created_at', { ascending: false })),
    supabase.from('settings').select('value').eq('key', SETTINGS_KEY).maybeSingle(),
  ]);

  const v = (settings.data?.value ?? {}) as Partial<SettingsValue>;
  return {
    levels,
    categories,
    courses,
    resources,
    requests,
    paymentProofs: proofs,
    branding: { ...DEFAULT_BRANDING, ...(v.branding ?? {}) } as Branding,
    appearance: { ...DEFAULT_APPEARANCE, ...(v.appearance ?? {}) } as Appearance,
    access: { ...DEFAULT_ACCESS, ...(v.access ?? {}) },
    fields: { ...DEFAULT_FIELDS, ...(v.fields ?? {}) } as FieldsConfig,
    adminPin: v.adminPin ?? '1234',
  };
}

export async function saveSettingsValue(value: SettingsValue) {
  const { error } = await supabase
    .from('settings')
    .upsert({ key: SETTINGS_KEY, value }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
}

export function publicFileUrl(bucket: string, path: string): string {
  return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

export async function uploadFile(bucket: 'course-files' | 'pending-uploads', file: File): Promise<string> {
  const ext = file.name.includes('.') ? file.name.split('.').pop() : 'bin';
  const path = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return path;
}

export { DEFAULT_BRANDING, DEFAULT_APPEARANCE, DEFAULT_ACCESS, DEFAULT_FIELDS };
