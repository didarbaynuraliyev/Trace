FROM eclipse-temurin:21-jdk
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-pytest \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 runner \
    && useradd --uid 10001 --gid 10001 --no-create-home --home-dir /tmp --shell /usr/sbin/nologin runner
COPY build/libs/runner.jar /opt/trace/runner.jar
WORKDIR /job
USER 10001:10001
ENTRYPOINT ["timeout", "--signal=KILL", "60", "java", "-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2", "-XX:-UsePerfData", "-jar", "/opt/trace/runner.jar"]
