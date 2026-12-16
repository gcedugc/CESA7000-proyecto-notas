FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY src/ ./src/
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
