import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function denyRestrictedViewerDownload(
  supabase: SupabaseClient,
): Promise<NextResponse | null> {
  const { data, error } = await supabase.rpc('get_my_permissions');
  if (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const codes = Array.isArray(data) ? data.map(String) : [];
  if (codes.includes('portal.restricted_viewer')) {
    return NextResponse.json(
      { error: 'Download is not available for this account' },
      { status: 403 },
    );
  }
  return null;
}
