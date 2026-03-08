import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!
    );
    const { agencyId, sipConfigId, campaignType, maxConcurrent = 3 } = await req.json();

    // Fetch all callable leads (not called in 7+ days, not DNC)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    // Also check do_not_call_before

    const { data: leads } = await supabase
        .from('leads')
        .select('id, first_name, phone')
        .eq('agency_id', agencyId)
        .eq('campaign_type', campaignType)
        .not('status', 'in', '("dnc","appointment_booked","transferred")')
        .or(`last_contacted_at.is.null, last_contacted_at.lt.${sevenDaysAgo} `)
        .or(`do_not_call_before.is.null, do_not_call_before.lt.now()`)
        .order('created_at', { ascending: true })
        .limit(10); // limited to 10 per request to avoid Vercel timeout

    if (!leads?.length) {
        return NextResponse.json({ message: 'No leads to call', count: 0 });
    }

    // Process in batches respecting maxConcurrent
    const results = { initiated: 0, failed: 0 };

    for (let i = 0; i < leads.length; i += maxConcurrent) {
        const batch = leads.slice(i, i + maxConcurrent);

        const batchPromises = batch.map(async (lead) => {
            try {
                const HOST = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
                const res = await fetch(`${HOST} /api/calls / initiate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ leadId: lead.id, sipConfigId })
                });
                if (res.ok) results.initiated++;
                else results.failed++;
            } catch {
                results.failed++;
            }
        });

        await Promise.all(batchPromises);

        // Delay between batches to avoid SIP flooding
        if (i + maxConcurrent < leads.length) {
            await new Promise(resolve => setTimeout(resolve, 5000)); // 5s between batches
        }
    }

    return NextResponse.json({ success: true, ...results, total: leads.length });
}
