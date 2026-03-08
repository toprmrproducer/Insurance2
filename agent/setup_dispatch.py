import asyncio
import os
from livekit import api
from dotenv import load_dotenv

load_dotenv()

async def setup():
    lkapi = api.LiveKitAPI(
        url=os.environ.get("LIVEKIT_URL"),
        api_key=os.environ.get("LIVEKIT_API_KEY"),
        api_secret=os.environ.get("LIVEKIT_API_SECRET")
    )
    
    request = api.CreateSIPDispatchRuleRequest(
        rule=api.SIPDispatchRule(
            dispatch_rule_individual=api.SIPDispatchRuleIndividual(
                room_prefix="call-",
            ),
        ),
        name="Insurance Agent Dispatch",
        room_config=api.RoomConfiguration(
            agents=[
                api.RoomAgentDispatch(
                    agent_name="insurance-agent",  # must match WorkerOptions name
                )
            ]
        )
    )
    dispatch = await lkapi.sip.create_sip_dispatch_rule(request)
    print(f"Dispatch rule created: {dispatch.sip_dispatch_rule_id}")
    await lkapi.aclose()

if __name__ == "__main__":
    asyncio.run(setup())
