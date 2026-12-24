-- Software Engineering in Construction Information Systems
-- Final Examination
-- TOP500 Explorer
-- Student: Ambrosius Matthew Junius Reynaldo
-- Student ID: D11505806
-- DBMS: MySQL 8.4

-- 1. Database Preparation

-- 1.1 Select the database created during MySQL initialization.
USE top500_db;

-- 1.2 Configure the connection to support UTF-8 characters.
SET NAMES utf8mb4;

-- 2. Physical Database Implementation

-- 2.1 Create the continents table to store unique continent names.
CREATE TABLE IF NOT EXISTS continents (
    continent_id INT AUTO_INCREMENT,
    continent_name VARCHAR(50) NOT NULL,

    PRIMARY KEY (continent_id),

    CONSTRAINT uq_continents_name
        UNIQUE (continent_name)
) ENGINE=InnoDB;

-- 2.2 Create the regions table to store geographical regions.
CREATE TABLE IF NOT EXISTS regions (
    region_id INT AUTO_INCREMENT,
    region_name VARCHAR(100) NOT NULL,

    PRIMARY KEY (region_id),

    CONSTRAINT uq_regions_name
        UNIQUE (region_name)
) ENGINE=InnoDB;

-- 2.3 Create the countries table and associate each country
-- with its geographical region and continent.
CREATE TABLE IF NOT EXISTS countries (
    country_id INT AUTO_INCREMENT,
    country_name VARCHAR(100) NOT NULL,
    continent_id INT NOT NULL,
    region_id INT NOT NULL,

    PRIMARY KEY (country_id),

    CONSTRAINT uq_countries_name
        UNIQUE (country_name),

    CONSTRAINT fk_countries_continent
        FOREIGN KEY (continent_id)
        REFERENCES continents (continent_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_countries_region
        FOREIGN KEY (region_id)
        REFERENCES regions (region_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 2.4 Create the segments table using the original numeric
-- classification codes identified in the source dataset.
CREATE TABLE IF NOT EXISTS segments (
    segment_id INT NOT NULL,
    segment_name VARCHAR(50) NOT NULL,

    PRIMARY KEY (segment_id),

    CONSTRAINT uq_segments_name
        UNIQUE (segment_name)
) ENGINE=InnoDB;

-- 2.5 Create the manufacturers table to store standardized
-- manufacturer names.
CREATE TABLE IF NOT EXISTS manufacturers (
    manufacturer_id INT AUTO_INCREMENT,
    manufacturer_name VARCHAR(100) NOT NULL,

    PRIMARY KEY (manufacturer_id),

    CONSTRAINT uq_manufacturers_name
        UNIQUE (manufacturer_name)
) ENGINE=InnoDB;

-- 2.6 Create the ranking_lists table to store publication
-- identifiers, years, and months.
CREATE TABLE IF NOT EXISTS ranking_lists (
    list_id INT NOT NULL,
    publication_year SMALLINT NOT NULL,
    publication_month TINYINT NOT NULL,

    PRIMARY KEY (list_id),

    CONSTRAINT uq_ranking_lists_publication
        UNIQUE (publication_year, publication_month),

    CONSTRAINT chk_ranking_lists_month
        CHECK (publication_month IN (6, 11)),

    CONSTRAINT chk_ranking_lists_year
        CHECK (publication_year > 0)
) ENGINE=InnoDB;

-- 2.7 Create the sites table to store permanent hosting site
-- identities and their associated countries.
CREATE TABLE IF NOT EXISTS sites (
    site_id INT NOT NULL,
    country_id INT NOT NULL,

    PRIMARY KEY (site_id),

    CONSTRAINT fk_sites_country
        FOREIGN KEY (country_id)
        REFERENCES countries (country_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 2.8 Create the supercomputers table to preserve the original
-- unique system identifiers across multiple publications.
CREATE TABLE IF NOT EXISTS supercomputers (
    system_id INT NOT NULL,

    PRIMARY KEY (system_id)
) ENGINE=InnoDB;

-- 2.9 Create the associative table between sites and publications.
-- Site names and segment classifications are preserved separately
-- for each publication.
CREATE TABLE IF NOT EXISTS site_listings (
    list_id INT NOT NULL,
    site_id INT NOT NULL,
    site_name VARCHAR(255) NOT NULL,
    segment_id INT NOT NULL,

    PRIMARY KEY (list_id, site_id),

    CONSTRAINT fk_site_listings_list
        FOREIGN KEY (list_id)
        REFERENCES ranking_lists (list_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CONSTRAINT fk_site_listings_site
        FOREIGN KEY (site_id)
        REFERENCES sites (site_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CONSTRAINT fk_site_listings_segment
        FOREIGN KEY (segment_id)
        REFERENCES segments (segment_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    INDEX idx_site_listings_site_list (
        site_id,
        list_id
    ),

    INDEX idx_site_listings_list_segment (
        list_id,
        segment_id
    )
) ENGINE=InnoDB;

-- 2.10 Create the associative table between supercomputers
-- and publications to preserve historical rankings,
-- performance measurements, and hardware configurations.
CREATE TABLE IF NOT EXISTS rankings (
    list_id INT NOT NULL,
    system_id INT NOT NULL,
    rank_position SMALLINT NOT NULL,
    site_id INT NOT NULL,
    manufacturer_id INT NOT NULL,
    computer_description VARCHAR(255) NOT NULL,
    rmax DECIMAL(18,1) NOT NULL,
    rpeak DECIMAL(18,1) NOT NULL,
    year_appear SMALLINT NOT NULL,
    total_cores INT NOT NULL,

    PRIMARY KEY (list_id, system_id),

    CONSTRAINT uq_rankings_list_position
        UNIQUE (list_id, rank_position),

    CONSTRAINT fk_rankings_list
        FOREIGN KEY (list_id)
        REFERENCES ranking_lists (list_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CONSTRAINT fk_rankings_system
        FOREIGN KEY (system_id)
        REFERENCES supercomputers (system_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CONSTRAINT fk_rankings_manufacturer
        FOREIGN KEY (manufacturer_id)
        REFERENCES manufacturers (manufacturer_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_rankings_site_listing
        FOREIGN KEY (list_id, site_id)
        REFERENCES site_listings (list_id, site_id)
        ON UPDATE RESTRICT
        ON DELETE RESTRICT,

    CONSTRAINT chk_rankings_position
        CHECK (rank_position BETWEEN 1 AND 500),

    CONSTRAINT chk_rankings_rmax
        CHECK (rmax > 0),

    CONSTRAINT chk_rankings_rpeak
        CHECK (rpeak > 0),

    CONSTRAINT chk_rankings_cores
        CHECK (total_cores > 0),

    CONSTRAINT chk_rankings_year_appear
        CHECK (year_appear > 0),

    INDEX idx_rankings_system_list (
        system_id,
        list_id
    ),

    INDEX idx_rankings_list_site (
        list_id,
        site_id
    )
) ENGINE=InnoDB;

-- 3. Data Extraction

-- 3.1 Remove the temporary staging table if it already exists
-- in the current database session.
DROP TEMPORARY TABLE IF EXISTS staging_top500;

-- 3.2 Create a temporary staging table containing all 17 original
-- attributes before loading the normalized database tables.
CREATE TEMPORARY TABLE staging_top500 (
    list_id INT NOT NULL,
    publication_year SMALLINT NOT NULL,
    publication_month TINYINT NOT NULL,
    rank_position SMALLINT NOT NULL,
    system_id INT NOT NULL,
    manufacturer_name VARCHAR(255) NOT NULL,
    computer_description TEXT NOT NULL,
    rmax DECIMAL(18,1) NOT NULL,
    rpeak DECIMAL(18,1) NOT NULL,
    country_name VARCHAR(255) NOT NULL,
    year_appear SMALLINT NOT NULL,
    total_cores INT NOT NULL,
    segment_value VARCHAR(100) NOT NULL,
    site_id INT NOT NULL,
    site_name VARCHAR(255) NOT NULL,
    region_name VARCHAR(255) NOT NULL,
    continent_name VARCHAR(100) NOT NULL,

    PRIMARY KEY (list_id, system_id),

    UNIQUE KEY uq_staging_list_position (
        list_id,
        rank_position
    )
) ENGINE=InnoDB;

-- 3.3 Extract the original tab-separated dataset into the staging
-- table and exclude the first row containing column headers.
LOAD DATA INFILE '/var/lib/mysql-files/data.tsv'
INTO TABLE staging_top500
CHARACTER SET utf8mb4
FIELDS TERMINATED BY '\t'
ESCAPED BY ''
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(
    list_id,
    publication_year,
    publication_month,
    rank_position,
    system_id,
    manufacturer_name,
    computer_description,
    rmax,
    rpeak,
    country_name,
    year_appear,
    total_cores,
    segment_value,
    site_id,
    site_name,
    region_name,
    @continent_name
)
SET continent_name =
    TRIM(TRAILING '\r' FROM @continent_name);

-- 3.4 Display any warnings generated during data extraction.
SHOW WARNINGS;

-- 3.5 Verify the number of extracted records and distinct identifiers.
SELECT
    COUNT(*) AS total_records,
    COUNT(DISTINCT list_id) AS total_lists,
    COUNT(DISTINCT system_id) AS total_systems,
    COUNT(DISTINCT site_id) AS total_sites
FROM staging_top500;

-- 3.6 Display the original segment distribution before transformation.
SELECT
    segment_value,
    COUNT(*) AS total_records
FROM staging_top500
GROUP BY segment_value
ORDER BY total_records DESC;

-- 4. Data Transformation

-- 4.1 Remove unnecessary leading and trailing whitespace from
-- textual attributes while preserving their internal content.
UPDATE staging_top500
SET
    manufacturer_name = TRIM(manufacturer_name),
    computer_description = TRIM(computer_description),
    country_name = TRIM(country_name),
    segment_value = TRIM(segment_value),
    site_name = TRIM(site_name),
    region_name = TRIM(region_name),
    continent_name = TRIM(continent_name);

-- 4.2 Standardize equivalent country names.
UPDATE staging_top500
SET country_name =
    CASE country_name
        WHEN 'Korea, South' THEN 'South Korea'
        WHEN 'Czechia' THEN 'Czech Republic'
        ELSE country_name
    END;

-- 4.3 Standardize the geographical region recorded without
-- the UN SDG suffix.
UPDATE staging_top500
SET region_name =
    'Eastern and South-Eastern Asia (UN SDG)'
WHERE region_name =
    'Eastern and South-Eastern Asia';

-- 4.4 Standardize manufacturer capitalization.
UPDATE staging_top500
SET manufacturer_name = 'Dell EMC'
WHERE BINARY manufacturer_name = BINARY 'DELL EMC';

-- 4.5 Transform the numeric segment codes used in 2018 and 2019
-- into the corresponding textual classifications.
-- The mapping was inferred from the 187 common SiteIDs between
-- November 2019 and June 2020.
UPDATE staging_top500
SET segment_value =
    CASE segment_value
        WHEN '1' THEN 'Academic'
        WHEN '3' THEN 'Government'
        WHEN '4' THEN 'Industry'
        WHEN '5' THEN 'Others'
        WHEN '6' THEN 'Research'
        WHEN '7' THEN 'Vendor'
        ELSE segment_value
    END;

-- 4.6 Verify the number of distinct standardized values.
SELECT
    COUNT(*) AS total_records,
    COUNT(DISTINCT continent_name) AS continents,
    COUNT(DISTINCT region_name) AS regions,
    COUNT(DISTINCT country_name) AS countries,
    COUNT(DISTINCT segment_value) AS segments,
    COUNT(DISTINCT manufacturer_name) AS manufacturers
FROM staging_top500;

-- 4.7 Verify the standardized segment distribution.
SELECT
    segment_value,
    COUNT(*) AS total_records
FROM staging_top500
GROUP BY segment_value
ORDER BY total_records DESC;

-- 4.8 Identify segment values that do not belong to the
-- six standardized classifications.
SELECT
    segment_value,
    COUNT(*) AS unmapped_records
FROM staging_top500
WHERE segment_value NOT IN (
    'Academic',
    'Government',
    'Industry',
    'Others',
    'Research',
    'Vendor'
)
GROUP BY segment_value;

-- 4.9 Verify that each standardized SiteID determines one country.
SELECT
    site_id,
    COUNT(DISTINCT country_name) AS country_count
FROM staging_top500
GROUP BY site_id
HAVING COUNT(DISTINCT country_name) > 1;

-- 4.10 Verify the consistency of site names and segment
-- classifications within each publication.
SELECT
    list_id,
    site_id,
    COUNT(DISTINCT site_name) AS site_name_count,
    COUNT(DISTINCT segment_value) AS segment_count
FROM staging_top500
GROUP BY list_id, site_id
HAVING COUNT(DISTINCT site_name) > 1
    OR COUNT(DISTINCT segment_value) > 1;