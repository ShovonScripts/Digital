-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: ndc_digital
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `action` varchar(80) NOT NULL,
  `auditable_type` varchar(120) DEFAULT NULL,
  `auditable_id` bigint(20) unsigned DEFAULT NULL,
  `changes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`changes`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `audit_logs_user_id_foreign` (`user_id`),
  KEY `audit_logs_action_index` (`action`),
  KEY `audit_logs_created_at_index` (`created_at`),
  CONSTRAINT `audit_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `blog_categories`
--

DROP TABLE IF EXISTS `blog_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `blog_categories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(80) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `sort_order` smallint(5) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `blog_categories_slug_unique` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `blog_categories`
--

LOCK TABLES `blog_categories` WRITE;
/*!40000 ALTER TABLE `blog_categories` DISABLE KEYS */;
INSERT INTO `blog_categories` VALUES (1,'Digital Strategy','digital-strategy','Commercial diagnostics, vendor consolidation, and 90-day growth governance.',1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(2,'Video & Creative','video-creative','Retention editing, commercial showreels, and paid-social creative systems.',2,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(3,'Brand Systems','brand-systems','Executive identity architecture, typography, and enterprise positioning.',3,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(4,'Web & App Engineering','web-app-engineering','Full-stack Laravel, React, Next.js, and conversion-focused web platforms.',4,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(5,'Growth Marketing','growth-marketing','Attribution, paid acquisition, search visibility, and pipeline velocity.',5,'2026-12-30 12:15:27','2026-12-30 12:15:27');
/*!40000 ALTER TABLE `blog_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `case_studies`
--

DROP TABLE IF EXISTS `case_studies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `case_studies` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(255) NOT NULL,
  `title` varchar(255) NOT NULL,
  `client_sector` varchar(255) NOT NULL,
  `client_name` varchar(160) DEFAULT NULL,
  `client_website` varchar(255) DEFAULT NULL,
  `category` varchar(40) NOT NULL,
  `disciplines` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`disciplines`)),
  `technologies` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`technologies`)),
  `summary` text NOT NULL,
  `challenge` text NOT NULL,
  `diagnosis` text NOT NULL,
  `execution` text NOT NULL,
  `results` text DEFAULT NULL,
  `metrics` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`metrics`)),
  `thumbnail_path` varchar(255) DEFAULT NULL,
  `video_url` varchar(255) DEFAULT NULL,
  `seo_title` varchar(180) DEFAULT NULL,
  `seo_description` varchar(320) DEFAULT NULL,
  `is_featured` tinyint(1) NOT NULL DEFAULT 0,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `case_studies_slug_unique` (`slug`),
  KEY `case_studies_category_index` (`category`),
  KEY `cs_del_pub_sort_idx` (`deleted_at`,`is_published`,`sort_order`),
  KEY `cs_del_sort_idx` (`deleted_at`,`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `case_studies`
--

LOCK TABLES `case_studies` WRITE;
/*!40000 ALTER TABLE `case_studies` DISABLE KEYS */;
INSERT INTO `case_studies` VALUES (1,'integrated-b2b-rebrand-and-platform-blueprint','Integrated B2B Rebrand & Lead-Capture Platform','UK B2B Commercial Services',NULL,NULL,'consultancy','[\"Strategic Consultancy\",\"Brand Systems\",\"Web Engineering\"]',NULL,'Consolidating three disconnected regional websites and outdated collateral into a single executive consultancy platform engineered for inbound RFPs.','A growing UK commercial services firm relied on referrals while losing enterprise tenders to smaller competitors with sharper digital authority. Three separate vendors managed their logo, website, and ads with conflicting messaging.','Our consultancy audit identified unclear service tiers, slow mobile page loads, zero structured discovery funnel, and no unified visual language across proposals and web touchpoints.','We replaced fragmented vendor scopes with one sequenced 90-day program: executive positioning workshop, complete visual identity system, Laravel + React flagship platform with a multi-step inquiry funnel, and sales-ready PDF proposal templates.',NULL,'[{\"label\":\"Vendor Silos Replaced\",\"value\":\"3 \\u2192 1\"},{\"label\":\"Delivery Roadmap\",\"value\":\"90 Days\"},{\"label\":\"Core Disciplines\",\"value\":\"4 Teams\"}]','/images/ndc/work-brand-system.webp',NULL,NULL,NULL,1,1,1,'2026-12-30 12:15:27','2026-12-30 12:15:27',NULL),(2,'commercial-showreel-and-ad-creative-engine','Commercial Showreel & Paid-Social Creative Engine','Growth-Stage D2C Brand',NULL,NULL,'video','[\"Video Production\",\"Graphic Design\",\"Digital Marketing\"]',NULL,'A structured monthly post-production system turning raw product shoots into high-retention hero films and testable paid-social creative variations.','Rising paid acquisition costs stalled growth because ad accounts relied on repetitive static images and infrequent, ungraded video cuts that fatigued within ten days.','Reviewing creative retention data revealed steep drop-offs in the first three seconds, inconsistent color treatment, and missing captioning for sound-off mobile viewers.','Our post-production suite built a modular editing architecture: calibrated cinema grading, three hook variations per concept, custom kinetic callouts, and synchronized 16:9 / 9:16 exports delivered straight to media buyers on a weekly cadence.',NULL,'[{\"label\":\"Hook Variants \\/ Concept\",\"value\":\"3 Cuts\"},{\"label\":\"Export Formats\",\"value\":\"16:9 \\u00b7 9:16\"},{\"label\":\"Production Cadence\",\"value\":\"Weekly\"}]','/images/ndc/work-cinema-set.webp','https://www.youtube.com/@Nasdigitalgrowth',NULL,NULL,1,1,2,'2026-12-30 12:15:27','2026-12-30 12:15:27',NULL),(3,'enterprise-brand-identity-and-pitch-system','Enterprise Visual Identity & Investor Pitch System','Advisory & Financial Tech',NULL,NULL,'graphics','[\"Graphic Design\",\"Strategic Consultancy\"]',NULL,'A restrained typographic identity system, stationery suite, and modular boardroom deck framework built for high-trust procurement meetings.','Before approaching institutional partners, leadership needed to graduate from improvised templates to a cohesive, unmistakable corporate identity that commanded senior-level confidence.','The existing brand relied on generic stock gradients and mismatched fonts across web, decks, and executive documents — subtly signalling early-stage risk during due diligence.','Our design studio established a strict typographic scale, deep architectural color palette, print and digital guideline manual, modular 30-slide investor deck, and editable social authority kits.',NULL,'[{\"label\":\"Guideline Depth\",\"value\":\"40+ Specs\"},{\"label\":\"Modular Deck Slides\",\"value\":\"30 Master\"},{\"label\":\"Asset Format\",\"value\":\"Web + Print\"}]','/images/ndc/pillar-design.webp',NULL,NULL,NULL,1,1,3,'2026-12-30 12:15:27','2026-12-30 12:15:27',NULL),(4,'custom-client-portal-and-operations-platform','Custom Operations Portal & CRM Architecture','Multi-Branch Service Operator',NULL,NULL,'development','[\"Web Engineering\",\"Strategic Consultancy\"]',NULL,'Replacing brittle spreadsheets and manual WhatsApp follow-ups with a centralized Laravel + React booking, lead-tracking, and client portal.','Inquiry volume outgrew spreadsheet tracking, causing slow response times, missed follow-ups, and zero executive visibility into pipeline status across departments.','Process mapping showed team members copying lead details manually between email, spreadsheets, and messaging apps four times per prospective client.','Our engineers architected a fast, role-protected web platform featuring structured intake forms, automated reference codes, lead stage pipelines, content management, and instant mobile responsiveness hosted cleanly on cost-efficient infrastructure.',NULL,'[{\"label\":\"Architecture\",\"value\":\"Laravel + React\"},{\"label\":\"CMS Control\",\"value\":\"100% Admin\"},{\"label\":\"Hosting Overhead\",\"value\":\"Optimized\"}]','/images/ndc/pillar-engineering.webp',NULL,NULL,NULL,1,1,4,'2026-12-30 12:15:27','2026-12-30 12:15:27',NULL),(5,'full-funnel-demand-capture-architecture','Full-Funnel Search & Paid Demand Capture','Regional B2B Specialist',NULL,NULL,'marketing','[\"Digital Marketing\",\"Web Engineering\",\"Graphic Design\"]',NULL,'Aligning high-intent search campaigns, tailored landing pages, and weekly creative iteration around qualified consultation bookings.','Previous campaigns generated high click counts and low-quality inquiries because ad copy, landing pages, and follow-up scripts operated in complete isolation.','Attribution auditing exposed broken conversion events, broad keyword waste, and generic homepage routing that forced prospects to hunt for relevant service details.','We deployed dedicated campaign landing pages, server-ready conversion tracking, intent-segmented ad groups, custom visual assets, and a weekly executive scorecard tying spend directly to qualified sales calls.',NULL,'[{\"label\":\"Reporting Cadence\",\"value\":\"Weekly\"},{\"label\":\"Funnel Alignment\",\"value\":\"End-to-End\"},{\"label\":\"Lead Qualification\",\"value\":\"3-Step Form\"}]','/images/ndc/work-digital-platform.webp',NULL,NULL,NULL,0,1,5,'2026-12-30 12:15:27','2026-12-30 12:15:27',NULL),(6,'executive-youtube-and-authority-system','Executive Video Authority & Content Distribution','UK Executive & Founder Media',NULL,NULL,'video','[\"Video Production\",\"Graphic Design\",\"Digital Marketing\"]',NULL,'Transforming a single monthly founder recording session into a month of flagship videos, short-form reels, thumbnails, and LinkedIn assets.','Busy executives lacked the internal bandwidth to script, edit, design thumbnails, and publish authoritative video content consistently.','Ad-hoc recording without post-production packaging produced inconsistent reach and missed opportunities to nurture inbound buyers already researching the firm.','NDC introduced a turnkey production workflow: strategic topic briefs, full long-form editing, bespoke thumbnail design systems, captioned vertical cuts, and SEO metadata ready for publishing across YouTube and LinkedIn.',NULL,'[{\"label\":\"Recording Input\",\"value\":\"1 Session \\/ Mo\"},{\"label\":\"Output Pack\",\"value\":\"Multi-Channel\"},{\"label\":\"Thumbnail System\",\"value\":\"Custom Brand\"}]','/images/ndc/pillar-video.webp','https://www.youtube.com/@Nasdigitalgrowth',NULL,NULL,0,1,6,'2026-12-30 12:15:27','2026-12-30 12:15:27',NULL);
/*!40000 ALTER TABLE `case_studies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `case_study_images`
--

DROP TABLE IF EXISTS `case_study_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `case_study_images` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `case_study_id` bigint(20) unsigned NOT NULL,
  `image_path` varchar(255) NOT NULL,
  `alt_text` varchar(200) NOT NULL DEFAULT '',
  `caption` varchar(255) DEFAULT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `case_study_images_case_study_id_sort_order_index` (`case_study_id`,`sort_order`),
  CONSTRAINT `case_study_images_case_study_id_foreign` FOREIGN KEY (`case_study_id`) REFERENCES `case_studies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `case_study_images`
--

LOCK TABLES `case_study_images` WRITE;
/*!40000 ALTER TABLE `case_study_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `case_study_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `client_contacts`
--

DROP TABLE IF EXISTS `client_contacts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `client_contacts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `client_id` bigint(20) unsigned NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `full_name` varchar(140) NOT NULL,
  `job_title` varchar(120) DEFAULT NULL,
  `email` varchar(180) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT 0,
  `is_billing_contact` tinyint(1) NOT NULL DEFAULT 0,
  `portal_access_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `client_contacts_client_id_email_unique` (`client_id`,`email`),
  UNIQUE KEY `client_contacts_user_id_unique` (`user_id`),
  KEY `client_contacts_email_index` (`email`),
  KEY `cc_client_primary_name_idx` (`client_id`,`is_primary`,`full_name`),
  CONSTRAINT `client_contacts_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `client_contacts_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `client_contacts`
--

LOCK TABLES `client_contacts` WRITE;
/*!40000 ALTER TABLE `client_contacts` DISABLE KEYS */;
/*!40000 ALTER TABLE `client_contacts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clients`
--

DROP TABLE IF EXISTS `clients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `clients` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `client_code` varchar(32) NOT NULL,
  `company_name` varchar(180) NOT NULL,
  `legal_name` varchar(200) DEFAULT NULL,
  `industry` varchar(120) DEFAULT NULL,
  `primary_email` varchar(180) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `website_url` varchar(255) DEFAULT NULL,
  `billing_address` text DEFAULT NULL,
  `country_code` varchar(8) NOT NULL DEFAULT 'GB',
  `currency` varchar(3) NOT NULL DEFAULT 'GBP',
  `tax_vat_number` varchar(80) DEFAULT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'onboarding',
  `account_manager_id` bigint(20) unsigned DEFAULT NULL,
  `source_consultation_id` bigint(20) unsigned DEFAULT NULL,
  `internal_notes` text DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `clients_client_code_unique` (`client_code`),
  UNIQUE KEY `clients_source_consultation_id_unique` (`source_consultation_id`),
  KEY `clients_account_manager_id_foreign` (`account_manager_id`),
  KEY `clients_status_account_manager_id_index` (`status`,`account_manager_id`),
  KEY `clients_primary_email_index` (`primary_email`),
  KEY `clients_del_status_idx` (`deleted_at`,`status`),
  KEY `clients_del_company_idx` (`deleted_at`,`company_name`),
  CONSTRAINT `clients_account_manager_id_foreign` FOREIGN KEY (`account_manager_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `clients_source_consultation_id_foreign` FOREIGN KEY (`source_consultation_id`) REFERENCES `consultation_requests` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clients`
--

LOCK TABLES `clients` WRITE;
/*!40000 ALTER TABLE `clients` DISABLE KEYS */;
/*!40000 ALTER TABLE `clients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `consultation_requests`
--

DROP TABLE IF EXISTS `consultation_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `consultation_requests` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `reference_code` varchar(32) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `company_name` varchar(255) NOT NULL,
  `website_url` varchar(255) DEFAULT NULL,
  `whatsapp_phone` varchar(40) DEFAULT NULL,
  `business_stage` varchar(80) NOT NULL,
  `selected_disciplines` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`selected_disciplines`)),
  `budget_tier` varchar(80) NOT NULL,
  `timeline` varchar(80) NOT NULL,
  `brief` text NOT NULL,
  `preferred_channel` varchar(20) NOT NULL DEFAULT 'email',
  `status` varchar(30) NOT NULL DEFAULT 'new',
  `assigned_to` bigint(20) unsigned DEFAULT NULL,
  `converted_client_id` bigint(20) unsigned DEFAULT NULL,
  `converted_at` timestamp NULL DEFAULT NULL,
  `consultant_notes` text DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `lead_source` varchar(100) DEFAULT NULL,
  `referrer_url` varchar(255) DEFAULT NULL,
  `landing_path` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `consultation_requests_reference_code_unique` (`reference_code`),
  KEY `consultation_requests_assigned_to_foreign` (`assigned_to`),
  KEY `consultation_requests_lead_source_index` (`lead_source`),
  KEY `consultation_requests_converted_client_id_foreign` (`converted_client_id`),
  KEY `cr_del_created_idx` (`deleted_at`,`created_at`),
  KEY `cr_del_status_created_idx` (`deleted_at`,`status`,`created_at`),
  KEY `cr_email_created_idx` (`email`,`created_at`),
  CONSTRAINT `consultation_requests_assigned_to_foreign` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `consultation_requests_converted_client_id_foreign` FOREIGN KEY (`converted_client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `consultation_requests`
--

LOCK TABLES `consultation_requests` WRITE;
/*!40000 ALTER TABLE `consultation_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `consultation_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `engagement_models`
--

DROP TABLE IF EXISTS `engagement_models`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `engagement_models` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(40) NOT NULL,
  `name` varchar(100) NOT NULL,
  `cadence` varchar(80) NOT NULL,
  `ideal_for` text NOT NULL,
  `includes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`includes`)),
  `default_disciplines` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`default_disciplines`)),
  `default_budget_tier` varchar(100) DEFAULT NULL,
  `default_timeline` varchar(100) DEFAULT NULL,
  `is_highlighted` tinyint(1) NOT NULL DEFAULT 0,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `engagement_models`
--

LOCK TABLES `engagement_models` WRITE;
/*!40000 ALTER TABLE `engagement_models` DISABLE KEYS */;
INSERT INTO `engagement_models` VALUES (1,'Model 01','Diagnostic Sprint','7–10 Business Days','Leadership teams seeking commercial clarity before committing build or media budgets.','[\"Full digital, brand, funnel & stack audit\",\"Written 90-day sequenced growth blueprint\",\"Prioritized budget & vendor consolidation plan\"]','[\"Strategic Business Consultancy\"]','Under £2,500 (Targeted Audit / Sprint)','Immediate (Next 2 weeks)',0,1,1,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(2,'Model 02','Flagship Build','4–10 Weeks · Fixed Scope','Businesses commissioning a high-impact brand identity, website/app, or commercial launch film.','[\"Fixed milestone schedule & transparent quote\",\"Coordinated creative, copy & engineering delivery\",\"100% source code, design & master-asset ownership\"]','[\"Graphic Design & Brand Systems\",\"Web & Mobile App Engineering\"]','£7,500 – £20,000','Within 30 days',0,2,1,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(3,'Model 03','Integrated Growth Partner','Monthly Executive Retainer','Ambitious firms replacing fragmented vendors with one dedicated 5-discipline digital department.','[\"Dedicated lead consultant + weekly KPI governance\",\"Ongoing video production, graphics & platform evolution\",\"Full-funnel paid acquisition, SEO & CRO optimization\"]','[\"Strategic Business Consultancy\",\"Video Production & Post-Production\",\"Graphic Design & Brand Systems\",\"Web & Mobile App Engineering\",\"Full-Funnel Digital Marketing\"]','£20,000+ / Full Retainer','Within 30 days',1,3,1,'2026-12-30 12:15:26','2026-12-30 12:15:26');
/*!40000 ALTER TABLE `engagement_models` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `faqs`
--

DROP TABLE IF EXISTS `faqs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `faqs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `category` varchar(80) NOT NULL DEFAULT 'General',
  `question` varchar(255) NOT NULL,
  `answer` text NOT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `faqs_pub_sort_idx` (`is_published`,`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faqs`
--

LOCK TABLES `faqs` WRITE;
/*!40000 ALTER TABLE `faqs` DISABLE KEYS */;
INSERT INTO `faqs` VALUES (1,'Engagement Model','Why does Nasir Digital Consultancy start with strategy before creative or development?','Most digital waste happens when businesses hire a video editor, designer, developer, or ad buyer before diagnosing the real commercial bottleneck. Our consultancy phase aligns leadership on positioning, offer structure, conversion flow, and priorities so every asset built afterwards serves one measurable business outcome.',1,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(2,'Engagement Model','Can we engage a single specialist team, or do we need the full 360° retainer?','You can engage NDC either for a focused discipline — such as a flagship website build, brand identity overhaul, or monthly video editing suite — or as your complete outsourced growth department combining consultancy, creative, engineering, and marketing under one accountable lead.',2,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(3,'Company & Compliance','Is Nasir Digital Consultancy a registered UK company?','Yes. NASIR DIGITAL CONSULTANCY LIMITED is registered in England & Wales (Company No. 15349586) with its registered office at 22 Kingsley Terrace, Newcastle Upon Tyne, NE4 6PN, United Kingdom. We operate with formal service agreements, clear deliverables, and transparent invoicing.',3,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(4,'Working Globally','Do you only work with UK clients, or do you support international businesses?','While we are headquartered in the United Kingdom and serve British B2B and D2C companies closely, our advisory and execution teams collaborate smoothly with clients across Europe, North America, the Middle East, and South Asia using structured async reviews and scheduled strategy calls.',4,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(5,'Delivery & Ownership','Do we retain full ownership of source code, designs, and video masters?','Yes. Upon completion and final settlement of each agreed milestone, your business retains 100% ownership of custom websites, application source code, approved brand assets, design files, and final video deliverables.',5,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(6,'Timelines','What are typical turnaround times for audits, websites, and creative packs?','Initial strategy audits and written diagnostic roadmaps are typically delivered within 7–10 business days. Corporate websites generally launch in 4–6 weeks, custom web/mobile applications in 6–12 weeks depending on scope, and video/graphic creative packs operate on agile weekly delivery cycles.',6,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(7,'Investment','How are engagements priced?','We quote transparently after the initial Strategy Audit so pricing reflects real scope rather than guesswork. Projects are available as fixed-scope milestones (for audits, brand systems, websites, and apps) or structured monthly partnerships (for ongoing video, design, marketing, and advisory support).',7,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(8,'Getting Started','What happens immediately after we submit the Strategy Audit form?','You receive a unique NDC reference code on screen immediately. Within one business day (Monday–Saturday, 9:00 AM – 8:00 PM GMT), a senior consultant reviews your brief, researches your current digital footprint, and reaches out via your preferred channel to schedule your diagnostic call.',8,1,'2026-12-30 12:15:27','2026-12-30 12:15:27');
/*!40000 ALTER TABLE `faqs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) unsigned NOT NULL,
  `reserved_at` int(10) unsigned DEFAULT NULL,
  `available_at` int(10) unsigned NOT NULL,
  `created_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `legal_pages`
--

DROP TABLE IF EXISTS `legal_pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `legal_pages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(40) NOT NULL,
  `title` varchar(140) NOT NULL,
  `body_markdown` text NOT NULL,
  `seo_title` varchar(180) DEFAULT NULL,
  `seo_description` varchar(320) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `legal_pages_slug_unique` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `legal_pages`
--

LOCK TABLES `legal_pages` WRITE;
/*!40000 ALTER TABLE `legal_pages` DISABLE KEYS */;
INSERT INTO `legal_pages` VALUES (1,'privacy','Privacy Policy','{{company_name}} respects your privacy and handles all business inquiry data in accordance with UK GDPR and the Data Protection Act 2018.\n\n## 1. Data We Collect\n\nWhen you submit a Strategy Audit brief, we collect your name, work email, company name, optional website and phone number, selected disciplines, indicative investment range, timeline, and project brief solely to evaluate and respond to your inquiry.\n\n## 2. Confidentiality & Storage\n\nWe never sell, rent, or distribute inquiry data to third-party brokers. Records are stored securely and restricted strictly to authorized NDC consultants. You may request access to or deletion of your submission at any time by emailing [{{contact_email}}](mailto:{{contact_email}}).',NULL,NULL,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(2,'terms','Terms of Service','These Terms govern access to the website and advisory engagements contracted with {{company_name}} ({{office_address}}).\n\n## 1. Proposals & Statements of Work\n\nInformation published on this website describes our capabilities and representative blueprints. Every commercial engagement is formalized through a dedicated written Statement of Work (SOW) specifying scope, milestones, pricing, and delivery timelines.\n\n## 2. Intellectual Property Ownership\n\nUpon full and final settlement of invoices for an agreed milestone, all custom deliverables — including application source code, approved brand designs, and final video masters — transfer to the client entity in accordance with the signed SOW.',NULL,NULL,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(3,'sla','Service Level Agreement (SLA)','Our Service Level Agreement reflects our operational commitment to responsive executive communication and structured multi-team delivery.\n\n## 1. Operating Hours & Response Targets\n\nStandard operating hours are {{business_hours}}. New Strategy Audit briefs receive a consultant response within 1 business day. Active retainer clients receive prioritized status updates and scheduled weekly reviews.\n\n## 2. Revision & Quality Standards\n\nAll creative, video, and software deliverables pass internal quality review prior to client staging delivery. Revision windows and acceptance criteria are explicitly defined within each project Statement of Work.',NULL,NULL,'2026-12-30 12:15:26','2026-12-30 12:15:26');
/*!40000 ALTER TABLE `legal_pages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000000_create_users_table',1),(2,'0001_01_01_000001_create_cache_table',1),(3,'0001_01_01_000002_create_jobs_table',1),(4,'2026_12_30_100001_create_services_table',1),(5,'2026_12_30_100002_create_case_studies_table',1),(6,'2026_12_30_100003_create_consultation_requests_table',1),(7,'2026_12_30_100004_create_faqs_table',1),(8,'2026_12_30_100005_create_site_settings_table',1),(9,'2026_12_30_200001_add_rbac_and_hardening_columns',1),(10,'2026_12_30_200002_create_audit_logs_table',1),(11,'2026_12_30_300001_upgrade_case_studies_and_create_gallery_table',1),(12,'2026_12_30_300002_create_testimonials_table',1),(13,'2026_12_30_300003_create_blog_tables',1),(14,'2026_12_30_300004_create_analytics_and_lead_attribution',1),(15,'2026_12_30_400001_create_clients_and_contacts_tables',1),(16,'2026_12_30_400002_create_proposals_tables',1),(17,'2026_12_30_500001_optimize_database_indexes',1),(18,'2026_12_31_100001_add_short_label_to_services_and_create_work_categories_table',1),(19,'2026_12_31_100002_create_cms_content_tables',1),(20,'2027_01_01_100001_add_modern_platform_features',2);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `newsletter_subscribers`
--

DROP TABLE IF EXISTS `newsletter_subscribers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `newsletter_subscribers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(180) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `confirm_token_hash` varchar(64) DEFAULT NULL,
  `unsubscribe_token_hash` varchar(64) NOT NULL,
  `source_path` varchar(180) DEFAULT NULL,
  `confirmed_at` timestamp NULL DEFAULT NULL,
  `unsubscribed_at` timestamp NULL DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `newsletter_subscribers_email_unique` (`email`),
  UNIQUE KEY `newsletter_subscribers_unsubscribe_token_hash_unique` (`unsubscribe_token_hash`),
  UNIQUE KEY `newsletter_subscribers_confirm_token_hash_unique` (`confirm_token_hash`),
  KEY `newsletter_subscribers_status_index` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `newsletter_subscribers`
--

LOCK TABLES `newsletter_subscribers` WRITE;
/*!40000 ALTER TABLE `newsletter_subscribers` DISABLE KEYS */;
/*!40000 ALTER TABLE `newsletter_subscribers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outbound_logs`
--

DROP TABLE IF EXISTS `outbound_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outbound_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `channel` varchar(24) NOT NULL,
  `recipient` varchar(120) NOT NULL,
  `subject` varchar(200) NOT NULL,
  `status` varchar(20) NOT NULL,
  `error_message` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `outbound_logs_channel_index` (`channel`),
  KEY `outbound_logs_status_index` (`status`),
  KEY `outbound_logs_created_at_index` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outbound_logs`
--

LOCK TABLES `outbound_logs` WRITE;
/*!40000 ALTER TABLE `outbound_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `outbound_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `page_views`
--

DROP TABLE IF EXISTS `page_views`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `page_views` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `path` varchar(255) NOT NULL,
  `resource_type` varchar(40) DEFAULT NULL,
  `resource_slug` varchar(180) DEFAULT NULL,
  `lead_source` varchar(100) DEFAULT NULL,
  `referrer_host` varchar(120) DEFAULT NULL,
  `visitor_hash` varchar(64) DEFAULT NULL,
  `viewed_on` date NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `pv_created_type_visitor_idx` (`created_at`,`resource_type`,`visitor_hash`),
  KEY `pv_type_created_slug_idx` (`resource_type`,`created_at`,`resource_slug`),
  KEY `pv_created_path_idx` (`created_at`,`path`),
  KEY `pv_created_source_idx` (`created_at`,`lead_source`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `page_views`
--

LOCK TABLES `page_views` WRITE;
/*!40000 ALTER TABLE `page_views` DISABLE KEYS */;
/*!40000 ALTER TABLE `page_views` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `posts`
--

DROP TABLE IF EXISTS `posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `posts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(180) NOT NULL,
  `title` varchar(200) NOT NULL,
  `excerpt` varchar(400) NOT NULL,
  `content` longtext NOT NULL,
  `featured_image_path` varchar(255) DEFAULT NULL,
  `category_id` bigint(20) unsigned DEFAULT NULL,
  `author_id` bigint(20) unsigned DEFAULT NULL,
  `author_title` varchar(120) DEFAULT NULL,
  `tags` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`tags`)),
  `status` varchar(20) NOT NULL DEFAULT 'draft',
  `published_at` timestamp NULL DEFAULT NULL,
  `reading_time_minutes` smallint(5) unsigned NOT NULL DEFAULT 1,
  `seo_title` varchar(180) DEFAULT NULL,
  `seo_description` varchar(320) DEFAULT NULL,
  `canonical_url` varchar(255) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `posts_slug_unique` (`slug`),
  KEY `posts_author_id_foreign` (`author_id`),
  KEY `posts_del_status_pub_idx` (`deleted_at`,`status`,`published_at`),
  KEY `posts_cat_del_status_pub_idx` (`category_id`,`deleted_at`,`status`,`published_at`),
  KEY `posts_del_updated_idx` (`deleted_at`,`updated_at`),
  KEY `posts_del_status_updated_idx` (`deleted_at`,`status`,`updated_at`),
  CONSTRAINT `posts_author_id_foreign` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `posts_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `blog_categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `posts`
--

LOCK TABLES `posts` WRITE;
/*!40000 ALTER TABLE `posts` DISABLE KEYS */;
/*!40000 ALTER TABLE `posts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `process_stages`
--

DROP TABLE IF EXISTS `process_stages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `process_stages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `step_number` varchar(12) NOT NULL,
  `title` varchar(120) NOT NULL,
  `duration_label` varchar(60) NOT NULL,
  `window_label` varchar(60) NOT NULL,
  `home_summary` text NOT NULL,
  `process_summary` text NOT NULL,
  `outputs` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`outputs`)),
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `process_stages`
--

LOCK TABLES `process_stages` WRITE;
/*!40000 ALTER TABLE `process_stages` DISABLE KEYS */;
INSERT INTO `process_stages` VALUES (1,'01','Discovery & Commercial Audit','Days 1–7','Week 1','We audit your commercial model, conversion funnel, creative authority, and tech stack to isolate the real bottleneck before execution begins.','We listen to leadership before recommending a single deliverable. Every assumption is tested against revenue reality, customer friction, and existing analytics.','[\"Stakeholder & leadership diagnostic interview\",\"Website, brand, video & ad-account audit\",\"Competitor positioning & offer gap review\",\"Technical architecture & hosting cost assessment\"]',1,1,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(2,'02','Written 90-Day Strategy Blueprint','Days 8–14','Week 2','Senior consultants deliver a written 90-day roadmap connecting strategy, video, brand design, engineering, and acquisition to clear KPIs.','You receive a clear, prioritized action plan linking strategy directly to deliverables across video, graphic design, engineering, and digital marketing.','[\"Sequenced roadmap with clear dependencies\",\"Fixed milestone quotes or monthly partnership scope\",\"Defined KPIs, target conversion events & SLA commitments\",\"Single accountable lead consultant assignment\"]',2,1,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(3,'03','Coordinated Multi-Team Execution','Weeks 3–10','Weeks 3–10','Our in-house editors, designers, developers, and marketers build from one shared brief — eliminating agency handoff friction and wasted spend.','All five in-house teams execute from the same shared brief — so brand guides match web templates, ad copy matches landing pages, and video cuts reinforce the sales narrative.','[\"Weekly milestone check-ins & live preview links\",\"Unified brand, web, video & marketing QA checklist\",\"Structured feedback rounds with zero email chaos\",\"Full staging review before every public launch\"]',3,1,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(4,'04','Measurement, Handover & Scale','Ongoing Cadence','Ongoing','Weekly executive scorecards link creative output, site performance, and paid acquisition directly to qualified commercial pipeline.','Post-launch is where compounding begins. We deliver full IP ownership, train your team on admin controls, and iterate using real pipeline attribution.','[\"Full source-code, design & master-video handover\",\"Admin panel walkthrough & technical documentation\",\"Weekly marketing attribution & creative-testing loop\",\"Quarterly strategic recalibration sessions\"]',4,1,'2026-12-30 12:15:26','2026-12-30 12:15:26');
/*!40000 ALTER TABLE `process_stages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `proposal_items`
--

DROP TABLE IF EXISTS `proposal_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `proposal_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `proposal_id` bigint(20) unsigned NOT NULL,
  `title` varchar(180) NOT NULL,
  `description` text DEFAULT NULL,
  `quantity` decimal(8,2) NOT NULL DEFAULT 1.00,
  `unit_price_minor` bigint(20) unsigned NOT NULL DEFAULT 0,
  `line_total_minor` bigint(20) unsigned NOT NULL DEFAULT 0,
  `sort_order` smallint(5) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `proposal_items_prop_sort_idx` (`proposal_id`,`sort_order`),
  CONSTRAINT `proposal_items_proposal_id_foreign` FOREIGN KEY (`proposal_id`) REFERENCES `proposals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `proposal_items`
--

LOCK TABLES `proposal_items` WRITE;
/*!40000 ALTER TABLE `proposal_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `proposal_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `proposals`
--

DROP TABLE IF EXISTS `proposals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `proposals` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `proposal_number` varchar(40) NOT NULL,
  `version` smallint(5) unsigned NOT NULL DEFAULT 1,
  `parent_proposal_id` bigint(20) unsigned DEFAULT NULL,
  `client_id` bigint(20) unsigned NOT NULL,
  `consultation_request_id` bigint(20) unsigned DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `executive_summary` text DEFAULT NULL,
  `scope_markdown` longtext DEFAULT NULL,
  `terms_conditions` text DEFAULT NULL,
  `currency` varchar(3) NOT NULL DEFAULT 'GBP',
  `subtotal_minor` bigint(20) unsigned NOT NULL DEFAULT 0,
  `discount_minor` bigint(20) unsigned NOT NULL DEFAULT 0,
  `tax_rate` decimal(5,2) NOT NULL DEFAULT 0.00,
  `tax_minor` bigint(20) unsigned NOT NULL DEFAULT 0,
  `total_minor` bigint(20) unsigned NOT NULL DEFAULT 0,
  `status` varchar(28) NOT NULL DEFAULT 'draft',
  `share_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `share_token_hash` varchar(64) DEFAULT NULL,
  `share_token_encrypted` text DEFAULT NULL,
  `stripe_payment_url` varchar(500) DEFAULT NULL,
  `valid_until` date DEFAULT NULL,
  `sent_at` timestamp NULL DEFAULT NULL,
  `viewed_at` timestamp NULL DEFAULT NULL,
  `accepted_at` timestamp NULL DEFAULT NULL,
  `accepted_by_name` varchar(140) DEFAULT NULL,
  `accepted_by_user_id` bigint(20) unsigned DEFAULT NULL,
  `accepted_ip` varchar(45) DEFAULT NULL,
  `client_feedback` text DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `proposals_proposal_number_unique` (`proposal_number`),
  UNIQUE KEY `proposals_share_token_hash_unique` (`share_token_hash`),
  KEY `proposals_consultation_request_id_foreign` (`consultation_request_id`),
  KEY `proposals_created_by_foreign` (`created_by`),
  KEY `proposals_accepted_by_user_id_foreign` (`accepted_by_user_id`),
  KEY `proposals_client_del_status_idx` (`client_id`,`deleted_at`,`status`),
  KEY `proposals_del_status_idx` (`deleted_at`,`status`),
  KEY `proposals_parent_version_idx` (`parent_proposal_id`,`version`),
  CONSTRAINT `proposals_accepted_by_user_id_foreign` FOREIGN KEY (`accepted_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `proposals_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `proposals_consultation_request_id_foreign` FOREIGN KEY (`consultation_request_id`) REFERENCES `consultation_requests` (`id`) ON DELETE SET NULL,
  CONSTRAINT `proposals_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `proposals_parent_proposal_id_foreign` FOREIGN KEY (`parent_proposal_id`) REFERENCES `proposals` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `proposals`
--

LOCK TABLES `proposals` WRITE;
/*!40000 ALTER TABLE `proposals` DISABLE KEYS */;
/*!40000 ALTER TABLE `proposals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `services` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(255) NOT NULL,
  `pillar_number` varchar(10) NOT NULL,
  `title` varchar(255) NOT NULL,
  `short_label` varchar(60) DEFAULT NULL,
  `tagline` varchar(255) NOT NULL,
  `summary` text NOT NULL,
  `description` text NOT NULL,
  `deliverables` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`deliverables`)),
  `outcomes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`outcomes`)),
  `image_path` varchar(255) DEFAULT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `services_slug_unique` (`slug`),
  KEY `services_is_active_sort_order_index` (`is_active`,`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES (1,'strategic-consultancy','01','Strategic Business Consultancy','Consultancy','Diagnose the bottleneck before investing a single pound in execution.','Senior advisory covering business model diagnosis, digital infrastructure audits, operational bottlenecks, and sequenced 90-day growth roadmaps.','Most businesses do not suffer from a lack of vendors; they suffer from disconnected decisions. Our consultants sit with leadership first to listen deeply, audit commercial performance, inspect customer journeys, and map what actually prevents revenue or operational scale. Every downstream video, brand asset, software build, and marketing campaign is governed by that written strategy.','[\"Executive discovery & commercial bottleneck audit\",\"Customer acquisition & conversion funnel diagnostics\",\"Technology stack, CRM & workflow architecture review\",\"Sequenced 90-day execution & budget allocation roadmap\",\"Competitive positioning & offer structure refinement\",\"Bi-weekly board-level reporting & KPI governance\"]','[\"Single accountable roadmap across creative, tech & marketing\",\"Elimination of wasted ad spend and duplicated vendor retainers\",\"Clear KPI baselines before build or media spend begins\"]','/images/ndc/work-digital-platform.webp',1,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(2,'video-production','02','Video Production & Post-Production','Video Suite','Cinema-grade commercial editing built to retain attention and convert.','Dedicated senior editors producing executive brand films, product explainers, paid-ad video creatives, and multi-platform retention reels.','Modern buying committees judge authority within the first four seconds of video. Our in-house editing and post-production suite transforms raw footage, founder interviews, and product captures into structured commercial narratives — calibrated with color grading, motion typography, sound design, and platform-native aspect ratios ready for websites, sales decks, and paid social.','[\"Commercial brand films & company overview showreels\",\"High-retention paid social ad cuts (Meta, YouTube, LinkedIn)\",\"Founder authority & executive thought-leadership series\",\"Color grading, audio mastering & custom sound design\",\"Motion graphics, kinetic typography & product explainers\",\"Multi-ratio delivery packs (16:9, 9:16, 1:1) with captions\"]','[\"Stronger hook retention across paid and organic video feeds\",\"Broadcast-ready polish aligned with brand guidelines\",\"Predictable monthly creative throughput for testing\"]','/images/ndc/pillar-video.webp',2,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(3,'graphic-design-brand','03','Graphic Design & Brand Systems','Brand Design','Visual identity engineered to signal enterprise credibility at a glance.','Comprehensive brand identities, design systems, investor pitch decks, campaign creative packs, and print-ready corporate collateral.','Visual inconsistency quietly erodes trust — especially when a business raises prices or enters competitive UK and international markets. Our masterclass designers craft cohesive, typographically disciplined visual systems that unify your website, social channels, advertising creative, sales proposals, and packaging under one unmistakable standard.','[\"Brand identity systems, marks & typographic hierarchies\",\"Comprehensive digital & print brand guideline manuals\",\"High-converting static ad creative & carousel systems\",\"Investor pitch decks, sales proposals & capability brochures\",\"Product packaging, retail visuals & exhibition graphics\",\"Reusable Figma & social template libraries for internal teams\"]','[\"Cohesive premium presence across every client touchpoint\",\"Faster campaign launch cycles with scalable design kits\",\"Higher perceived value in proposals and procurement reviews\"]','/images/ndc/pillar-design.webp',3,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(4,'web-app-engineering','04','Web & Mobile App Engineering','Web & Apps','Fast, maintainable digital platforms engineered for commercial scale.','Custom websites, full-stack web applications, e-commerce platforms, client portals, and mobile apps built with React, Next.js, Vue, and Laravel.','A website or application should never be a fragile brochure. Our engineering team architects responsive, SEO-ready, conversion-focused platforms and operational software tailored to your exact workflows — from corporate flagship websites and custom admin dashboards to booking engines, SaaS MVPs, and cross-platform mobile applications.','[\"Custom corporate websites & high-conversion landing funnels\",\"Full-stack web applications, portals & internal dashboards\",\"Laravel, React, Vue & Next.js architecture and APIs\",\"E-commerce storefronts with secure payment integrations\",\"iOS & Android mobile application development\",\"Performance optimization, security hardening & technical SEO\"]','[\"Sub-second perceived load speeds and reliable uptime\",\"Full source-code and IP ownership with clean documentation\",\"Built-in CMS and CRM controls for effortless team updates\"]','/images/ndc/pillar-engineering.webp',4,1,'2026-12-30 12:15:27','2026-12-30 12:15:27'),(5,'digital-marketing','05','Full-Funnel Digital Marketing','Marketing','Measurable acquisition systems anchored to real pipeline revenue.','Integrated paid media, search optimization, landing-page conversion testing, lead-nurturing automation, and executive attribution reporting.','Creative excellence and clean software achieve their full commercial return when paired with disciplined distribution. Our marketing specialists work side by side with our editors, designers, and developers — rapidly testing creative variations, optimizing landing experiences, and reporting on qualified pipeline rather than vanity impressions.','[\"Paid acquisition management (Meta, Google Search, LinkedIn, YouTube)\",\"Technical & content SEO strategy with conversion tracking\",\"Funnel architecture, A\\/B testing & landing page CRO\",\"Email, WhatsApp & CRM lead-nurturing automation\",\"Server-side analytics, GA4 & revenue attribution setup\",\"Weekly performance reviews & executive growth dashboards\"]','[\"Transparent cost-per-qualified-lead and ROAS visibility\",\"Rapid feedback loops linking ad data directly to creative\",\"Compounding organic authority alongside paid demand capture\"]','/images/ndc/hero-boardroom.webp',5,1,'2026-12-30 12:15:27','2026-12-30 12:15:27');
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `site_settings`
--

DROP TABLE IF EXISTS `site_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `site_settings` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `key` varchar(255) NOT NULL,
  `value` text DEFAULT NULL,
  `group` varchar(60) NOT NULL DEFAULT 'general',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `site_settings_key_unique` (`key`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `site_settings`
--

LOCK TABLES `site_settings` WRITE;
/*!40000 ALTER TABLE `site_settings` DISABLE KEYS */;
INSERT INTO `site_settings` VALUES (1,'company_name','NASIR DIGITAL CONSULTANCY LIMITED','identity','2026-12-30 12:15:27','2026-12-30 12:15:27'),(2,'short_name','Nasir Digital Consultancy','identity','2026-12-30 12:15:27','2026-12-30 12:15:27'),(3,'company_number','15349586','identity','2026-12-30 12:15:27','2026-12-30 12:15:27'),(4,'registration_jurisdiction','Registered in England & Wales','identity','2026-12-30 12:15:27','2026-12-30 12:15:27'),(5,'office_address','22 Kingsley Terrace, Newcastle Upon Tyne, England, NE4 6PN, United Kingdom','contact','2026-12-30 12:15:27','2026-12-30 12:15:27'),(6,'contact_email','info@ndc-agency.co.uk','contact','2026-12-30 12:15:27','2026-12-30 12:15:27'),(7,'whatsapp_number','+44 7449 728800','contact','2026-12-30 12:15:27','2026-12-30 12:15:27'),(8,'whatsapp_link','https://wa.me/447449728800','contact','2026-12-30 12:15:27','2026-12-30 12:15:27'),(9,'business_hours','Monday – Saturday, 9:00 AM – 8:00 PM GMT','contact','2026-12-30 12:15:27','2026-12-30 12:15:27'),(10,'youtube_url','https://www.youtube.com/@Nasdigitalgrowth','social','2026-12-30 12:15:27','2026-12-30 12:15:27'),(11,'availability_label','Accepting Q1 2027 Advisory Partners','operations','2026-12-30 12:15:27','2026-12-30 12:15:27'),(12,'showreel_url','https://www.youtube.com/@Nasdigitalgrowth','media','2026-12-30 12:15:27','2026-12-30 12:15:27');
/*!40000 ALTER TABLE `site_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `testimonials`
--

DROP TABLE IF EXISTS `testimonials`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `testimonials` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `client_name` varchar(120) NOT NULL,
  `client_designation` varchar(140) NOT NULL,
  `company_name` varchar(150) NOT NULL,
  `avatar_path` varchar(255) DEFAULT NULL,
  `content` text NOT NULL,
  `rating` tinyint(3) unsigned DEFAULT NULL,
  `is_verified` tinyint(1) NOT NULL DEFAULT 0,
  `is_featured` tinyint(1) NOT NULL DEFAULT 0,
  `status` varchar(20) NOT NULL DEFAULT 'draft',
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `testimonials_del_public_idx` (`deleted_at`,`status`,`is_verified`,`is_featured`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `testimonials`
--

LOCK TABLES `testimonials` WRITE;
/*!40000 ALTER TABLE `testimonials` DISABLE KEYS */;
/*!40000 ALTER TABLE `testimonials` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(30) NOT NULL DEFAULT 'editor',
  `client_id` bigint(20) unsigned DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  KEY `users_role_is_active_index` (`role`,`is_active`),
  KEY `users_client_id_foreign` (`client_id`),
  KEY `users_active_name_idx` (`is_active`,`name`),
  CONSTRAINT `users_client_id_foreign` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'NDC Executive Admin','admin@ndc-agency.co.uk','2026-12-30 12:15:27','$2y$12$hTckaZCSnshK/zBdryt27O5yAwGM2AYX.DTNIN0AqLjfA3JLI09GO','super_admin',NULL,1,NULL,NULL,'2026-12-30 12:15:27','2026-12-30 12:15:27');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `work_categories`
--

DROP TABLE IF EXISTS `work_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `work_categories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(60) NOT NULL,
  `name` varchar(80) NOT NULL,
  `short_label` varchar(40) DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `work_categories_slug_unique` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `work_categories`
--

LOCK TABLES `work_categories` WRITE;
/*!40000 ALTER TABLE `work_categories` DISABLE KEYS */;
INSERT INTO `work_categories` VALUES (1,'consultancy','Strategic Consultancy','Consultancy','Commercial diagnostics, positioning, and 90-day roadmaps.',1,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(2,'video','Video Production','Video','Brand films, showreels, and high-retention ad edits.',2,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(3,'graphics','Brand & Design','Brand Design','Visual identities, design systems, and pitch collateral.',3,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(4,'development','Web & App Engineering','Engineering','Custom websites, portals, e-commerce, and mobile apps.',4,'2026-12-30 12:15:26','2026-12-30 12:15:26'),(5,'marketing','Digital Marketing','Marketing','Paid acquisition, technical SEO, CRO, and attribution.',5,'2026-12-30 12:15:26','2026-12-30 12:15:26');
/*!40000 ALTER TABLE `work_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'ndc_digital'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2027-01-01 12:33:27
