FROM mcr.microsoft.com/dotnet/sdk:10.0 AS harness
WORKDIR /src
COPY src/main/resources/harness/csharp/TraceHarness.csproj ./
RUN rid="linux-$(uname -m | sed 's/x86_64/x64/;s/aarch64/arm64/')" \
    && dotnet restore -r "$rid" -p:PublishReadyToRun=true
COPY src/main/resources/harness/csharp/*.cs ./
RUN rid="linux-$(uname -m | sed 's/x86_64/x64/;s/aarch64/arm64/')" \
    && dotnet publish -c Release -r "$rid" --self-contained false --no-restore -p:PublishReadyToRun=true -o /out \
    && mkdir /out/ref \
    && cp /usr/share/dotnet/packs/Microsoft.NETCore.App.Ref/*/ref/net10.0/*.dll /out/ref/

FROM eclipse-temurin:21-jdk
COPY --from=harness /usr/share/dotnet/dotnet /usr/share/dotnet/dotnet
COPY --from=harness /usr/share/dotnet/host /usr/share/dotnet/host
COPY --from=harness /usr/share/dotnet/shared/Microsoft.NETCore.App /usr/share/dotnet/shared/Microsoft.NETCore.App
COPY --from=harness /out /opt/trace/csharp
RUN ln -s /usr/share/dotnet/dotnet /usr/local/bin/dotnet \
    && groupadd --gid 10001 runner \
    && useradd --uid 10001 --gid 10001 --no-create-home --home-dir /tmp --shell /usr/sbin/nologin runner
ENV DOTNET_ROOT=/usr/share/dotnet \
    DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_NOLOGO=1 \
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1
COPY build/libs/runner.jar /opt/trace/runner.jar
WORKDIR /job
USER 10001:10001
ENTRYPOINT ["timeout", "--signal=KILL", "60", "java", "-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2", "-XX:-UsePerfData", "-jar", "/opt/trace/runner.jar"]
