import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { WebhookReceiver } from 'livekit-server-sdk';

export async function POST(req: NextRequest) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!
    );

    const receiver = new WebhookReceiver(
        process.env.LIVEKIT_API_KEY!,
        process.env.LIVEKIT_API_SECRET!
    );

    try {
        const bodyText = await req.text();
        const authHeader = req.headers.get('Authorization');

        if (!authHeader) {
            return new NextResponse('Unauthorized', { status: 401 });
        }

        const event = await receiver.receive(bodyText, authHeader);

        if (event.event === 'room_finished') {
            const roomName = event.room?.name;
            if (roomName && roomName.startsWith('call-')) {
                const callId = roomName.replace('call-', '');

                // Prevent Zombie Calls: mark as failed if still 'in_progress'
                const { data: call } = await supabase
                    .from('calls')
                    .select('status')
                    .eq('id', callId)
                    .single();

                if (call && call.status === 'in_progress') {
                    console.log(`LiveKit room ${roomName} finished, but call was still in_progress. Marking failed.`);
                    await supabase.from('calls').update({
                        status: 'failed',
                        ended_at: new Date().toISOString()
                    }).eq('id', callId);
                }
            }
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Webhook processing error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
