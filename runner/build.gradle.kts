plugins {
    java
}

java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}

tasks.jar {
    archiveFileName = "runner.jar"
    manifest { attributes("Main-Class" to "dev.trace.runner.Main") }
}
