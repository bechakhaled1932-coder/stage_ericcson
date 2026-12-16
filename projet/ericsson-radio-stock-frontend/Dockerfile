# ---------- Étape 1 : build ----------
FROM node:22-alpine AS build
WORKDIR /app

# Dépendances d'abord (cache tant que package*.json ne change pas)
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# En production, le frontend appelle /api (Nginx fait le proxy)
ENV VITE_API_URL=/api
RUN npm run build

# ---------- Étape 2 : runtime ----------
FROM nginx:alpine
# Les fichiers .template sont traités par envsubst au démarrage
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV BACKEND_URL=http://backend:8081
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
