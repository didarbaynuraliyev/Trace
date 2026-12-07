FROM node:26.14.0-slim AS node
WORKDIR /opt/trace/typescript
RUN npm install --no-audit --no-fund --no-package-lock typescript@7.0.2 \
    && ln -s node_modules/@typescript/typescript-linux-*/lib/tsc tsc \
    && ./tsc --version

FROM eclipse-temurin:21-jdk
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /opt/trace/typescript /opt/trace/typescript
RUN apt-get update \
    && apt-get install -y --no-install-recommends libatomic1 \
    && rm -rf /var/lib/apt/lists/* \
    && node --version && /opt/trace/typescript/tsc --version \
    && groupadd --gid 10001 runner \
    && useradd --uid 10001 --gid 10001 --no-create-home --home-dir /tmp --shell /usr/sbin/nologin runner
COPY build/libs/runner.jar /opt/trace/runner.jar
WORKDIR /job
USER 10001:10001
ENTRYPOINT ["timeout", "--signal=KILL", "60", "java", "-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2", "-XX:-UsePerfData", "-jar", "/opt/trace/runner.jar"]
