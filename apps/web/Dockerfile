# Purpose: production container for the Northstar Invest web frontend.
# Builds the Vite bundle, then serves it as static files from nginx with
# SPA fallback. Set VITE_API_BASE at build time to the deployed API origin.
FROM node:20-alpine AS build
WORKDIR /src
ARG VITE_API_BASE=""
ENV VITE_API_BASE=$VITE_API_BASE
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Shared contracts live outside apps/web in the monorepo; the compose build
# context is the repo root, so copy them in before building.
COPY --from=shared . /packages/shared/src/
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 80
