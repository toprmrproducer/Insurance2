import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET() {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!
    );

    // Find calls that failed or got no answer, retry up to 3 times
    const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();

    const { data: failedCalls, error } = await supabase
        .from('calls')
        .select('*, leads(*), sip_configurations(*)')
        .in('status', ['failed', 'no_answer'])
        .lt('created_at', thirtyMinsAgo)
        .lt('retry_count', 3)
        .order('created_at')
        .limit(50); // don't overwhelm

    if (error || !failedCalls) {
        return NextResponse.json({ error: error?.message || 'No failed calls found' });
    }

    const HOST = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    for (const call of failedCalls) {
        if (!call.lead_id || !call.sip_config_id) continue;

        // Trigger retry over HTTP to our own endpoint
        fetch(`${HOST}/api/calls/initiate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                leadId: call.lead_id,
                sipConfigId: call.sip_config_id,
                retryOf: call.id
            })
        }).catch(console.error); // Best effort, don't await so it's fired quickly

        // Increment retry counter on original call
        await supabase.from('calls')
            .update({ retry_count: (call.retry_count ?? 0) + 1 })
            .eq('id', call.id);
    }

    return new Response('OK');
}
