#!/bin/sh

# TOP500 Explorer
# Software Engineering in Construction Information Systems
# Final Examination
# Student ID: D11505806

# Stop execution if a command fails
set -eu

# Copy the MySQL public key into the shared Docker volume
cp /var/lib/mysql/public_key.pem \
   /opt/top500-key/mysql-public.pem

# Allow the web application to read the public key
chmod 0644 /opt/top500-key/mysql-public.pem