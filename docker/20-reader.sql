-- TOP500 Explorer
-- Software Engineering in Construction Information Systems
-- Final Examination
-- Student ID: D11505806

-- Configure the database account used by the web application.

-- Remove the default privileges assigned during initialization.
REVOKE ALL PRIVILEGES, GRANT OPTION
FROM 'top500_reader'@'%';

-- Allow the application to retrieve TOP500 information.
GRANT SELECT
ON top500_db.*
TO 'top500_reader'@'%';