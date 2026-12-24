# TOP500 Explorer
## Software Engineering in Construction Information Systems - Final Exam

| Information | Description |
|---|---|
| Student Name | Ambrosius Matthew Junius Reynaldo |
| Student ID | D11505806 |
| University | National Taiwan University of Science and Technology |
| Repository | FinalExam-D11505806 |

## 1. Project Overview

TOP500 Explorer is a three-tier web application designed to explore
and analyze historical TOP500 supercomputer rankings. The project
covers database design, normalization, SQL-based data processing,
web application development, and containerized deployment.

The application enables users to investigate the computational
performance, geographical distribution, usage segments, hosting
sites, and historical rankings of supercomputers.

The project uses MySQL for database management, Express.js for
application logic, and HTML, CSS, and HTMX for the presentation
layer. Docker Compose provides a reproducible environment for
running the application and database.

## 2. Dataset Description

### 2.1 Dataset Overview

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

The application is designed to support the following functional
requirements.

| No. | Feature | Description |
|---:|---|---|
| 1 | Regional Performance Analysis | Display ordered average Rmax values across regions and ranking publications. |
| 2 | Segment Distribution | Display the number of supercomputers in each segment for a selected publication in descending order. |
| 3 | Site Identification | Display the hosting sites located in a selected country. |
| 4 | Country and Segment Analysis | Display the ordered number of supercomputers in each segment for a selected country and publication. |
| 5 | Rank Range Search | Search for supercomputers within a user-defined ranking range for a selected publication. |
| 6 | Historical Performance Analysis | Examine changes in the ranking and computational performance of a selected supercomputer across publications. |