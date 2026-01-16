# FROM node:18-alpine

# WORKDIR /app

# COPY package*.json ./

# RUN npm install

# COPY . .

# # Compile TypeScript to JavaScript
# RUN npm run build

# EXPOSE 8000

# # Start the compiled code
# CMD ["node", "dist/index.js"]

FROM node:18-alpine

WORKDIR /app

# Copy package files and install dependencies
# This includes the 'axios' package we added to fix the worker errors
COPY package*.json ./
RUN npm install

# Copy the source code
COPY . .

# Build TypeScript if necessary
RUN npm run build || true

# The start command is overridden in docker-compose.yml
EXPOSE 8000
CMD ["npm", "start"]