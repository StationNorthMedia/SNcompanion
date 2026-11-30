FROM node:20-alpine

WORKDIR /app

# Copy application files
COPY server.js ./
COPY public ./public

EXPOSE 3000

ENV PORT=3000

CMD ["node", "server.js"]
