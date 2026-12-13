FROM node:24.18.0-alpine As base

FROM base As development
WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5000

CMD ["npm", "run" , "start-dev"]

FROM base As production
WORKDIR /app

COPY package*.json ./
# RUN npm install --only=production
RUN npm ci --omit=dev
COPY . .
  EXPOSE 5000
  CMD ["npm", "start"]
