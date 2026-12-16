FROM node:22-slim

WORKDIR /app

# Dépendances d'abord (meilleur cache Docker)
COPY package*.json ./
RUN npm ci

COPY . .

ENV EXPO_NO_TELEMETRY=1
EXPOSE 8081

CMD ["npx", "expo", "start", "--host", "lan"]