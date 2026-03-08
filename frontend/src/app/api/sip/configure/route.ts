import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SipClient } from 'livekit-server-sdk';
import { SIPTransport } from '@livekit/protocol';

export async function POST(req: NextRequest) {
    const {
        label, vobizTrunkId, vobizSipDomain,
        vobizUsername, vobizPassword, phoneNumber, agencyId
    } = await req.json();

    const sipClient = new SipClient(
        process.env.LIVEKIT_URL!,
        process.env.LIVEKIT_API_KEY!,
        process.env.LIVEKIT_API_SECRET!
    );

    try {
        // Register Vobiz.ai trunk in LiveKit
        const trunk = await sipClient.createSipOutboundTrunk(
            label,
            vobizSipDomain,
            [phoneNumber],
            {
                transport: SIPTransport.SIP_TRANSPORT_UDP,
                authUsername: vobizUsername,
                authPassword: vobizPassword,
            }
        );

        // Save to Supabase
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_KEY!
        );

        const { data, error } = await supabase
            .from('sip_configurations')
            .insert({
                agency_id: agencyId,
                label,
                vobiz_trunk_id: vobizTrunkId,
                vobiz_sip_domain: vobizSipDomain,
                vobiz_username: vobizUsername,
                vobiz_password: vobizPassword,
                livekit_trunk_id: trunk.sipTrunkId,
                phone_number: phoneNumber,
            })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, sipConfig: data });
    } catch (err: any) {
        console.error("SIP Config error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
