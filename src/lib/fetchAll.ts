import { supabase } from '@/lib/supabase';

/** Every row, newest first. Supabase returns at most 1000 rows per request. */
export async function fetchAll<T>(table: string, columns = '*'): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns)
      .order('created_at', { ascending: false }).order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if ((data?.length ?? 0) < 1000) return rows;
  }
}
