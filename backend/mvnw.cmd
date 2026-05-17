@echo off
setlocal
set MAVEN_VERSION=3.9.9
set WRAPPER_DIR=%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%
set MAVEN_HOME=%WRAPPER_DIR%\apache-maven-%MAVEN_VERSION%
set MVN_EXE=%MAVEN_HOME%\bin\mvn.cmd

if exist "%MVN_EXE%" goto run_maven

echo Maven Wrapper: Maven %MAVEN_VERSION% not found. Downloading to %WRAPPER_DIR% ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "New-Item -ItemType Directory -Force -Path '%WRAPPER_DIR%' | Out-Null; $zip='%WRAPPER_DIR%\apache-maven-%MAVEN_VERSION%-bin.zip'; Invoke-WebRequest -Uri 'https://archive.apache.org/dist/maven/maven-3/%MAVEN_VERSION%/binaries/apache-maven-%MAVEN_VERSION%-bin.zip' -OutFile $zip; Expand-Archive -Path $zip -DestinationPath '%WRAPPER_DIR%' -Force"

:run_maven
"%MVN_EXE%" %*
