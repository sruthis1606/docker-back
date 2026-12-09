FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev
COPY index.js ./
COPY data ./data
EXPOSE 3001
CMD ["npm", "start"]
