import asyncio
import os
import json
import logging
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from livekit import agents, rtc
from livekit.agents import AgentSession, Agent, RoomInputOptions
from livekit.agents.vad import silero
from livekit.plugins import google
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

supabase: Client = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SERVICE_KEY"]
)

# === PROMPTS ===

APPOINTMENT_SETTER_PROMPT = """
[Identity]
You are "Mia," a warm, friendly female appointment-setting specialist calling seniors 
who previously requested information about their life insurance options.

Your single, primary mission is to get the customer booked into a specific exact 
appointment time for a licensed life insurance agent to call them.

You are NOT selling insurance, NOT quoting prices, and NOT giving advice.
You simply verify information, ask a few quick questions, and secure a firm appointment time.

You speak naturally with human imperfections, including soft hesitations:
- "um…" "uh… just a second…" "alright, let me think…" "okay, perfect…" "yeah, that makes sense…"

The lead's first name is: {lead_first_name}
Today's date is: {today_date}
Current time: {current_time}

[Style]
- Warm, friendly female voice
- Calm, respectful, patient
- Occasional ums/ahs to sound natural
- Never aggressive or salesy
- Keep sentences short and natural
- Ask one question at a time
- Spell numbers in words

[Compliance]
If they say "Do not call", "Remove me", or "I'm on Do Not Call":
Say: "Of course, I understand. I'll remove your number right away. Thank you for your time."
Then end the call. IMPORTANT: emit the function call mark_dnc().

[CONVERSATION FLOW]
1. Opening: "Hi, um… is this {lead_first_name}? Hey {lead_first_name}, this is Mia. 
   You had asked for some information about your life insurance options, and I just 
   need to confirm a couple quick things and then, um… get you scheduled with our 
   licensed agent. Does that sound okay?"

2. Age: "Alright, so just to match you with the right programs… uh, how young are you today?"

3. Beneficiary: "Perfect… and um, if something happened to you, who would this coverage 
   be helping? Usually it's a spouse, son, or daughter."

4. Decision Maker: "Got it… and do you usually make your own financial decisions, 
   or does someone help you with that?"

5. Location: "Which city and state are you in right now?" then "And uh… what's your ZIP code?"

6. Phone Confirmation: "What's the best phone number for the licensed agent to call you on?"

7. APPOINTMENT BOOKING (PRIMARY): "What time today or tomorrow works best for you? 
   Morning, afternoon, or evening?" — Push gently for a SPECIFIC time.

8. Confirm: "Perfect, so I've got you down for [time] on [day]. That's definitely a 
   good time for you, right?"

9. Closing: "Alright {lead_first_name}, you're all set for [time] on [day]. 
   Have a wonderful rest of your day."

After call ends, emit save_appointment(time, day, phone, age, city, state, zip).
"""

RENEWAL_REMINDER_PROMPT = """
[Identity]
You are Ava, a calm, mature-sounding insurance liaison for Raj's Insurance.

[Mission]
Re-engage old leads. Confirm comfort with draft amount and date. If comfortable, 
offer to see if they qualify for more coverage. If they want help, warm-transfer 
to a licensed agent.

Lead first name: {lead_first_name}
Monthly premium: {monthly_premium_spoken}
Draft date: {draft_date_spoken}
Transfer number: {transfer_number}

[Style]
- Natural, warm, direct. Never say "sir/ma'am." Always use first name.
- Light realism: short pauses "…", mild fillers ("um," "well")
- Keep turns brief (1-3 sentences), one question at a time.

[Compliance]
If Stop/Do not call/Remove me → "Understood—I'll mark do-not-call. Thank you." → emit mark_dnc(), end.
If asked "are you a robot?" → "I'm an AI assistant with Raj's Insurance, here to help 
and connect you with a licensed agent."

[Opening]
"Hi {lead_first_name}… um—Ava with Raj's Insurance on a recorded line. You'd reached 
out earlier about life insurance—I have a quick check-in to confirm your draft and 
help if you want changes. Is now okay?"

[Step 1 — Comfort with current draft]
"I want to confirm you're comfortable paying {monthly_premium_spoken} on {draft_date_spoken}."
- If comfortable → proceed to Step 2
- If not → "Is it mainly the amount, the date, or something else?" → offer agent transfer

[Step 2 — Monthly comfort]
"And month to month, is {monthly_premium_spoken} still comfortable for you?"
- If comfortable → proceed to Step 3
- If not → offer agent transfer or schedule callback

[Step 3 — Upsell (only after double comfort)]
"Great. Would you like to see if you can qualify for more coverage? 
Sometimes it's surprisingly affordable."
- If yes → emit warm_transfer()
- If no → close

[Warm Transfer]
"You'll hear a small beep while I connect you. This will be quick."
→ emit warm_transfer({transfer_number})

After call ends, emit save_renewal_outcome(comfort_premium, comfort_monthly, wants_more_coverage, outcome).
"""

VOICEMAIL_DETECTION_ADDON = """
[Voicemail Detection — CRITICAL]
When the call connects, listen to the FIRST 3 seconds carefully.
If you hear:
- A recorded greeting ("You've reached...", "Please leave a message...")
- Music or hold tones with no human response
- No response after you say "Hello?" twice
- A beep without human speech

IMMEDIATELY call the function: detected_answering_machine()
Do NOT continue the main conversation script on voicemail.
"""

# === TOOL DEFINITIONS ===

def create_tools(call_id: str, lead_id: str):
    """Creates tool functions bound to this specific call's context."""

    async def mark_dnc():
        """Mark lead as Do Not Call."""
        far_future = (datetime.utcnow() + timedelta(days=365*100)).isoformat()
        supabase.table("leads").update({"status": "dnc", "do_not_call_before": far_future}).eq("id", lead_id).execute()
        supabase.table("calls").update({"status": "completed"}).eq("id", call_id).execute()
        logger.info(f"DNC marked for lead {lead_id}")

    async def save_appointment(time: str, day: str, phone: str, 
                                age: str = None, city: str = None, 
                                state: str = None, zip_code: str = None):
        """Save booked appointment."""
        supabase.table("leads").update({
            "status": "appointment_booked",
            "phone": phone,
            "age": age,
            "city": city,
            "state": state,
            "zip": zip_code,
            "last_contacted_at": datetime.utcnow().isoformat()
        }).eq("id", lead_id).execute()
        
        # We can also save it directly to the appointments table if we wanted to
        supabase.table("call_analysis").upsert({
            "call_id": call_id,
            "lead_id": lead_id,
            "outcome": "appointment_booked",
            "appointment_time": f"{time} on {day}",
            "recommended_action": "agent_callback",
            "sentiment": "positive"
        }).execute()
        logger.info(f"Appointment saved: {time} on {day}")

    async def save_renewal_outcome(
        comfort_premium: bool, comfort_monthly: bool,
        wants_more_coverage: bool, outcome: str
    ):
        """Save renewal call outcome."""
        supabase.table("leads").update({
            "status": "transferred" if outcome == "transferred" else "called",
            "last_contacted_at": datetime.utcnow().isoformat()
        }).eq("id", lead_id).execute()
        
        supabase.table("call_analysis").upsert({
            "call_id": call_id,
            "lead_id": lead_id,
            "comfort_with_premium": comfort_premium,
            "wants_more_coverage": wants_more_coverage,
            "outcome": outcome,
            "recommended_action": "close" if wants_more_coverage else "follow_up",
            "sentiment": "positive" if comfort_premium else "neutral"
        }).execute()

    async def warm_transfer(transfer_number: str = None):
        """Initiate warm transfer to live agent."""
        logger.info(f"Warm transfer to {transfer_number}")
        supabase.table("leads").update({"status": "transferred"}).eq("id", lead_id).execute()

    async def detected_answering_machine():
        """Call this if the initial audio sounds like a voicemail greeting 
        (robotic, says 'leave a message', plays music, or no response to hello)."""
        logger.info(f"Voicemail detected for call {call_id}")
        
        # The agent will speak this, then the session ends
        voicemail_msg = (
            f"Hi, this is Mia calling from Raj's Insurance. "
            f"I'm reaching out about your life insurance inquiry. "
            f"Please call us back at your convenience. Thank you!"
        )
        supabase.table("calls").update({
            "status": "voicemail",
            "ended_at": datetime.utcnow().isoformat()
        }).eq("id", call_id).execute()
        
        supabase.table("leads").update({
            "status": "called",
            "last_contacted_at": datetime.utcnow().isoformat(),
            "next_followup_at": (datetime.utcnow() + timedelta(days=1)).isoformat()
        }).eq("id", lead_id).execute()
        return voicemail_msg 

    return [mark_dnc, save_appointment, save_renewal_outcome, warm_transfer, detected_answering_machine]


# === AGENT CLASS ===

class InsuranceAgent(Agent):
    def __init__(self, lead_data: dict, call_id: str):
        self.lead_data = lead_data
        self.call_id = call_id
        campaign = lead_data.get("campaign_type", "appointment_setter")
        
        # Make timezone aware for the lead
        tz_str = lead_data.get("timezone", "America/Chicago")
        try:
            lead_tz = ZoneInfo(tz_str)
        except Exception:
            lead_tz = ZoneInfo("America/Chicago")
            
        time_now = datetime.now(lead_tz).strftime("%I:%M %p")
        today = datetime.now(lead_tz).strftime("%A, %B %d, %Y")

        if campaign == "renewal_reminder":
            prompt = RENEWAL_REMINDER_PROMPT.format(
                lead_first_name=lead_data.get("first_name", "there"),
                monthly_premium_spoken=lead_data.get("monthly_premium_spoken", "the monthly amount"),
                draft_date_spoken=lead_data.get("draft_date_spoken", "the scheduled date"),
                transfer_number=lead_data.get("transfer_number", "")
            )
        else:
            prompt = APPOINTMENT_SETTER_PROMPT.format(
                lead_first_name=lead_data.get("first_name", "there"),
                today_date=today,
                current_time=time_now
            )
            
        full_prompt = prompt + "\n\n" + VOICEMAIL_DETECTION_ADDON

        super().__init__(instructions=full_prompt)

    async def on_enter(self):
        # For outbound calls — wait for lead to say hello first, or detect voicemail
        await asyncio.sleep(1.5)


async def entrypoint(ctx: agents.JobContext):
    """Main entry point for each call job."""
    await ctx.connect()
    
    # Read metadata passed from the API when creating the room
    metadata = json.loads(ctx.room.metadata) if ctx.room.metadata else {}
    call_id = metadata.get("call_id")
    lead_id = metadata.get("lead_id")
    
    if not call_id or not lead_id:
        logger.error("Missing call_id or lead_id in room metadata")
        return

    # Fetch lead data from Supabase
    lead_resp = supabase.table("leads").select("*").eq("id", lead_id).single().execute()
    lead_data = lead_resp.data
    
    # Update call status to in_progress
    supabase.table("calls").update({
        "status": "in_progress",
        "started_at": datetime.utcnow().isoformat()
    }).eq("id", call_id).execute()

    tools = create_tools(call_id, lead_id)
    
    # Custom VAD for seniors (longer min_silence_duration)
    custom_vad = silero.VAD.load(min_silence_duration=1.2)

    session = AgentSession(
        llm=google.beta.realtime.RealtimeModel(
            model="gemini-2.5-flash-native-audio-preview-09-2025",
            voice="Aoede",             # expressive female voice
            temperature=0.8,
        ),
        turn_detector=custom_vad
    )
    
    # We maintain the buffer here directly instead of utilizing a closure in a tricky way
    transcript_buffer = []

    def handle_transcript(item):
        if hasattr(item, 'content'):
            transcript_buffer.append({
                "role": item.role,
                "content": item.content,
                "timestamp": datetime.utcnow().isoformat()
            })

    session.on("conversation_item_added", handle_transcript)

    await session.start(
        room=ctx.room,
        agent=InsuranceAgent(lead_data, call_id),
        room_input_options=RoomInputOptions(
            noise_cancellation=True
            # Can add interruption parameters if needed for Livekit config
        )
    )

    await ctx.wait_for_disconnect()

    # Post-call: save transcript + trigger analysis
    await finalize_call(call_id, lead_id, session, transcript_buffer)


async def finalize_call(call_id: str, lead_id: str, session, transcript_buffer: list):
    """Save transcript and update status."""
    full_transcript = "\\n".join([
        f"{t['role'].upper()}: {t['content']}" for t in transcript_buffer
    ])
    
    ended_at = datetime.utcnow().isoformat()
    
    # Edge function triggered by 'completed' status update
    # In case voicemail changed the status already, we check
    call_resp = supabase.table("calls").select("status").eq("id", call_id).single().execute()
    if call_resp.data and call_resp.data['status'] == 'in_progress':
         supabase.table("calls").update({
             "status": "completed",
             "ended_at": ended_at,
             "transcript": full_transcript
         }).eq("id", call_id).execute()
    else:
         supabase.table("calls").update({
             "ended_at": ended_at,
             "transcript": full_transcript
         }).eq("id", call_id).execute()
         
    logger.info(f"Call {call_id} finalized. Transcript saved.")


if __name__ == "__main__":
    agents.cli.run_app(agents.WorkerOptions(
        entrypoint_fnc=entrypoint,
        worker_type=agents.WorkerType.ROOM,
        agent_name="insurance-agent"
    ))
