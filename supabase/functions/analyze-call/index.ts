import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')!;

serve(async (req) => {
  // Secure the Edge Function Trigger
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { record } = await req.json(); // DB webhook payload

  if (record.status !== 'completed' || !record.transcript) {
    return new Response('skipped', { status: 200 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_KEY')!;

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Update analysis status to processing
  await supabase.from('calls').update({ analysis_status: 'processing' }).eq('id', record.id);

  try {
    // Analyze with Gemini Flash (standard, not Live)
    const analysisPrompt = `
You are an insurance CRM analyst. Analyze this call transcript and return ONLY valid JSON.

Transcript:
${record.transcript}

Return this exact JSON structure:
{
  "sentiment": "positive" | "neutral" | "negative",
  "outcome": "appointment_booked" | "transferred" | "not_interested" | "dnc" | "callback_scheduled" | "voicemail" | "ineligible",
  "appointment_time": "string or null",
  "comfort_with_premium": true | false | null,
  "wants_more_coverage": true | false | null,
  "recommended_action": "agent_callback" | "follow_up" | "close" | "dnc" | "no_action",
  "summary": "2-3 sentence summary of the call outcome",
  "should_continue_calling": true | false
}
`;

    const geminiRes = await fetch(
      \`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=\${GEMINI_API_KEY}\`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: analysisPrompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    if (!geminiRes.ok) {
      throw new Error(`Gemini API error: ${geminiRes.statusText}`);
    }

    const geminiData = await geminiRes.json();
    let text = geminiData.candidates[0].content.parts[0].text;
    
    // Clean up potential markdown formatting wrap from gemini
    if (text.startsWith('\`\`\`json')) {
      text = text.replace(/^\`\`\`json/, '').replace(/\`\`\`$/, '').trim();
    } else if (text.startsWith('\`\`\`')) {
      text = text.replace(/^\`\`\`/, '').replace(/\`\`\`$/, '').trim();
    }

    const analysis = JSON.parse(text);

    // Save analysis
    await supabase.from('call_analysis').upsert({
      call_id: record.id,
      lead_id: record.lead_id,
      ...analysis,
      raw_analysis: analysis
    });

    // Update lead status based on analysis
    const leadUpdate: Record<string, any> = {
      status: analysis.outcome === 'dnc' ? 'dnc' : 
              analysis.outcome === 'appointment_booked' ? 'appointment_booked' :
              analysis.outcome === 'transferred' ? 'transferred' : 'called',
      last_contacted_at: new Date().toISOString()
    };
    
    if (analysis.outcome === 'dnc') {
      const farFuture = new Date();
      farFuture.setFullYear(farFuture.getFullYear() + 100);
      leadUpdate.do_not_call_before = farFuture.toISOString();
    }

    await supabase.from('leads').update(leadUpdate).eq('id', record.lead_id);

    // Mark analysis done
    await supabase.from('calls').update({ analysis_status: 'done' }).eq('id', record.id);

    return new Response(JSON.stringify({ success: true, analysis }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error("Analysis failed:", error);
    
    // Increment retries on failure
    await supabase.from('calls').update({ 
      analysis_status: 'failed',
      analysis_retries: (record.analysis_retries || 0) + 1
    }).eq('id', record.id);
    
    return new Response(JSON.stringify({ error: "Analysis failed", details: String(error) }), { status: 500 });
  }
});
