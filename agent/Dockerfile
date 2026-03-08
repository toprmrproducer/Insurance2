FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY agent.py .
# COPY .env .   # Remove if passing env vars via provider

# LiveKit agents needs this for audio processing
RUN apt-get update && apt-get install -y \
  libopus-dev libopus0 ffmpeg \
  && rm -rf /var/lib/apt/lists/*

CMD ["python", "agent.py", "start"]
