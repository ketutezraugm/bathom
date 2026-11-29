# Build from the repo root: docker build -f apps/pay-agent/Dockerfile -t bathom-pay-agent .
FROM node:24-slim
WORKDIR /app
COPY . .
RUN npm ci
# journal.json lives on a mounted volume so a restart resumes
RUN mkdir -p /var/lib/bathom && chown node:node /var/lib/bathom
ENV NODE_ENV=production
USER node
CMD ["npm", "run", "start", "-w", "apps/pay-agent"]
