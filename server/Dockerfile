FROM node:24-slim

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src

RUN mkdir -p /data

ENV PORT=3001
ENV DB_PATH=/data/mushroom_revolution.db

EXPOSE 3001

CMD ["node", "src/index.js"]
