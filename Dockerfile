# TOP500 Explorer
# Software Engineering in Construction Information Systems
# Final Examination
# Student ID: D11505806


# Stage 1 - MySQL Database

FROM mysql:8.4 AS database

USER root

# Prepare directories for dataset import and public key sharing
RUN mkdir -p /var/lib/mysql-files /opt/top500-key \
    && touch /opt/top500-key/mysql-public.pem \
    && chown -R mysql:mysql /var/lib/mysql-files /opt/top500-key

# Copy the original TOP500 dataset
COPY --chown=mysql:mysql --chmod=0644 \
    data/data.tsv \
    /var/lib/mysql-files/data.tsv

# Execute the database implementation and ETL process
COPY --chmod=0644 \
    etl.sql \
    /docker-entrypoint-initdb.d/10-etl.sql

# Configure the application database account
COPY --chmod=0644 \
    docker/20-reader.sql \
    /docker-entrypoint-initdb.d/20-reader.sql

# Prepare the MySQL public key
COPY --chmod=0755 \
    docker/30-public-key.sh \
    /docker-entrypoint-initdb.d/30-public-key.sh


# Stage 2 - Node.js Web Application

FROM node:24-bookworm-slim AS web

# Set the application working directory
WORKDIR /app

# Copy dependency definitions
COPY app/package.json app/package-lock.json ./

# Install production dependencies
RUN npm ci --omit=dev --no-audit --no-fund

# Copy application source code
COPY app/ ./

# Configure the production environment
ENV NODE_ENV=production

# Run the application using a non-root account
USER node

# Application port
EXPOSE 3000

# Start the Express.js server
CMD ["node", "app.js"]