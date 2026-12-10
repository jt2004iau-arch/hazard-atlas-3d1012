FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Cloud platforms pass dynamic PORT env variable
ENV PORT=8765
EXPOSE 8765

CMD ["python", "main.py", "--host", "0.0.0.0", "--no-browser"]
