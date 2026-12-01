FROM node:20-alpine

WORKDIR /app

# Systemabhängigkeiten für universelle STT-Audio-Konvertierung (ffmpeg) & ZIP-Companion-Import (python3)
RUN apk add --no-cache ffmpeg python3

# Anwendungscode, Backend-Module, Daten & Werkzeuge kopieren
COPY server.js ./
COPY src ./src
COPY data ./data
COPY tools ./tools
COPY public ./public

RUN mkdir -p /app/storage /app/logs

EXPOSE 3000 3443

ENV PORT=3000

CMD ["node", "server.js"]
