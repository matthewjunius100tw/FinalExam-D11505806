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