import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { AccessToken, RoomServiceClient, SipClient, EgressClient, EncodedFileType } from 'livekit-server-sdk';

export async function POST(req: NextRequest) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!
    );
    const roomService = new RoomServiceClient(
        process.env.LIVEKIT_URL!,
        process.env.LIVEKIT_API_KEY!,
        process.env.LIVEKIT_API_SECRET!
    );
    try {
        const { leadId, sipConfigId, retryOf } = await req.json();

        // 1. Fetch lead + SIP config
        const { data: lead, error: leadErr } = await supabase
            .from('leads')
            .select('*')
            .eq('id', leadId)
            .single();

        const { data: sipConfig, error: sipErr } = await supabase
            .from('sip_configurations')
            .select('*')
            .eq('id', sipConfigId)
            .single();

        if (!lead || !sipConfig) {
            return NextResponse.json({ error: 'Lead or SIP config not found' }, { status: 404 });
        }

        if (lead.status === 'dnc') {
            return NextResponse.json(
                { error: 'ILLEGAL_DIAL_ATTEMPT', message: 'Lead is on Do Not Call list.' },
                { status: 403 }
            );
        }

        // 2. Create call record
        const { data: call, error: callErr } = await supabase
            .from('calls')
            .insert({
                lead_id: leadId,
                agency_id: lead.agency_id,
                sip_config_id: sipConfigId,
                campaign_type: lead.campaign_type,
                status: 'initiated',
                retry_of: retryOf || null
            })
            .select()
            .single();

        if (callErr) throw callErr;

        // 3. Create LiveKit room with metadata
        const roomName = `call-${call!.id}`;
        await roomService.createRoom({
            name: roomName,
            metadata: JSON.stringify({
                call_id: call!.id,
                lead_id: leadId,
            }),
            emptyTimeout: 300,
            maxParticipants: 3,
        });

        // Update call with room name
        await supabase
            .from('calls')
            .update({ livekit_room_name: roomName })
            .eq('id', call!.id);

        // 4. Create SIP participant to dial the lead
        const sipClient = new SipClient(
            process.env.LIVEKIT_URL!,
            process.env.LIVEKIT_API_KEY!,
            process.env.LIVEKIT_API_SECRET!
        );
        await sipClient.createSipParticipant(
            sipConfig.livekit_trunk_id,       // Your Vobiz.ai trunk registered in LiveKit
            `sip:${lead.phone}@${sipConfig.vobiz_sip_domain}`,
            roomName,
            {
                participantIdentity: `lead-${lead.id}`,
                participantName: lead.first_name,
            }
        );
        // Add recording egress if configured
        if (process.env.SUPABASE_S3_ACCESS_KEY && process.env.SUPABASE_S3_SECRET) {
            const egressClient = new EgressClient(
                process.env.LIVEKIT_URL!,
                process.env.LIVEKIT_API_KEY!,
                process.env.LIVEKIT_API_SECRET!
            );
            await egressClient.startRoomCompositeEgress(roomName, {
                file: {
                    fileType: EncodedFileType.OGG,
                    filepath: `recordings/${call!.id}.ogg`,
                    output: {
                        case: 's3',
                        value: {
                            accessKey: process.env.SUPABASE_S3_ACCESS_KEY!,
                            secret: process.env.SUPABASE_S3_SECRET!,
                            bucket: 'CRM-recordings', // The bucket you created in Supabase
                            endpoint: `https://${new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host}/storage/v1/s3`
                        }
                    }
                } as any
            });
        }

        return NextResponse.json({
            success: true,
            callId: call!.id,
            roomName,
        });

    } catch (err: any) {
        console.error("Initiate call error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
