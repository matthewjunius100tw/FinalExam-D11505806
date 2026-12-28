# TOP500 Explorer

**Software Engineering in Construction Information Systems · Final Exam**<br>
Ambrosius Matthew Junius Reynaldo · **D11505806**<br>
National Taiwan University of Science and Technology

Explore 9,000 ranking records from 18 TOP500 publications. Start with a global overview, find a system by rank, follow its history, or compare its recorded specifications across publications.

## Quick Start

Install Git and start Docker Desktop with Linux containers, or use Docker Engine with Docker Compose v2. The first build needs internet access. Make sure local port 3000 is available.

Open a terminal **inside an empty folder** and run these two commands. The final dot clones the repository into the current folder.

```bash
git clone https://github.com/matthewjunius100tw/FinalExam-D11505806.git .
docker compose up
```

Leave the terminal open. When the web service prints `MySQL connection successful.`, open **[TOP500 Explorer](http://localhost:3000/)**. The [health endpoint](http://localhost:3000/health) should report `"database":"connected"`.

Docker installs the dependencies during the build. On first startup, MySQL creates the database and imports the bundled dataset automatically. No separate Node.js or MySQL installation, manual SQL import or environment file is required.

**Already cloned the repository?** Run `docker compose up` from the folder containing [compose.yaml](compose.yaml).

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Dataset Description](#2-dataset-description)
3. [Software Requirements](#3-software-requirements)
4. [Database Design and Normalization](#4-database-design-and-normalization)
5. [Database Implementation and ETL](#5-database-implementation-and-etl)
6. [Application Features](#6-application-features)

## 1. Project Overview

TOP500 Explorer is a read-only web application for investigating historical supercomputer rankings. Its eight pages consist of a dashboard, five required features and two additional features.

A **System ID** identifies a supercomputer across publications. A **System ID and publication together** identify a specific ranking record. This distinction lets the application track a system over time while preserving the specifications reported in each publication.

For a short demonstration, open **Rankings**, select November 2025 and expand rank 1. Follow **View history** to examine System 180307, then use **Compare** to compare that record with System 180047.

## 2. Dataset Description

### 2.1 Dataset Overview

The application uses the bundled dataset and does not download new TOP500 releases.

The original dataset contains historical TOP500 supercomputer
rankings published twice annually in June and November. Each
publication contains 500 ranked supercomputers.

The dataset covers 18 publications between June 2018 and
November 2026. A supercomputer may appear in multiple publications
with different rankings, performance measurements, and recorded
hardware configurations.

| Information | Value |
|---|---:|
| Source file | `data/data.tsv` |
| File format | Tab-separated values (TSV) |
| Total data records | 9,000 |
| Total attributes | 17 |
| Publication years | 9 |
| Ranking publications | 18 |
| Records per publication | 500 |
| Distinct SystemIDs | 1,516 |
| Distinct SiteIDs | 522 |
| Earliest publication | June 2018 |
| Latest publication | November 2026 |

### 2.2 Original Dataset Attributes

| No. | Attribute | Description |
|---:|---|---|
| 1 | List | Unique identifier of a ranking publication |
| 2 | Year | Publication year |
| 3 | Month | Publication month |
| 4 | Rank | Ranking position within a publication |
| 5 | SystemID | Unique identifier of a supercomputer |
| 6 | Manufacturer | Recorded manufacturer name |
| 7 | Computer | Supercomputer description and configuration |
| 8 | Rmax [TFlop/s] | Achieved benchmark performance |
| 9 | Rpeak [TFlop/s] | Theoretical peak performance |
| 10 | Country | Country where the hosting site is located |
| 11 | YearAppear | Reported year of system appearance |
| 12 | TotalCores | Total number of processing cores |
| 13 | Segment | Usage classification |
| 14 | SiteID | Unique identifier of a hosting site |
| 15 | Site | Name of the hosting organization or facility |
| 16 | Region | Geographical region |
| 17 | Continent | Geographical continent |

### 2.3 Ranking Publications

| Year | June List ID | November List ID | Total Records |
|---:|---:|---:|---:|
| 2018 | 60 | 59 | 1,000 |
| 2019 | 58 | 57 | 1,000 |
| 2020 | 56 | 55 | 1,000 |
| 2021 | 54 | 53 | 1,000 |
| 2022 | 52 | 51 | 1,000 |
| 2023 | 50 | 49 | 1,000 |
| 2024 | 48 | 47 | 1,000 |
| 2025 | 46 | 45 | 1,000 |
| 2026 | 44 | 43 | 1,000 |
| **Total** | **9** | **9** | **9,000** |

## 3. Software Requirements

| No. | Classification | Page | User task |
|---:|---|---|---|
| — | Supporting | [Home](#61-home-dashboard) | Review the selected publication and global trends. |
| 1 | Required | [Regional Performance](#62-regional-performance) | Order regional averages of Rmax by publication. |
| 2 | Required | [Segments](#63-segment-distribution) | List segment counts in descending order for one publication. |
| 3 | Required | [Sites](#64-site-directory) | Identify hosting sites in a selected country. |
| 4 | Required | [Countries](#65-country-analysis) | Order segment counts for a selected country and publication. |
| 5 | Required | [Rankings](#66-ranking-explorer) | Find systems within an inclusive rank range for a publication. |
| 6 | Additional | [History](#67-system-history) | Track an individual system across publications. |
| 7 | Additional | [Compare](#68-supercomputer-comparison) | Compare two or three records against a selectable reference. |

## 4. Database Design and Normalization

The database consists of ten entities designed to satisfy Third
Normal Form (3NF) while preserving historical supercomputer rankings,
performance measurements, and site classifications.

### 4.1 Physical Entity-Relationship Diagram

```mermaid
erDiagram
    continents ||--o{ countries : contains
    regions ||--o{ countries : classifies
    countries ||--o{ sites : hosts

    sites ||--o{ site_listings : participates
    ranking_lists ||--o{ site_listings : includes
    segments ||--o{ site_listings : classifies

    ranking_lists ||--o{ rankings : contains
    supercomputers ||--o{ rankings : participates
    manufacturers ||--o{ rankings : supplies
    site_listings ||--o{ rankings : hosts

    continents {
        INT continent_id PK
        VARCHAR(50) continent_name UK
    }

    regions {
        INT region_id PK
        VARCHAR(100) region_name UK
    }

    countries {
        INT country_id PK
        VARCHAR(100) country_name UK
        INT continent_id FK
        INT region_id FK
    }

    segments {
        INT segment_id PK
        VARCHAR(50) segment_name UK
    }

    manufacturers {
        INT manufacturer_id PK
        VARCHAR(100) manufacturer_name UK
    }

    ranking_lists {
        INT list_id PK
        SMALLINT publication_year
        TINYINT publication_month
    }

    sites {
        INT site_id PK
        INT country_id FK
    }

    supercomputers {
        INT system_id PK
    }

    site_listings {
        INT list_id PK,FK
        INT site_id PK,FK
        VARCHAR(255) site_name
        INT segment_id FK
    }

    rankings {
        INT list_id PK,FK
        INT system_id PK,FK
        SMALLINT rank_position
        INT site_id FK
        INT manufacturer_id FK
        VARCHAR(255) computer_description
        DECIMAL rmax "DECIMAL(18,1)"
        DECIMAL rpeak "DECIMAL(18,1)"
        SMALLINT year_appear
        INT total_cores
    }
```

**PK** = Primary Key, **FK** = Foreign Key, **UK** = Unique Key.

### 4.2 Database Entities

| No. | Entity | Type | Description |
|---:|---|---|---|
| 1 | `continents` | Reference | Stores continent names. |
| 2 | `regions` | Reference | Stores geographical region names. |
| 3 | `countries` | Reference | Stores countries and their geographical classifications. |
| 4 | `segments` | Reference | Stores standardized usage classifications. |
| 5 | `manufacturers` | Reference | Stores supercomputer manufacturer names. |
| 6 | `ranking_lists` | Main | Stores ranking publication identifiers, years, and months. |
| 7 | `sites` | Main | Stores hosting site identities and locations. |
| 8 | `supercomputers` | Main | Stores unique supercomputer identities. |
| 9 | `site_listings` | Junction | Stores site names and segment classifications for each publication. |
| 10 | `rankings` | Junction | Stores historical rankings, hardware configurations, and performance measurements. |

### 4.3 Normalization and Integrity Constraints

The database design applies the following normalization principles.

- **First Normal Form (1NF):** Each attribute contains an atomic value, and each record is uniquely identifiable.
- **Second Normal Form (2NF):** Publication information and historical observations are separated to eliminate partial dependencies.
- **Third Normal Form (3NF):** Geographical information, manufacturers, segments, and historical site classifications are separated to eliminate transitive dependencies.

The two many-to-many relationships are resolved through the
`site_listings` and `rankings` junction tables.

## 5. Database Implementation and ETL

The database is implemented using MySQL 8.4 within a Docker
container. Database preparation, data extraction, transformation,
loading, and integrity validation are performed using SQL.

The complete executable SQL script is available in [etl.sql](etl.sql).

### 5.1 ETL Process

The ETL process consists of the following stages.

1. Create the ten normalized database tables according to the
   physical ER diagram.
2. Extract the original TSV dataset into a temporary staging table.
3. Standardize geographical names, manufacturer names, and
   segment classifications.
4. Populate reference entities and resolve foreign key relationships.
5. Populate main entities using the original source identifiers.
6. Populate associative entities while preserving historical data.
7. Validate database completeness and integrity.
8. Remove temporary staging and validation tables.

### 5.2 Data Transformation Rules

The following transformations standardize equivalent values
identified in the original dataset.

| Attribute | Original Value | Standardized Value |
|---|---|---|
| Country | Korea, South | South Korea |
| Country | Czechia | Czech Republic |
| Region | Eastern and South-Eastern Asia | Eastern and South-Eastern Asia (UN SDG) |
| Manufacturer | DELL EMC | Dell EMC |

Leading and trailing whitespace is removed from textual attributes.

Numeric segment classifications from 2018 and 2019 are converted
using the following mapping.

| Original Code | Standardized Segment |
|---:|---|
| 1 | Academic |
| 3 | Government |
| 4 | Industry |
| 5 | Others |
| 6 | Research |
| 7 | Vendor |

The mapping was inferred by comparing 187 common SiteIDs appearing
in November 2019 and June 2020. All matched sites supported the
corresponding classification.

Historical changes in site classifications, system configurations,
and performance measurements are preserved.

Two original observations associated with SystemID 179801 contain
Rmax values exceeding Rpeak. These observations are retained and
reported during validation because the source dataset provides
insufficient information to establish corrected measurements.

### 5.3 SQL Statements

The following SQL statements implement the database schema and
the complete ETL process. Each statement is accompanied by a
comment describing its purpose.

<details>
<summary><strong>View complete database implementation and ETL SQL statements</strong></summary>

```sql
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

    -- 5. Load Reference Entities

-- 5.1 Create a temporary validation table.
-- Its CHECK constraint prevents invalid validation results
-- from being accepted during the loading transaction.
DROP TEMPORARY TABLE IF EXISTS etl_checks;

-- 5.2 Define the expected validation result as exactly one.
CREATE TEMPORARY TABLE etl_checks (
    check_name VARCHAR(100) NOT NULL,
    passed TINYINT NOT NULL,

    PRIMARY KEY (check_name),

    CONSTRAINT chk_etl_passed
        CHECK (passed = 1)
) ENGINE=InnoDB;

-- 5.3 Begin the transaction for loading normalized database tables.
START TRANSACTION;

-- 5.4 Confirm that the extracted dataset contains the expected
-- number of records, publications, systems, and sites.
INSERT INTO etl_checks (check_name, passed)
SELECT
    'Source dataset completeness',
    COUNT(*) = 9000
    AND COUNT(DISTINCT list_id) = 18
    AND COUNT(DISTINCT system_id) = 1516
    AND COUNT(DISTINCT site_id) = 522
FROM staging_top500;

-- 5.5 Load distinct continent names.
INSERT INTO continents (continent_name)
SELECT DISTINCT
    st.continent_name
FROM staging_top500 AS st
WHERE NOT EXISTS (
    SELECT 1
    FROM continents AS c
    WHERE c.continent_name = st.continent_name
)
ORDER BY st.continent_name;

-- 5.6 Load distinct standardized geographical regions.
INSERT INTO regions (region_name)
SELECT DISTINCT
    st.region_name
FROM staging_top500 AS st
WHERE NOT EXISTS (
    SELECT 1
    FROM regions AS r
    WHERE r.region_name = st.region_name
)
ORDER BY st.region_name;

-- 5.7 Load standardized countries and resolve their respective
-- continent and region foreign keys.
INSERT INTO countries (
    country_name,
    continent_id,
    region_id
)
SELECT DISTINCT
    st.country_name,
    c.continent_id,
    r.region_id
FROM staging_top500 AS st
INNER JOIN continents AS c
    ON c.continent_name = st.continent_name
INNER JOIN regions AS r
    ON r.region_name = st.region_name
WHERE NOT EXISTS (
    SELECT 1
    FROM countries AS co
    WHERE co.country_name = st.country_name
)
ORDER BY st.country_name;

-- 5.8 Load segment classifications using the numeric
-- identifiers established during data transformation.
INSERT INTO segments (
    segment_id,
    segment_name
)
SELECT DISTINCT
    CASE st.segment_value
        WHEN 'Academic' THEN 1
        WHEN 'Government' THEN 3
        WHEN 'Industry' THEN 4
        WHEN 'Others' THEN 5
        WHEN 'Research' THEN 6
        WHEN 'Vendor' THEN 7
    END AS segment_id,
    st.segment_value
FROM staging_top500 AS st
WHERE NOT EXISTS (
    SELECT 1
    FROM segments AS s
    WHERE s.segment_name = st.segment_value
)
ORDER BY segment_id;

-- 5.9 Load distinct standardized manufacturer names.
INSERT INTO manufacturers (manufacturer_name)
SELECT DISTINCT
    st.manufacturer_name
FROM staging_top500 AS st
WHERE NOT EXISTS (
    SELECT 1
    FROM manufacturers AS m
    WHERE m.manufacturer_name = st.manufacturer_name
)
ORDER BY st.manufacturer_name;

-- 6. Load Main Entities

-- 6.1 Load the original ranking publication identifiers,
-- publication years, and publication months.
INSERT INTO ranking_lists (
    list_id,
    publication_year,
    publication_month
)
SELECT DISTINCT
    st.list_id,
    st.publication_year,
    st.publication_month
FROM staging_top500 AS st
WHERE NOT EXISTS (
    SELECT 1
    FROM ranking_lists AS rl
    WHERE rl.list_id = st.list_id
)
ORDER BY st.list_id;

-- 6.2 Load permanent hosting site identifiers and resolve
-- the corresponding standardized country identifiers.
INSERT INTO sites (
    site_id,
    country_id
)
SELECT DISTINCT
    st.site_id,
    c.country_id
FROM staging_top500 AS st
INNER JOIN countries AS c
    ON c.country_name = st.country_name
WHERE NOT EXISTS (
    SELECT 1
    FROM sites AS s
    WHERE s.site_id = st.site_id
)
ORDER BY st.site_id;

-- 6.3 Load each unique supercomputer identifier once,
-- regardless of its number of historical appearances.
INSERT INTO supercomputers (
    system_id
)
SELECT DISTINCT
    st.system_id
FROM staging_top500 AS st
WHERE NOT EXISTS (
    SELECT 1
    FROM supercomputers AS sc
    WHERE sc.system_id = st.system_id
)
ORDER BY st.system_id;

-- 7. Load Associative Entities

-- 7.1 Load one historical site listing for each combination
-- of ranking publication and hosting site.
-- Preserve the recorded site name and segment classification.
INSERT INTO site_listings (
    list_id,
    site_id,
    site_name,
    segment_id
)
SELECT DISTINCT
    st.list_id,
    st.site_id,
    st.site_name,
    sg.segment_id
FROM staging_top500 AS st
INNER JOIN ranking_lists AS rl
    ON rl.list_id = st.list_id
INNER JOIN sites AS s
    ON s.site_id = st.site_id
INNER JOIN segments AS sg
    ON sg.segment_name = st.segment_value
WHERE NOT EXISTS (
    SELECT 1
    FROM site_listings AS sl
    WHERE sl.list_id = st.list_id
      AND sl.site_id = st.site_id
)
ORDER BY st.list_id, st.site_id;

-- 7.2 Load historical ranking observations and resolve
-- supercomputer, manufacturer, and site listing relationships.
INSERT INTO rankings (
    list_id,
    system_id,
    rank_position,
    site_id,
    manufacturer_id,
    computer_description,
    rmax,
    rpeak,
    year_appear,
    total_cores
)
SELECT
    st.list_id,
    st.system_id,
    st.rank_position,
    st.site_id,
    m.manufacturer_id,
    st.computer_description,
    st.rmax,
    st.rpeak,
    st.year_appear,
    st.total_cores
FROM staging_top500 AS st
INNER JOIN supercomputers AS sc
    ON sc.system_id = st.system_id
INNER JOIN site_listings AS sl
    ON sl.list_id = st.list_id
   AND sl.site_id = st.site_id
INNER JOIN manufacturers AS m
    ON m.manufacturer_name = st.manufacturer_name
WHERE NOT EXISTS (
    SELECT 1
    FROM rankings AS r
    WHERE r.list_id = st.list_id
      AND r.system_id = st.system_id
)
ORDER BY st.list_id, st.rank_position;

-- 7. Load Associative Entities

-- 7.1 Load one historical site listing for each combination
-- of ranking publication and hosting site.
-- Preserve the recorded site name and segment classification.
INSERT INTO site_listings (
    list_id,
    site_id,
    site_name,
    segment_id
)
SELECT DISTINCT
    st.list_id,
    st.site_id,
    st.site_name,
    sg.segment_id
FROM staging_top500 AS st
INNER JOIN ranking_lists AS rl
    ON rl.list_id = st.list_id
INNER JOIN sites AS s
    ON s.site_id = st.site_id
INNER JOIN segments AS sg
    ON sg.segment_name = st.segment_value
WHERE NOT EXISTS (
    SELECT 1
    FROM site_listings AS sl
    WHERE sl.list_id = st.list_id
      AND sl.site_id = st.site_id
)
ORDER BY st.list_id, st.site_id;

-- 7.2 Load historical ranking observations and resolve
-- supercomputer, manufacturer, and site listing relationships.
INSERT INTO rankings (
    list_id,
    system_id,
    rank_position,
    site_id,
    manufacturer_id,
    computer_description,
    rmax,
    rpeak,
    year_appear,
    total_cores
)
SELECT
    st.list_id,
    st.system_id,
    st.rank_position,
    st.site_id,
    m.manufacturer_id,
    st.computer_description,
    st.rmax,
    st.rpeak,
    st.year_appear,
    st.total_cores
FROM staging_top500 AS st
INNER JOIN supercomputers AS sc
    ON sc.system_id = st.system_id
INNER JOIN site_listings AS sl
    ON sl.list_id = st.list_id
   AND sl.site_id = st.site_id
INNER JOIN manufacturers AS m
    ON m.manufacturer_name = st.manufacturer_name
WHERE NOT EXISTS (
    SELECT 1
    FROM rankings AS r
    WHERE r.list_id = st.list_id
      AND r.system_id = st.system_id
)
ORDER BY st.list_id, st.rank_position;

-- 8. Database Integrity Validation

-- 8.1 Verify the expected number of records in all ten
-- normalized database tables.
INSERT INTO etl_checks (check_name, passed)
VALUES
    (
        'Continents count',
        (SELECT COUNT(*) FROM continents) = 6
    ),
    (
        'Regions count',
        (SELECT COUNT(*) FROM regions) = 7
    ),
    (
        'Countries count',
        (SELECT COUNT(*) FROM countries) = 49
    ),
    (
        'Segments count',
        (SELECT COUNT(*) FROM segments) = 6
    ),
    (
        'Manufacturers count',
        (SELECT COUNT(*) FROM manufacturers) = 80
    ),
    (
        'Ranking lists count',
        (SELECT COUNT(*) FROM ranking_lists) = 18
    ),
    (
        'Sites count',
        (SELECT COUNT(*) FROM sites) = 522
    ),
    (
        'Supercomputers count',
        (SELECT COUNT(*) FROM supercomputers) = 1516
    ),
    (
        'Site listings count',
        (SELECT COUNT(*) FROM site_listings) = 4162
    ),
    (
        'Rankings count',
        (SELECT COUNT(*) FROM rankings) = 9000
    );

-- 8.2 Verify that each publication contains exactly 500
-- distinct systems and consecutive ranking positions.
INSERT INTO etl_checks (check_name, passed)
SELECT
    'Ranking completeness by publication',
    COUNT(*) = 0
FROM (
    SELECT
        rl.list_id
    FROM ranking_lists AS rl
    LEFT JOIN rankings AS r
        ON r.list_id = rl.list_id
    GROUP BY rl.list_id
    HAVING COUNT(r.system_id) <> 500
        OR COUNT(DISTINCT r.system_id) <> 500
        OR COUNT(DISTINCT r.rank_position) <> 500
        OR MIN(r.rank_position) <> 1
        OR MAX(r.rank_position) <> 500
) AS invalid_publications;

-- 8.3 Validate aggregate performance measurements and total
-- processing cores against the original source dataset.
INSERT INTO etl_checks (check_name, passed)
SELECT
    'Performance and processing core totals',
    SUM(rmax) = 125039314573.8
    AND SUM(rpeak) = 187276166615.4
    AND SUM(total_cores) = 1755839992
FROM rankings;

-- 8.4 Reconstruct normalized observations and compare all
-- original attributes against the standardized staging data.
INSERT INTO etl_checks (check_name, passed)
SELECT
    'Source to target record comparison',
    COUNT(*) = 0
FROM staging_top500 AS st
LEFT JOIN rankings AS r
    ON r.list_id = st.list_id
   AND r.system_id = st.system_id
LEFT JOIN ranking_lists AS rl
    ON rl.list_id = r.list_id
LEFT JOIN manufacturers AS m
    ON m.manufacturer_id = r.manufacturer_id
LEFT JOIN site_listings AS sl
    ON sl.list_id = r.list_id
   AND sl.site_id = r.site_id
LEFT JOIN segments AS sg
    ON sg.segment_id = sl.segment_id
LEFT JOIN sites AS s
    ON s.site_id = sl.site_id
LEFT JOIN countries AS co
    ON co.country_id = s.country_id
LEFT JOIN regions AS rg
    ON rg.region_id = co.region_id
LEFT JOIN continents AS ct
    ON ct.continent_id = co.continent_id
LEFT JOIN supercomputers AS sc
    ON sc.system_id = r.system_id
WHERE r.system_id IS NULL
   OR sc.system_id IS NULL
   OR rl.list_id IS NULL
   OR m.manufacturer_id IS NULL
   OR sl.site_id IS NULL
   OR sg.segment_id IS NULL
   OR s.site_id IS NULL
   OR co.country_id IS NULL
   OR rg.region_id IS NULL
   OR ct.continent_id IS NULL
   OR rl.publication_year <> st.publication_year
   OR rl.publication_month <> st.publication_month
   OR r.rank_position <> st.rank_position
   OR r.site_id <> st.site_id
   OR BINARY m.manufacturer_name <>
      BINARY st.manufacturer_name
   OR BINARY r.computer_description <>
      BINARY st.computer_description
   OR r.rmax <> st.rmax
   OR r.rpeak <> st.rpeak
   OR r.year_appear <> st.year_appear
   OR r.total_cores <> st.total_cores
   OR BINARY sl.site_name <>
      BINARY st.site_name
   OR BINARY sg.segment_name <>
      BINARY st.segment_value
   OR BINARY co.country_name <>
      BINARY st.country_name
   OR BINARY rg.region_name <>
      BINARY st.region_name
   OR BINARY ct.continent_name <>
      BINARY st.continent_name;

-- 8.5 Display the validation results before committing
-- the normalized database records.
SELECT
    check_name,
    CASE
        WHEN passed = 1 THEN 'PASS'
        ELSE 'FAIL'
    END AS validation_status
FROM etl_checks
ORDER BY check_name;

-- 8.6 Commit the normalized records after successful validation.
COMMIT;

-- 8.7 Display the total number of records in each permanent table.
SELECT 'continents' AS table_name, COUNT(*) AS total_records
FROM continents
UNION ALL
SELECT 'regions', COUNT(*) FROM regions
UNION ALL
SELECT 'countries', COUNT(*) FROM countries
UNION ALL
SELECT 'segments', COUNT(*) FROM segments
UNION ALL
SELECT 'manufacturers', COUNT(*) FROM manufacturers
UNION ALL
SELECT 'ranking_lists', COUNT(*) FROM ranking_lists
UNION ALL
SELECT 'sites', COUNT(*) FROM sites
UNION ALL
SELECT 'supercomputers', COUNT(*) FROM supercomputers
UNION ALL
SELECT 'site_listings', COUNT(*) FROM site_listings
UNION ALL
SELECT 'rankings', COUNT(*) FROM rankings;

-- 8.8 Display the number of ranked supercomputers,
-- minimum rank, and maximum rank for each publication.
SELECT
    rl.list_id,
    rl.publication_year,
    rl.publication_month,
    COUNT(r.system_id) AS total_systems,
    MIN(r.rank_position) AS minimum_rank,
    MAX(r.rank_position) AS maximum_rank
FROM ranking_lists AS rl
INNER JOIN rankings AS r
    ON r.list_id = rl.list_id
GROUP BY
    rl.list_id,
    rl.publication_year,
    rl.publication_month
ORDER BY
    rl.publication_year,
    rl.publication_month;

-- 8.9 Display the normalized distribution of supercomputers
-- across all usage segments and publications.
SELECT
    sg.segment_name,
    COUNT(*) AS total_records
FROM rankings AS r
INNER JOIN site_listings AS sl
    ON sl.list_id = r.list_id
   AND sl.site_id = r.site_id
INNER JOIN segments AS sg
    ON sg.segment_id = sl.segment_id
GROUP BY
    sg.segment_id,
    sg.segment_name
ORDER BY total_records DESC;

-- 8.10 Identify original observations where measured performance
-- exceeds theoretical peak performance.
-- These observations are retained without altering source values.
SELECT
    list_id,
    rank_position,
    system_id,
    rmax,
    rpeak
FROM rankings
WHERE rmax > rpeak
ORDER BY list_id DESC;

-- 8.11 Display the aggregate performance and processing core
-- totals of all historical ranking observations.
SELECT
    SUM(rmax) AS total_rmax,
    SUM(rpeak) AS total_rpeak,
    SUM(total_cores) AS total_cores
FROM rankings;

-- 9. Staging Table Cleanup

-- 9.1 Remove the temporary validation table.
DROP TEMPORARY TABLE IF EXISTS etl_checks;

-- 9.2 Remove the temporary staging table after successful ETL.
DROP TEMPORARY TABLE IF EXISTS staging_top500;
```

</details>

### 5.4 Database Validation

The normalized database is validated against the original dataset
using record counts, ranking completeness, aggregate performance
measurements, and source-to-target comparisons.

| No. | Table | Expected Records |
|---:|---|---:|
| 1 | `continents` | 6 |
| 2 | `regions` | 7 |
| 3 | `countries` | 49 |
| 4 | `segments` | 6 |
| 5 | `manufacturers` | 80 |
| 6 | `ranking_lists` | 18 |
| 7 | `sites` | 522 |
| 8 | `supercomputers` | 1,516 |
| 9 | `site_listings` | 4,162 |
| 10 | `rankings` | 9,000 |

The following validation criteria are applied.

| Validation | Expected Result |
|---|---:|
| Original ranking observations | 9,000 |
| Normalized ranking observations | 9,000 |
| Ranking publications | 18 |
| Supercomputers per publication | 500 |
| Minimum rank | 1 |
| Maximum rank | 500 |
| Duplicate ranking positions per publication | 0 |
| Duplicate systems per publication | 0 |
| Source-to-target mismatches | 0 |
| Aggregate Rmax | 125,039,314,573.8 |
| Aggregate Rpeak | 187,276,166,615.4 |
| Aggregate processing cores | 1,755,839,992 |

The ETL script uses a transaction to load the normalized entities.
Validation constraints are evaluated before committing the
transaction. Repeated execution against the same dataset avoids
duplicate insertions.

### 5.5 Application Database Permissions

During initial setup, MySQL creates the `top500_reader` account using the settings in [compose.yaml](compose.yaml). After the ETL completes, [20-reader.sql](docker/20-reader.sql) restricts the application to read-only access to `top500_db`.

```sql
-- Remove the default privileges assigned during initialization.
REVOKE ALL PRIVILEGES, GRANT OPTION
FROM 'top500_reader'@'%';

-- Allow the application to retrieve TOP500 information.
GRANT SELECT
ON top500_db.*
TO 'top500_reader'@'%';
```

## 6. Application Features

The screenshots follow the navigation bar from left to right. The links to live pages work while the application is running locally on port 3000.

### 6.1 Home Dashboard

[Open Home](http://localhost:3000/)

Choose a publication to see the number of ranked systems, countries and hosting sites, together with total Rmax and processing cores. The performance chart tracks aggregate Rmax and Rpeak up to the selected publication. The remaining panels show segment distribution, the ten highest-ranked systems and the ten countries with the most ranked systems.

![Home dashboard with publication totals, performance trends and leading systems](docs/screenshots/01-dashboard.png)

### 6.2 Regional Performance

[Open Regional Performance](http://localhost:3000/regional-performance)

Filter by publication and region, then sort average Rmax from highest to lowest or lowest to highest. The table reports the number of systems and the minimum, average and maximum Rmax for each matching region and publication.

With **All Publications** selected, the bar chart uses the latest matching publication. The trend chart shows how regional averages changed over time. A gap indicates that the region had no ranked systems in that publication.

![Regional average Rmax and historical performance charts](docs/screenshots/02-regional-performance.png)

### 6.3 Segment Distribution

[Open Segments](http://localhost:3000/segment-distribution)

Select a publication to see the leading segment, the number of active segments and the distribution of ranked systems. The table orders segments by system count and shows each segment's percentage of the list.

**Previous** and **Change** compare counts with the immediately preceding publication. June 2018 is the earliest available list, so it has no previous comparison.

![Segment counts, shares and changes from the previous publication](docs/screenshots/03-segment-distribution.png)

### 6.4 Site Directory

[Open Sites](http://localhost:3000/site-directory)

Select a country and search by site name or Site ID. Each site appears once under its latest recorded name and segment. The table includes the number of distinct systems, the number of publications and the site's last appearance. Choose 10, 25, 50 or 100 rows per page.

**How to read the counts.** A computer listed at the same site in five publications contributes one distinct system and five ranking appearances.

![Site directory with country selection, site search and historical counts](docs/screenshots/04-site-directory.png)

### 6.5 Country Analysis

[Open Countries](http://localhost:3000/country-analysis)

Select a country and publication. The table updates automatically and orders segments by the number of ranked systems. Each progress bar shows a segment's share of **that country's systems** in the selected publication. Percentages may differ slightly from a total of 100% because of rounding.

A country with no entries in the selected publication produces an empty result. **Reset** clears both selections.

![Segment counts and percentage shares for a selected country and publication](docs/screenshots/05-country-analysis.png)

### 6.6 Ranking Explorer

[Open Rankings](http://localhost:3000/ranking-explorer)

Choose a publication and enter ranks between 1 and 500. Both endpoints are included. Enter the same number twice to find one rank. The table displays rank, System ID, full computer description, cores, Rmax and Rpeak.

Expand a System ID to see its manufacturer, hosting site, segment and country. **View history** opens the selected system's historical records. Numbered pagination supports 10, 25, 50 or 100 rows per page.

![Ranking Explorer with system specifications and expandable details](docs/screenshots/06-ranking-explorer.png)

### 6.7 System History

[Open History](http://localhost:3000/system-history)

Search for or select a six-digit System ID from the 1,516 distinct systems. The page shows the latest recorded specifications, number of appearances, first appearance, best rank and last recorded rank.

The ranking chart places rank 1 at the top. The performance chart tracks Rmax and Rpeak. The table compares each rank with the immediately preceding publication. An upward arrow indicates an improvement. A dash means that a comparison is unavailable. Chart gaps and **Not listed** identify publications in which the system did not appear.

First and last appearances refer to the available publications. A missing entry does not establish that a system was decommissioned. A change in rank can also reflect changes in the competing systems, even when measured performance stays the same.

![System History with ranking and performance trends across publications](docs/screenshots/07-system-history.png)

### 6.8 Supercomputer Comparison

[Open Compare](http://localhost:3000/compare)

1. Choose a publication separately for Systems A and B.
2. Use each System ID dropdown to select a record. Options are ordered by rank and show the ID, rank and manufacturer.
3. Optionally select System C. Results appear automatically once two records are selected.
4. Select any displayed system as the reference to recalculate the percentage differences.

The same System ID can appear in different publications. Each publication and System ID pair can be selected only once. Changing one publication clears only its own System ID. **Reset** clears the entire comparison.

The table compares recorded specifications and provides links to individual histories. Two bar charts compare Rmax and Rpeak, and total processing cores. The percentage below each numerical value for cores, Rmax and Rpeak uses the selected reference.

**Relative difference** = (selected value − reference value) / reference value × 100%

**Performance ratio** = Rmax / Rpeak × 100%

For example, in November 2025, System 180307 recorded an Rmax of 1,809,000,000 TFlop/s. System 180047 recorded 1,353,000,000 TFlop/s. With 180307 as the reference, the second system's Rmax was **25.21% lower**.

The performance ratio measures the share of theoretical peak performance achieved in the benchmark. It does not measure energy efficiency. The page flags ratios above 100% for the two [source records discussed in Section 5.2](#52-data-transformation-rules).

![Supercomputer Comparison with a selectable reference and side-by-side specifications](docs/screenshots/08-supercomputer-comparison.png)

[Back to Quick Start](#quick-start)
