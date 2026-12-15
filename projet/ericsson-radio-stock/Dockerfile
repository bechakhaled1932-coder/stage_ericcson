# ---------- Étape 1 : build ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Dépendances d'abord (mises en cache tant que pom.xml ne change pas)
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

# Puis le code source
COPY src ./src
RUN mvn -B -q package -DskipTests

# ---------- Étape 2 : runtime ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Utilisateur non-root
RUN useradd --system --no-create-home spring
USER spring

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]