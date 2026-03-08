module.exports = {
    apps: [
        {
            name: "insurance-livekit-agent",
            script: "agent.py",
            interpreter: "python3",
            args: "start",
            env: {
                LIVEKIT_URL: "wss://abc-dtz1tiod.livekit.cloud",
                LIVEKIT_API_KEY: "APIeRZT3ov3r5p7",
                LIVEKIT_API_SECRET: "4RhkEhXdX2zzgivVlUfmuittkL2bhTONnSgseTCImFe",
                GOOGLE_API_KEY: "AIzaSyC2ADsR1l5YYn7j3AKQ22fEPAxLQQle2AI",
                SUPABASE_URL: "https://xsqretsiqbcyaqyodajo.supabase.co",
                SUPABASE_SERVICE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzcXJldHNpcWJjeWFxeW9kYWpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4NjY5MDUsImV4cCI6MjA4ODQ0MjkwNX0.njQKdKtQ2J7wAUrMJUbhzs1M2hXEVfWTxKrvI7r6VXo",
            },
            restart_delay: 5000,
            max_restarts: 10,
        }
    ]
};
