FROM grafana/k6:latest

ENV NODE_VERSION=20

RUN apk add --no-cache \
    nodejs \
    npm \
    yarn \
    curl \
    bash \
    docker-cli

WORKDIR /app

COPY package.json yarn.lock* ./
RUN yarn install --frozen-lockfile --network-timeout 100000

COPY . .

RUN yarn build

ENTRYPOINT ["tail", "-f", "/dev/null"]
