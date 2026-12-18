FROM node:26-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN node node_modules/@angular/cli/bin/ng.js build --configuration=production,homeserver

FROM nginx:stable-alpine
LABEL org.opencontainers.image.source="https://github.com/SebastianZins/ReadingJourneyApp"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist/reading-journey/browser/ /usr/share/nginx/html/readingJourney/app/
