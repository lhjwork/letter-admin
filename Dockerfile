FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# 빌드 때 박히는 값(Vite). 사용자 사이트 주소 — 다이어리 인쇄 화면·광고 링크가 여기로 간다. 비우면 코드 기본값(https://letter.seoul.kr)
ARG VITE_APP_URL
ENV VITE_APP_URL=$VITE_APP_URL
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
