FROM eclipse-temurin:21-jdk
COPY build/libs/runner.jar /opt/trace/runner.jar
WORKDIR /job
ENTRYPOINT ["java", "-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2", "-XX:-UsePerfData", "-jar", "/opt/trace/runner.jar"]
