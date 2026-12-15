# Build context: the repository root (docker compose does this for you).
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/api/ src/api/
COPY database/ database/
RUN dotnet restore src/api/Nexus.Api/Nexus.Api.csproj
RUN dotnet publish src/api/Nexus.Api/Nexus.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Nexus.Api.dll"]
