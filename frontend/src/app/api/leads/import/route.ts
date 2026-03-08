import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import Papa from 'papaparse';

export async function POST(req: NextRequest) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!
    );
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;
        const agencyId = formData.get('agencyId') as string;
        const campaignType = formData.get('campaignType') as string;
        const sipConfigId = formData.get('sipConfigId') as string;

        const text = await file.text();

        // Parse CSV
        const { data: rows } = Papa.parse(text, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (h) => h.toLowerCase().replace(/\\s+/g, '_')
        });

        // Normalize and validate rows
        const leads = (rows as any[]).map(row => ({
            agency_id: agencyId,
            first_name: row.first_name || row.firstname || row.name?.split(' ')[0] || '',
            last_name: row.last_name || row.lastname || row.name?.split(' ')[1] || '',
            phone: row.phone?.replace(/\\D/g, '') || '',
            email: row.email || null,
            campaign_type: campaignType,
            monthly_premium: row.monthly_premium ? parseFloat(row.monthly_premium) : null,
            draft_date: row.draft_date || null,
            status: 'new',
        })).filter(l => l.first_name && l.phone.length >= 10);

        // Upsert (avoid duplicates by phone+agency)
        const { data, error } = await supabase
            .from('leads')
            .upsert(leads, { onConflict: 'phone,agency_id', ignoreDuplicates: true })
            .select('id');

        if (error) throw error;

        return NextResponse.json({
            success: true,
            imported: data?.length || 0,
            total: leads.length,
            skipped: leads.length - (data?.length ?? 0)
        });
    } catch (err: any) {
        console.error("Lead import error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
