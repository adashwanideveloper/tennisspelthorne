-- Made from the SQLite database by: php artisan data:mysql
-- Importing this file replaces the tables that are already there.

SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `announcements`;

DROP TABLE IF EXISTS `api_keys`;

DROP TABLE IF EXISTS `assessment_files`;

DROP TABLE IF EXISTS `assessments`;

DROP TABLE IF EXISTS `banners`;

DROP TABLE IF EXISTS `bookings`;

DROP TABLE IF EXISTS `cache`;

DROP TABLE IF EXISTS `cache_locks`;

DROP TABLE IF EXISTS `club_sessions`;

DROP TABLE IF EXISTS `coaches`;

DROP TABLE IF EXISTS `enrolments`;

DROP TABLE IF EXISTS `failed_jobs`;

DROP TABLE IF EXISTS `guardians`;

DROP TABLE IF EXISTS `imports`;

DROP TABLE IF EXISTS `job_batches`;

DROP TABLE IF EXISTS `jobs`;

DROP TABLE IF EXISTS `locations`;

DROP TABLE IF EXISTS `membership_plans`;

DROP TABLE IF EXISTS `memberships`;

DROP TABLE IF EXISTS `notices`;

DROP TABLE IF EXISTS `offers`;

DROP TABLE IF EXISTS `orders`;

DROP TABLE IF EXISTS `pages`;

DROP TABLE IF EXISTS `payments`;

DROP TABLE IF EXISTS `personal_access_tokens`;

DROP TABLE IF EXISTS `players`;

DROP TABLE IF EXISTS `programmes`;

DROP TABLE IF EXISTS `push_tokens`;

DROP TABLE IF EXISTS `session_requests`;

DROP TABLE IF EXISTS `sessions`;

DROP TABLE IF EXISTS `settings`;

DROP TABLE IF EXISTS `sports`;

DROP TABLE IF EXISTS `staff_roles`;

DROP TABLE IF EXISTS `users`;

DROP TABLE IF EXISTS `verification_codes`;

DROP TABLE IF EXISTS `migrations`;

create table `migrations` (`id` int unsigned not null auto_increment primary key, `migration` varchar(255) not null, `batch` int not null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

create table `users` (`id` bigint unsigned not null auto_increment primary key, `role` varchar(20) not null, `first_name` varchar(80) not null, `last_name` varchar(80) not null, `email` varchar(255) null, `pending_email` varchar(255) null, `mobile` varchar(20) null, `email_verified_at` timestamp null, `password` varchar(255) null, `is_active` tinyint(1) not null default '1', `terms_accepted_at` timestamp null, `terms_version` varchar(40) null, `last_login_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `users` add index `users_role_index`(`role`);

alter table `users` add unique `users_email_unique`(`email`);

alter table `users` add unique `users_mobile_unique`(`mobile`);

create table `verification_codes` (`id` bigint unsigned not null auto_increment primary key, `email` varchar(255) not null, `purpose` varchar(20) not null, `code_hash` varchar(255) not null, `attempts` tinyint unsigned not null default '0', `sent_at` datetime not null, `expires_at` datetime not null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `verification_codes` add unique `verification_codes_email_purpose_unique`(`email`, `purpose`);

create table `sessions` (`id` varchar(255) not null, `user_id` bigint unsigned null, `ip_address` varchar(45) null, `user_agent` text null, `payload` longtext not null, `last_activity` int not null, primary key (`id`)) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `sessions` add index `sessions_user_id_index`(`user_id`);

alter table `sessions` add index `sessions_last_activity_index`(`last_activity`);

create table `cache` (`key` varchar(255) not null, `value` mediumtext not null, `expiration` bigint not null, primary key (`key`)) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `cache` add index `cache_expiration_index`(`expiration`);

create table `cache_locks` (`key` varchar(255) not null, `owner` varchar(255) not null, `expiration` bigint not null, primary key (`key`)) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `cache_locks` add index `cache_locks_expiration_index`(`expiration`);

create table `jobs` (`id` bigint unsigned not null auto_increment primary key, `queue` varchar(255) not null, `payload` longtext not null, `attempts` smallint unsigned not null, `reserved_at` int unsigned null, `available_at` int unsigned not null, `created_at` int unsigned not null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `jobs` add index `jobs_queue_index`(`queue`);

create table `job_batches` (`id` varchar(255) not null, `name` varchar(255) not null, `total_jobs` int not null, `pending_jobs` int not null, `failed_jobs` int not null, `failed_job_ids` longtext not null, `options` mediumtext null, `cancelled_at` int null, `created_at` int not null, `finished_at` int null, primary key (`id`)) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

create table `failed_jobs` (`id` bigint unsigned not null auto_increment primary key, `uuid` varchar(255) not null, `connection` varchar(255) not null, `queue` varchar(255) not null, `payload` longtext not null, `exception` longtext not null, `failed_at` timestamp not null default CURRENT_TIMESTAMP) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `failed_jobs` add index `failed_jobs_connection_queue_failed_at_index`(`connection`, `queue`, `failed_at`);

alter table `failed_jobs` add unique `failed_jobs_uuid_unique`(`uuid`);

create table `personal_access_tokens` (`id` bigint unsigned not null auto_increment primary key, `tokenable_type` varchar(255) not null, `tokenable_id` bigint unsigned not null, `name` text not null, `token` varchar(64) not null, `abilities` text null, `last_used_at` timestamp null, `expires_at` timestamp null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `personal_access_tokens` add index `personal_access_tokens_tokenable_type_tokenable_id_index`(`tokenable_type`, `tokenable_id`);

alter table `personal_access_tokens` add unique `personal_access_tokens_token_unique`(`token`);

alter table `personal_access_tokens` add index `personal_access_tokens_expires_at_index`(`expires_at`);

create table `sports` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(80) not null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `sports` add unique `sports_name_unique`(`name`);

create table `locations` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(120) not null, `address` varchar(255) null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `locations` add unique `locations_name_unique`(`name`);

create table `guardians` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `user_id` bigint unsigned not null, `telephone` varchar(20) null, `address_line_1` varchar(120) null, `address_line_2` varchar(120) null, `town` varchar(80) null, `county` varchar(80) null, `postcode` varchar(12) null, `notes` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `guardians` add constraint `guardians_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `guardians` add unique `guardians_code_unique`(`code`);

alter table `guardians` add unique `guardians_user_id_unique`(`user_id`);

create table `players` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `guardian_id` bigint unsigned not null, `user_id` bigint unsigned null, `first_name` varchar(80) not null, `last_name` varchar(80) not null, `date_of_birth` date not null, `gender` varchar(20) not null, `sport_id` bigint unsigned null, `location_id` bigint unsigned null, `experience` varchar(500) null, `school_year` varchar(40) null, `emergency_name` varchar(120) null, `emergency_relationship` varchar(60) null, `emergency_phone` varchar(20) null, `photo_path` varchar(255) null, `legacy_membership_number` varchar(60) null, `joined_on` date not null, `is_active` tinyint(1) not null default '1', `notes` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `players` add constraint `players_guardian_id_foreign` foreign key (`guardian_id`) references `guardians` (`id`) on delete cascade;

alter table `players` add constraint `players_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete set null;

alter table `players` add constraint `players_sport_id_foreign` foreign key (`sport_id`) references `sports` (`id`) on delete restrict;

alter table `players` add constraint `players_location_id_foreign` foreign key (`location_id`) references `locations` (`id`) on delete restrict;

alter table `players` add unique `players_code_unique`(`code`);

alter table `players` add unique `players_user_id_unique`(`user_id`);

alter table `players` add index `players_legacy_membership_number_index`(`legacy_membership_number`);

create table `coaches` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `user_id` bigint unsigned not null, `qualification` varchar(120) null, `bio` varchar(1000) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `coaches` add constraint `coaches_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `coaches` add unique `coaches_code_unique`(`code`);

alter table `coaches` add unique `coaches_user_id_unique`(`user_id`);

create table `membership_plans` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(120) not null, `description` varchar(1000) null, `price_pence` int unsigned not null, `billing_type` varchar(20) not null, `validity_count` smallint unsigned not null, `validity_unit` varchar(10) not null, `session_limit` smallint unsigned null, `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `membership_plans` add unique `membership_plans_name_unique`(`name`);

create table `pages` (`id` bigint unsigned not null auto_increment primary key, `slug` varchar(40) not null, `title` varchar(120) not null, `body` text not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `pages` add unique `pages_slug_unique`(`slug`);

create table `settings` (`key` varchar(60) not null, `value` text null, primary key (`key`)) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `membership_plans` add `slug` varchar(140) null;

alter table `membership_plans` add `features` text null;

alter table `membership_plans` add `position` smallint unsigned not null default '0';

alter table `membership_plans` add unique `membership_plans_slug_unique`(`slug`);

create table `session_requests` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `first_name` varchar(80) not null, `last_name` varchar(80) not null, `email` varchar(255) not null, `phone` varchar(20) not null, `programme` varchar(60) not null, `experience` varchar(20) not null, `days` varchar(120) not null, `message` varchar(1000) null, `heard_from` varchar(255) null, `status` varchar(20) not null default 'new', `notes` text null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `session_requests` add unique `session_requests_code_unique`(`code`);

alter table `session_requests` add index `session_requests_status_index`(`status`);

create table `orders` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `token` varchar(40) not null, `membership_plan_id` bigint unsigned not null, `plan_name` varchar(120) not null, `price_pence` int unsigned not null, `billing_type` varchar(20) not null, `first_name` varchar(80) not null, `last_name` varchar(80) not null, `gender` varchar(20) not null, `date_of_birth` date not null, `school_year` varchar(40) null, `guardian_name` varchar(120) null, `email` varchar(255) not null, `phone` varchar(20) not null, `home_phone` varchar(20) null, `emergency_name` varchar(120) not null, `emergency_phone` varchar(20) not null, `medical` text not null, `photo_consent` tinyint(1) not null default '0', `marketing_consent` tinyint(1) not null default '0', `lta_registration` tinyint(1) not null default '0', `status` varchar(20) not null default 'pending', `stripe_session_id` varchar(255) null, `stripe_customer_id` varchar(255) null, `stripe_subscription_id` varchar(255) null, `terms_accepted_at` datetime not null, `paid_at` datetime null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `orders` add constraint `orders_membership_plan_id_foreign` foreign key (`membership_plan_id`) references `membership_plans` (`id`) on delete restrict;

alter table `orders` add unique `orders_code_unique`(`code`);

alter table `orders` add unique `orders_token_unique`(`token`);

alter table `orders` add index `orders_status_index`(`status`);

alter table `orders` add unique `orders_stripe_session_id_unique`(`stripe_session_id`);

alter table `orders` add index `orders_stripe_subscription_id_index`(`stripe_subscription_id`);

alter table `players` add `stage` varchar(20) not null default 'registered';

alter table `players` add index `players_stage_index`(`stage`);

create table `programmes` (`id` bigint unsigned not null auto_increment primary key, `kind` varchar(10) not null, `name` varchar(120) not null, `description` varchar(1000) null, `sport_id` bigint unsigned not null, `location_id` bigint unsigned not null, `coach_id` bigint unsigned null, `level` varchar(20) not null, `age_min` tinyint unsigned not null, `age_max` tinyint unsigned not null, `capacity` smallint unsigned not null, `weekly` tinyint(1) not null, `starts_on` date not null, `ends_on` date null, `start_time` varchar(5) not null, `duration_minutes` smallint unsigned not null, `open_to` varchar(10) not null default 'all', `free_places` smallint unsigned null, `price_pence` int unsigned not null default '0', `booking_hours` smallint unsigned not null default '2', `cancel_hours` smallint unsigned not null default '24', `is_active` tinyint(1) not null default '1', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `programmes` add constraint `programmes_sport_id_foreign` foreign key (`sport_id`) references `sports` (`id`) on delete restrict;

alter table `programmes` add constraint `programmes_location_id_foreign` foreign key (`location_id`) references `locations` (`id`) on delete restrict;

alter table `programmes` add constraint `programmes_coach_id_foreign` foreign key (`coach_id`) references `coaches` (`id`) on delete set null;

alter table `programmes` add index `programmes_kind_index`(`kind`);

create table `club_sessions` (`id` bigint unsigned not null auto_increment primary key, `programme_id` bigint unsigned not null, `held_on` date not null, `starts_at` datetime not null, `ends_at` datetime not null, `location_id` bigint unsigned not null, `coach_id` bigint unsigned null, `capacity` smallint unsigned not null, `seats_taken` smallint unsigned not null default '0', `cancelled_at` datetime null, `cancel_reason` varchar(255) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `club_sessions` add constraint `club_sessions_programme_id_foreign` foreign key (`programme_id`) references `programmes` (`id`) on delete cascade;

alter table `club_sessions` add constraint `club_sessions_location_id_foreign` foreign key (`location_id`) references `locations` (`id`) on delete restrict;

alter table `club_sessions` add constraint `club_sessions_coach_id_foreign` foreign key (`coach_id`) references `coaches` (`id`) on delete set null;

alter table `club_sessions` add unique `club_sessions_programme_id_held_on_unique`(`programme_id`, `held_on`);

alter table `club_sessions` add index `club_sessions_starts_at_index`(`starts_at`);

create table `bookings` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `club_session_id` bigint unsigned not null, `player_id` bigint unsigned not null, `is_live` tinyint(1) null default '1', `price_pence` int unsigned not null default '0', `paid_at` datetime null, `is_weekly` tinyint(1) not null default '0', `attendance` varchar(10) null, `attendance_at` datetime null, `cancelled_at` datetime null, `cancelled_by` varchar(10) null, `reminded_at` datetime null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `bookings` add constraint `bookings_club_session_id_foreign` foreign key (`club_session_id`) references `club_sessions` (`id`) on delete cascade;

alter table `bookings` add constraint `bookings_player_id_foreign` foreign key (`player_id`) references `players` (`id`) on delete cascade;

alter table `bookings` add unique `bookings_club_session_id_player_id_is_live_unique`(`club_session_id`, `player_id`, `is_live`);

alter table `bookings` add unique `bookings_code_unique`(`code`);

create table `enrolments` (`id` bigint unsigned not null auto_increment primary key, `programme_id` bigint unsigned not null, `player_id` bigint unsigned not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `enrolments` add constraint `enrolments_programme_id_foreign` foreign key (`programme_id`) references `programmes` (`id`) on delete cascade;

alter table `enrolments` add constraint `enrolments_player_id_foreign` foreign key (`player_id`) references `players` (`id`) on delete cascade;

alter table `enrolments` add unique `enrolments_programme_id_player_id_unique`(`programme_id`, `player_id`);

create table `assessments` (`id` bigint unsigned not null auto_increment primary key, `booking_id` bigint unsigned not null, `player_id` bigint unsigned not null, `coach_id` bigint unsigned null, `fitness` tinyint unsigned not null, `skill` tinyint unsigned not null, `coordination` tinyint unsigned not null, `stamina` tinyint unsigned not null, `discipline` tinyint unsigned not null, `learning` tinyint unsigned not null, `level` varchar(20) null, `remarks` text not null, `approved` tinyint(1) not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `assessments` add constraint `assessments_booking_id_foreign` foreign key (`booking_id`) references `bookings` (`id`) on delete cascade;

alter table `assessments` add constraint `assessments_player_id_foreign` foreign key (`player_id`) references `players` (`id`) on delete cascade;

alter table `assessments` add constraint `assessments_coach_id_foreign` foreign key (`coach_id`) references `coaches` (`id`) on delete set null;

alter table `assessments` add unique `assessments_booking_id_unique`(`booking_id`);

create table `assessment_files` (`id` bigint unsigned not null auto_increment primary key, `assessment_id` bigint unsigned not null, `path` varchar(255) not null, `name` varchar(255) not null, `mime` varchar(100) not null, `size` int unsigned not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `assessment_files` add constraint `assessment_files_assessment_id_foreign` foreign key (`assessment_id`) references `assessments` (`id`) on delete cascade;

create table `offers` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `player_id` bigint unsigned not null, `assessment_id` bigint unsigned not null, `level` varchar(20) not null, `expires_on` date null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `offers` add constraint `offers_player_id_foreign` foreign key (`player_id`) references `players` (`id`) on delete cascade;

alter table `offers` add constraint `offers_assessment_id_foreign` foreign key (`assessment_id`) references `assessments` (`id`) on delete cascade;

alter table `offers` add unique `offers_code_unique`(`code`);

alter table `offers` add unique `offers_assessment_id_unique`(`assessment_id`);

create table `notices` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `kind` varchar(20) not null, `title` varchar(150) not null, `body` varchar(1000) not null, `link` varchar(255) null, `read_at` datetime null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `notices` add constraint `notices_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `users` add `google_id` varchar(255) null;

alter table `users` add `apple_id` varchar(255) null;

alter table `users` add `invited_at` datetime null;

alter table `users` add `import_id` bigint unsigned null;

alter table `users` add unique `users_google_id_unique`(`google_id`);

alter table `users` add unique `users_apple_id_unique`(`apple_id`);

alter table `users` add index `users_import_id_index`(`import_id`);

alter table `players` add `import_id` bigint unsigned null;

alter table `players` add index `players_import_id_index`(`import_id`);

alter table `orders` drop index `orders_stripe_session_id_unique`;

alter table `orders` drop index `orders_stripe_subscription_id_index`;

alter table `orders` drop `stripe_session_id`, drop `stripe_customer_id`, drop `stripe_subscription_id`;

alter table `orders` add `starts_on` date null;

alter table `orders` add `player_id` bigint unsigned null;

alter table `orders` add `source` varchar(80) null;

alter table `orders` add index `orders_player_id_index`(`player_id`);

alter table `session_requests` add `source` varchar(80) null;

alter table `bookings` add `source` varchar(80) null;

create table `memberships` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `player_id` bigint unsigned not null, `membership_plan_id` bigint unsigned not null, `plan_name` varchar(120) not null, `price_pence` int unsigned not null, `billing_type` varchar(20) not null, `session_limit` smallint unsigned null, `level` varchar(20) null, `next_plan_id` bigint unsigned null, `starts_on` date not null, `ends_on` date not null, `auto_renews` tinyint(1) not null default '0', `cancelled_at` datetime null, `last_day` date null, `lapsed_at` datetime null, `reminded_for` date null, `overdue_for` date null, `stripe_customer_id` varchar(255) null, `stripe_subscription_id` varchar(255) null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `memberships` add constraint `memberships_player_id_foreign` foreign key (`player_id`) references `players` (`id`) on delete cascade;

alter table `memberships` add constraint `memberships_membership_plan_id_foreign` foreign key (`membership_plan_id`) references `membership_plans` (`id`) on delete restrict;

alter table `memberships` add constraint `memberships_next_plan_id_foreign` foreign key (`next_plan_id`) references `membership_plans` (`id`) on delete set null;

alter table `memberships` add unique `memberships_code_unique`(`code`);

alter table `memberships` add unique `memberships_player_id_unique`(`player_id`);

alter table `memberships` add index `memberships_ends_on_index`(`ends_on`);

alter table `memberships` add index `memberships_stripe_subscription_id_index`(`stripe_subscription_id`);

create table `payments` (`id` bigint unsigned not null auto_increment primary key, `code` varchar(20) null, `token` varchar(40) not null, `guardian_id` bigint unsigned null, `player_id` bigint unsigned null, `payer_name` varchar(160) not null, `payer_email` varchar(255) null, `membership_plan_id` bigint unsigned null, `programme_id` bigint unsigned null, `order_id` bigint unsigned null, `booking_id` bigint unsigned null, `description` varchar(200) not null, `amount_pence` int unsigned not null, `status` varchar(20) not null default 'pending', `method` varchar(20) null, `reference` varchar(120) null, `is_request` tinyint(1) not null default '0', `stripe_session_id` varchar(255) null, `stripe_invoice_id` varchar(255) null, `starts_on` date null, `period_from` date null, `period_to` date null, `paid_at` datetime null, `refunded_at` datetime null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `payments` add constraint `payments_guardian_id_foreign` foreign key (`guardian_id`) references `guardians` (`id`) on delete set null;

alter table `payments` add constraint `payments_player_id_foreign` foreign key (`player_id`) references `players` (`id`) on delete set null;

alter table `payments` add constraint `payments_membership_plan_id_foreign` foreign key (`membership_plan_id`) references `membership_plans` (`id`) on delete set null;

alter table `payments` add constraint `payments_programme_id_foreign` foreign key (`programme_id`) references `programmes` (`id`) on delete set null;

alter table `payments` add constraint `payments_order_id_foreign` foreign key (`order_id`) references `orders` (`id`) on delete set null;

alter table `payments` add constraint `payments_booking_id_foreign` foreign key (`booking_id`) references `bookings` (`id`) on delete set null;

alter table `payments` add unique `payments_code_unique`(`code`);

alter table `payments` add unique `payments_token_unique`(`token`);

alter table `payments` add index `payments_status_index`(`status`);

alter table `payments` add unique `payments_stripe_session_id_unique`(`stripe_session_id`);

alter table `payments` add unique `payments_stripe_invoice_id_unique`(`stripe_invoice_id`);

alter table `payments` add index `payments_paid_at_index`(`paid_at`);

create table `api_keys` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(80) not null, `websites` varchar(1000) null, `key_hash` varchar(64) not null, `ends_with` varchar(4) not null, `uses` int unsigned not null default '0', `last_used_at` datetime null, `revoked_at` datetime null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `api_keys` add unique `api_keys_key_hash_unique`(`key_hash`);

create table `banners` (`id` bigint unsigned not null auto_increment primary key, `title` varchar(80) not null, `text` varchar(160) null, `image_path` varchar(255) null, `link` varchar(255) null, `starts_on` date null, `ends_on` date null, `is_active` tinyint(1) not null default '1', `position` smallint unsigned not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

create table `announcements` (`id` bigint unsigned not null auto_increment primary key, `title` varchar(150) not null, `body` varchar(1000) not null, `audience` varchar(20) not null, `programme_id` bigint unsigned null, `recipients` int unsigned not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `announcements` add constraint `announcements_programme_id_foreign` foreign key (`programme_id`) references `programmes` (`id`) on delete set null;

create table `push_tokens` (`id` bigint unsigned not null auto_increment primary key, `user_id` bigint unsigned not null, `token` varchar(255) not null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `push_tokens` add constraint `push_tokens_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade;

alter table `push_tokens` add unique `push_tokens_token_unique`(`token`);

create table `imports` (`id` bigint unsigned not null auto_increment primary key, `file_name` varchar(255) not null, `path` varchar(255) null, `total` int unsigned not null default '0', `processed` int unsigned not null default '0', `parents` int unsigned not null default '0', `players` int unsigned not null default '0', `memberships` int unsigned not null default '0', `skipped` int unsigned not null default '0', `undone_at` datetime null, `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

create table `staff_roles` (`id` bigint unsigned not null auto_increment primary key, `name` varchar(60) not null, `permissions` json not null, `is_full` tinyint(1) not null default '0', `created_at` timestamp null, `updated_at` timestamp null) default character set utf8mb4 collate 'utf8mb4_unicode_ci';

alter table `staff_roles` add unique `staff_roles_name_unique`(`name`);

alter table `users` add `staff_role_id` bigint unsigned null;

alter table `users` add index `users_staff_role_id_index`(`staff_role_id`);

INSERT INTO `announcements` (`id`, `title`, `body`, `audience`, `programme_id`, `recipients`, `created_at`, `updated_at`) VALUES
(1, 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', 'everyone', NULL, 13, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `assessments` (`id`, `booking_id`, `player_id`, `coach_id`, `fitness`, `skill`, `coordination`, `stamina`, `discipline`, `learning`, `level`, `remarks`, `approved`, `created_at`, `updated_at`) VALUES
(1, 34, 10, 2, 4, 3, 4, 4, 5, 5, 'improver', 'Harry listens well and already keeps a rally going. A strong forehand. We will work on the serve and on moving back to the middle.', 1, '2026-12-26 12:00:00', '2026-12-26 12:00:00'),
(2, 35, 9, 3, 3, 2, 2, 2, 2, 3, NULL, 'Poppy had fun with the ball games, but an hour with a group is still long for her. We would love to see her again in six months.', 0, '2026-12-26 12:00:00', '2026-12-26 12:00:00');

INSERT INTO `banners` (`id`, `title`, `text`, `image_path`, `link`, `starts_on`, `ends_on`, `is_active`, `position`, `created_at`, `updated_at`) VALUES
(1, 'Try pickleball on Fridays', 'Easy to learn, for ages 16 and over.', 'site/img/pickleball.jpg', '/book', NULL, NULL, 1, 0, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(2, 'Memberships from £19 a month', 'Coaching and courts all year round.', 'site/img/adults.jpg', '/membership', NULL, NULL, 1, 1, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `bookings` (`id`, `code`, `club_session_id`, `player_id`, `is_live`, `price_pence`, `paid_at`, `is_weekly`, `attendance`, `attendance_at`, `cancelled_at`, `cancelled_by`, `reminded_at`, `created_at`, `updated_at`, `source`) VALUES
(1, 'BKG-000001', 25, 7, 1, 0, NULL, 1, 'present', '2027-01-01 11:42:32', NULL, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32', NULL),
(2, 'BKG-000002', 26, 7, 1, 0, NULL, 1, 'present', '2027-01-01 11:42:32', NULL, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32', NULL),
(3, 'BKG-000003', 27, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(4, 'BKG-000004', 28, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(5, 'BKG-000005', 29, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(6, 'BKG-000006', 30, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(7, 'BKG-000007', 31, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(8, 'BKG-000008', 32, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(9, 'BKG-000009', 33, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(10, 'BKG-000010', 9, 8, 1, 0, NULL, 1, 'present', '2027-01-01 11:42:32', NULL, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32', NULL),
(11, 'BKG-000011', 10, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(12, 'BKG-000012', 11, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(13, 'BKG-000013', 12, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(14, 'BKG-000014', 13, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(15, 'BKG-000015', 14, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(16, 'BKG-000016', 15, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(17, 'BKG-000017', 16, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(18, 'BKG-000018', 9, 3, 1, 0, NULL, 1, 'present', '2027-01-01 11:42:32', NULL, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32', NULL),
(19, 'BKG-000019', 10, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(20, 'BKG-000020', 11, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(21, 'BKG-000021', 12, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(22, 'BKG-000022', 13, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(23, 'BKG-000023', 14, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(24, 'BKG-000024', 15, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(25, 'BKG-000025', 16, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(26, 'BKG-000026', 34, 1, 1, 0, NULL, 1, 'present', '2027-01-01 11:42:32', NULL, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32', NULL),
(27, 'BKG-000027', 35, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(28, 'BKG-000028', 36, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(29, 'BKG-000029', 37, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(30, 'BKG-000030', 38, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(31, 'BKG-000031', 39, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(32, 'BKG-000032', 40, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(33, 'BKG-000033', 41, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00', NULL),
(34, 'TRL-000034', 66, 10, 1, 0, NULL, 0, 'present', '2026-12-26 12:00:00', NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-26 12:00:00', NULL),
(35, 'TRL-000035', 50, 9, 1, 0, NULL, 0, 'present', '2026-12-26 12:00:00', NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-26 12:00:00', NULL),
(36, 'TRL-000036', 58, 2, 1, 0, NULL, 0, 'absent', '2026-12-26 12:00:00', NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-26 12:00:00', NULL),
(37, 'TRL-000037', 58, 4, 1, 0, NULL, 0, 'present', '2026-12-26 12:00:00', NULL, NULL, NULL, '2026-12-17 09:00:00', '2026-12-26 12:00:00', NULL),
(38, 'BKG-000038', 93, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(39, 'BKG-000039', 93, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(40, 'BKG-000040', 94, 8, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(41, 'BKG-000041', 94, 3, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(42, 'BKG-000042', 97, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(43, 'BKG-000043', 98, 7, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(44, 'BKG-000044', 99, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(45, 'BKG-000045', 100, 1, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(46, 'TRL-000046', 60, 19, 1, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(47, 'TRL-000047', 60, 18, 1, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(48, 'TRL-000048', 60, 17, 1, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(49, 'TRL-000049', 60, 13, 1, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(50, 'TRL-000050', 60, 11, 1, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(51, 'TRL-000051', 60, 12, 1, 1000, NULL, 0, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(52, 'BKG-000052', 11, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(53, 'BKG-000053', 12, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(54, 'BKG-000054', 13, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(55, 'BKG-000055', 14, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(56, 'BKG-000056', 15, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(57, 'BKG-000057', 16, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(58, 'BKG-000058', 93, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL),
(59, 'BKG-000059', 94, 20, 1, 0, NULL, 1, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL);

INSERT INTO `club_sessions` (`id`, `programme_id`, `held_on`, `starts_at`, `ends_at`, `location_id`, `coach_id`, `capacity`, `seats_taken`, `cancelled_at`, `cancel_reason`, `created_at`, `updated_at`) VALUES
(1, 1, '2026-12-19', '2026-12-19 09:30:00', '2026-12-19 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(2, 1, '2026-12-26', '2026-12-26 09:30:00', '2026-12-26 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(3, 1, '2027-01-02', '2027-01-02 09:30:00', '2027-01-02 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(4, 1, '2027-01-09', '2027-01-09 09:30:00', '2027-01-09 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(5, 1, '2027-01-16', '2027-01-16 09:30:00', '2027-01-16 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(6, 1, '2027-01-23', '2027-01-23 09:30:00', '2027-01-23 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(7, 1, '2027-01-30', '2027-01-30 09:30:00', '2027-01-30 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(8, 1, '2027-02-06', '2027-02-06 09:30:00', '2027-02-06 10:15:00', 1, 3, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(9, 2, '2026-12-21', '2026-12-21 16:30:00', '2026-12-21 17:30:00', 1, 1, 12, 2, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(10, 2, '2026-12-28', '2026-12-28 16:30:00', '2026-12-28 17:30:00', 1, 1, 12, 2, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(11, 2, '2027-01-04', '2027-01-04 16:30:00', '2027-01-04 17:30:00', 1, 1, 12, 3, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(12, 2, '2027-01-11', '2027-01-11 16:30:00', '2027-01-11 17:30:00', 1, 1, 12, 3, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(13, 2, '2027-01-18', '2027-01-18 16:30:00', '2027-01-18 17:30:00', 1, 1, 12, 3, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(14, 2, '2027-01-25', '2027-01-25 16:30:00', '2027-01-25 17:30:00', 1, 1, 12, 3, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(15, 2, '2027-02-01', '2027-02-01 16:30:00', '2027-02-01 17:30:00', 1, 1, 12, 3, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(16, 2, '2027-02-08', '2027-02-08 16:30:00', '2027-02-08 17:30:00', 1, 1, 12, 3, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(17, 3, '2026-12-23', '2026-12-23 17:00:00', '2026-12-23 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(18, 3, '2026-12-30', '2026-12-30 17:00:00', '2026-12-30 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(19, 3, '2027-01-06', '2027-01-06 17:00:00', '2027-01-06 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(20, 3, '2027-01-13', '2027-01-13 17:00:00', '2027-01-13 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(21, 3, '2027-01-20', '2027-01-20 17:00:00', '2027-01-20 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(22, 3, '2027-01-27', '2027-01-27 17:00:00', '2027-01-27 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(23, 3, '2027-02-03', '2027-02-03 17:00:00', '2027-02-03 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(24, 3, '2027-02-10', '2027-02-10 17:00:00', '2027-02-10 18:00:00', 2, 2, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(25, 4, '2026-12-17', '2026-12-17 18:00:00', '2026-12-17 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(26, 4, '2026-12-24', '2026-12-24 18:00:00', '2026-12-24 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(27, 4, '2026-12-31', '2026-12-31 18:00:00', '2026-12-31 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(28, 4, '2027-01-07', '2027-01-07 18:00:00', '2027-01-07 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(29, 4, '2027-01-14', '2027-01-14 18:00:00', '2027-01-14 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(30, 4, '2027-01-21', '2027-01-21 18:00:00', '2027-01-21 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(31, 4, '2027-01-28', '2027-01-28 18:00:00', '2027-01-28 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(32, 4, '2027-02-04', '2027-02-04 18:00:00', '2027-02-04 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(33, 4, '2027-02-11', '2027-02-11 18:00:00', '2027-02-11 19:30:00', 1, 2, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(34, 5, '2026-12-22', '2026-12-22 19:00:00', '2026-12-22 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(35, 5, '2026-12-29', '2026-12-29 19:00:00', '2026-12-29 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(36, 5, '2027-01-05', '2027-01-05 19:00:00', '2027-01-05 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(37, 5, '2027-01-12', '2027-01-12 19:00:00', '2027-01-12 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(38, 5, '2027-01-19', '2027-01-19 19:00:00', '2027-01-19 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(39, 5, '2027-01-26', '2027-01-26 19:00:00', '2027-01-26 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(40, 5, '2027-02-02', '2027-02-02 19:00:00', '2027-02-02 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(41, 5, '2027-02-09', '2027-02-09 19:00:00', '2027-02-09 20:00:00', 1, 4, 16, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(42, 6, '2026-12-18', '2026-12-18 18:30:00', '2026-12-18 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(43, 6, '2026-12-25', '2026-12-25 18:30:00', '2026-12-25 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(44, 6, '2027-01-01', '2027-01-01 18:30:00', '2027-01-01 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(45, 6, '2027-01-08', '2027-01-08 18:30:00', '2027-01-08 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(46, 6, '2027-01-15', '2027-01-15 18:30:00', '2027-01-15 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(47, 6, '2027-01-22', '2027-01-22 18:30:00', '2027-01-22 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(48, 6, '2027-01-29', '2027-01-29 18:30:00', '2027-01-29 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(49, 6, '2027-02-05', '2027-02-05 18:30:00', '2027-02-05 20:00:00', 2, 4, 16, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(50, 7, '2026-12-19', '2026-12-19 11:00:00', '2026-12-19 11:45:00', 1, 3, 8, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(51, 7, '2026-12-26', '2026-12-26 11:00:00', '2026-12-26 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(52, 7, '2027-01-02', '2027-01-02 11:00:00', '2027-01-02 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(53, 7, '2027-01-09', '2027-01-09 11:00:00', '2027-01-09 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(54, 7, '2027-01-16', '2027-01-16 11:00:00', '2027-01-16 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(55, 7, '2027-01-23', '2027-01-23 11:00:00', '2027-01-23 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(56, 7, '2027-01-30', '2027-01-30 11:00:00', '2027-01-30 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(57, 7, '2027-02-06', '2027-02-06 11:00:00', '2027-02-06 11:45:00', 1, 3, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(58, 8, '2026-12-20', '2026-12-20 10:00:00', '2026-12-20 11:00:00', 1, 1, 10, 2, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(59, 8, '2026-12-27', '2026-12-27 10:00:00', '2026-12-27 11:00:00', 1, 1, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(60, 8, '2027-01-03', '2027-01-03 10:00:00', '2027-01-03 11:00:00', 1, 1, 10, 6, NULL, NULL, '2026-12-17 09:00:00', '2027-01-01 11:42:32'),
(61, 8, '2027-01-10', '2027-01-10 10:00:00', '2027-01-10 11:00:00', 1, 1, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(62, 8, '2027-01-17', '2027-01-17 10:00:00', '2027-01-17 11:00:00', 1, 1, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(63, 8, '2027-01-24', '2027-01-24 10:00:00', '2027-01-24 11:00:00', 1, 1, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(64, 8, '2027-01-31', '2027-01-31 10:00:00', '2027-01-31 11:00:00', 1, 1, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(65, 8, '2027-02-07', '2027-02-07 10:00:00', '2027-02-07 11:00:00', 1, 1, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(66, 9, '2026-12-23', '2026-12-23 16:00:00', '2026-12-23 17:00:00', 2, 2, 10, 1, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(67, 9, '2026-12-30', '2026-12-30 16:00:00', '2026-12-30 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(68, 9, '2027-01-06', '2027-01-06 16:00:00', '2027-01-06 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(69, 9, '2027-01-13', '2027-01-13 16:00:00', '2027-01-13 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(70, 9, '2027-01-20', '2027-01-20 16:00:00', '2027-01-20 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(71, 9, '2027-01-27', '2027-01-27 16:00:00', '2027-01-27 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(72, 9, '2027-02-03', '2027-02-03 16:00:00', '2027-02-03 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(73, 9, '2027-02-10', '2027-02-10 16:00:00', '2027-02-10 17:00:00', 2, 2, 10, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(74, 10, '2026-12-17', '2026-12-17 17:00:00', '2026-12-17 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(75, 10, '2026-12-24', '2026-12-24 17:00:00', '2026-12-24 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(76, 10, '2026-12-31', '2026-12-31 17:00:00', '2026-12-31 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(77, 10, '2027-01-07', '2027-01-07 17:00:00', '2027-01-07 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(78, 10, '2027-01-14', '2027-01-14 17:00:00', '2027-01-14 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(79, 10, '2027-01-21', '2027-01-21 17:00:00', '2027-01-21 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(80, 10, '2027-01-28', '2027-01-28 17:00:00', '2027-01-28 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(81, 10, '2027-02-04', '2027-02-04 17:00:00', '2027-02-04 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(82, 10, '2027-02-11', '2027-02-11 17:00:00', '2027-02-11 18:00:00', 1, 2, 8, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(83, 11, '2026-12-22', '2026-12-22 18:00:00', '2026-12-22 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(84, 11, '2026-12-29', '2026-12-29 18:00:00', '2026-12-29 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(85, 11, '2027-01-05', '2027-01-05 18:00:00', '2027-01-05 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(86, 11, '2027-01-12', '2027-01-12 18:00:00', '2027-01-12 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(87, 11, '2027-01-19', '2027-01-19 18:00:00', '2027-01-19 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(88, 11, '2027-01-26', '2027-01-26 18:00:00', '2027-01-26 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(89, 11, '2027-02-02', '2027-02-02 18:00:00', '2027-02-02 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(90, 11, '2027-02-09', '2027-02-09 18:00:00', '2027-02-09 19:00:00', 1, 4, 12, 0, NULL, NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(91, 1, '2027-02-13', '2027-02-13 09:30:00', '2027-02-13 10:15:00', 1, 3, 10, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(92, 1, '2027-02-20', '2027-02-20 09:30:00', '2027-02-20 10:15:00', 1, 3, 10, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(93, 2, '2027-02-15', '2027-02-15 16:30:00', '2027-02-15 17:30:00', 1, 1, 12, 3, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(94, 2, '2027-02-22', '2027-02-22 16:30:00', '2027-02-22 17:30:00', 1, 1, 12, 3, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(95, 3, '2027-02-17', '2027-02-17 17:00:00', '2027-02-17 18:00:00', 2, 2, 12, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(96, 3, '2027-02-24', '2027-02-24 17:00:00', '2027-02-24 18:00:00', 2, 2, 12, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(97, 4, '2027-02-18', '2027-02-18 18:00:00', '2027-02-18 19:30:00', 1, 2, 8, 1, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(98, 4, '2027-02-25', '2027-02-25 18:00:00', '2027-02-25 19:30:00', 1, 2, 8, 1, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(99, 5, '2027-02-16', '2027-02-16 19:00:00', '2027-02-16 20:00:00', 1, 4, 16, 1, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(100, 5, '2027-02-23', '2027-02-23 19:00:00', '2027-02-23 20:00:00', 1, 4, 16, 1, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(101, 6, '2027-02-12', '2027-02-12 18:30:00', '2027-02-12 20:00:00', 2, 4, 16, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(102, 6, '2027-02-19', '2027-02-19 18:30:00', '2027-02-19 20:00:00', 2, 4, 16, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(103, 6, '2027-02-26', '2027-02-26 18:30:00', '2027-02-26 20:00:00', 2, 4, 16, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(104, 7, '2027-02-13', '2027-02-13 11:00:00', '2027-02-13 11:45:00', 1, 3, 8, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(105, 7, '2027-02-20', '2027-02-20 11:00:00', '2027-02-20 11:45:00', 1, 3, 8, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(106, 8, '2027-02-14', '2027-02-14 10:00:00', '2027-02-14 11:00:00', 1, 1, 10, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(107, 8, '2027-02-21', '2027-02-21 10:00:00', '2027-02-21 11:00:00', 1, 1, 10, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(108, 9, '2027-02-17', '2027-02-17 16:00:00', '2027-02-17 17:00:00', 2, 2, 10, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(109, 9, '2027-02-24', '2027-02-24 16:00:00', '2027-02-24 17:00:00', 2, 2, 10, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(110, 10, '2027-02-18', '2027-02-18 17:00:00', '2027-02-18 18:00:00', 1, 2, 8, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(111, 10, '2027-02-25', '2027-02-25 17:00:00', '2027-02-25 18:00:00', 1, 2, 8, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(112, 11, '2027-02-16', '2027-02-16 18:00:00', '2027-02-16 19:00:00', 1, 4, 12, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(113, 11, '2027-02-23', '2027-02-23 18:00:00', '2027-02-23 19:00:00', 1, 4, 12, 0, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `coaches` (`id`, `code`, `user_id`, `qualification`, `bio`, `created_at`, `updated_at`) VALUES
(1, 'COA-000001', 4, 'Level 4 senior club coach', 'Leads the junior programme and the beginner sessions.', '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(2, 'COA-000002', 5, 'Level 3 coach', 'Works with players aged 10 and over.', '2027-01-01 11:42:31', '2027-01-01 11:42:31'),
(3, 'COA-000003', 6, 'Level 2 coach', 'Mini tennis and first-time players.', '2027-01-01 11:42:31', '2027-01-01 11:42:31'),
(4, 'COA-000004', 7, 'Level 2 coach', 'Weekend groups and holiday camps.', '2027-01-01 11:42:31', '2027-01-01 11:42:31');

INSERT INTO `enrolments` (`id`, `programme_id`, `player_id`, `created_at`, `updated_at`) VALUES
(1, 4, 7, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(2, 2, 8, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(3, 2, 3, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(4, 5, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(5, 2, 20, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `guardians` (`id`, `code`, `user_id`, `telephone`, `address_line_1`, `address_line_2`, `town`, `county`, `postcode`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'PAR-000001', 8, NULL, '21 Example Street', NULL, 'Stanwell', 'Surrey', 'TW19 0AB', NULL, '2026-11-07 20:12:00', '2027-01-01 11:42:31'),
(2, 'PAR-000002', 9, NULL, '20 Example Street', NULL, 'Staines-upon-Thames', 'Surrey', 'TW18 0AC', NULL, '2026-11-16 19:12:00', '2027-01-01 11:42:31'),
(3, 'PAR-000003', 10, NULL, '19 Example Street', NULL, 'Ashford', 'Surrey', 'TW15 0AC', NULL, '2026-11-24 18:12:00', '2027-01-01 11:42:31'),
(4, 'PAR-000004', 11, NULL, '18 Example Street', NULL, 'Sunbury-on-Thames', 'Surrey', 'TW16 0AB', NULL, '2026-12-01 17:12:00', '2027-01-01 11:42:31'),
(5, 'PAR-000005', 12, NULL, '17 Example Street', NULL, 'Shepperton', 'Surrey', 'TW17 0AB', NULL, '2026-12-08 16:12:00', '2027-01-01 11:42:31'),
(6, 'PAR-000006', 13, NULL, '16 Example Street', NULL, 'Stanwell', 'Surrey', 'TW19 0AA', NULL, '2026-12-13 15:12:00', '2027-01-01 11:42:31'),
(7, 'PAR-000007', 14, NULL, '15 Example Street', NULL, 'Ashford', 'Surrey', 'TW15 0AB', NULL, '2026-12-17 14:12:00', '2027-01-01 11:42:31'),
(8, 'PAR-000008', 15, NULL, '14 Example Street', NULL, 'Staines-upon-Thames', 'Surrey', 'TW18 0AB', NULL, '2026-12-21 13:12:00', '2027-01-01 11:42:31'),
(9, 'PAR-000009', 16, NULL, '13 Example Street', NULL, 'Sunbury-on-Thames', 'Surrey', 'TW16 0AA', NULL, '2026-12-24 12:12:00', '2027-01-01 11:42:31'),
(10, 'PAR-000010', 17, NULL, '12 Example Street', NULL, 'Shepperton', 'Surrey', 'TW17 0AA', NULL, '2026-12-27 11:12:00', '2027-01-01 11:42:31'),
(11, 'PAR-000011', 18, NULL, '11 Example Street', NULL, 'Ashford', 'Surrey', 'TW15 0AA', NULL, '2026-12-29 10:12:00', '2027-01-01 11:42:31'),
(12, 'PAR-000012', 19, NULL, '10 Example Street', NULL, 'Staines-upon-Thames', 'Surrey', 'TW18 0AA', NULL, '2026-12-31 09:12:00', '2027-01-01 11:42:31'),
(13, 'PAR-000013', 20, NULL, NULL, NULL, 'Ashford', NULL, NULL, NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31'),
(14, 'PAR-000014', 22, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `locations` (`id`, `name`, `address`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Fordbridge Park', 'Kingston Road, Ashford, TW15 3SJ', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(2, 'Staines Leisure Centre', 'Knowle Green, Staines-upon-Thames, TW18 1AJ', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(3, 'Staines Prep', '3-5 Gresham Road, Staines-upon-Thames, TW18 2BT', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30');

INSERT INTO `membership_plans` (`id`, `name`, `description`, `price_pence`, `billing_type`, `validity_count`, `validity_unit`, `session_limit`, `is_active`, `created_at`, `updated_at`, `slug`, `features`, `position`) VALUES
(1, 'Junior Tots Plan', 'Coaching sessions are available without court membership. A £10 guest court fee applies per session. Coaching services and court membership are provided separately.', 4400, 'monthly', 1, 'month', 5, 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30', 'junior-tots-plan', 'Up to 5 coaching sessions a month (£25)\nFlexible attendance across the week\nStructured coaching environment\nCourt membership (£19)\nBooking access to our courts (floodlights payable)\nAccess outside coaching sessions\nYear-round usage', 1),
(2, 'Adult Plan', 'Coaching sessions are available without court membership. A £10 guest court fee applies per session. Coaching services and court membership are provided separately.', 4400, 'monthly', 1, 'month', 5, 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30', 'adult-plan', 'Up to 5 coaching sessions a month (£25)\nFlexible attendance across the week\nStructured coaching environment\nCourt membership (£19)\nBooking access to our courts (floodlights payable)\nAccess outside coaching sessions\nYear-round usage', 2),
(3, 'Junior Performance Plan', 'Coaching sessions are available without court membership. A £10 guest court fee applies per session. Coaching services and court membership are provided separately.', 8500, 'monthly', 1, 'month', NULL, 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30', 'junior-performance-plan', 'Coaching programme (£66)\nPlayers are invited to up to 2 Performance training sessions a week\nStructured coaching environment\nCourt membership (£19)\nBooking access to our courts (floodlights payable)\nAccess outside coaching sessions\nYear-round usage', 3),
(4, 'Pickleball Plan', 'Just over £5 a week! Really flexible, allowing you to attend any day in the week. This programme is open to everyone.', 2300, 'monthly', 1, 'month', 4, 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30', 'pickleball-plan', 'Up to 4 organised pickleball sessions a month\nAny day of the week, all year round\nPickleball court booking (floodlight fee payable)', 4),
(5, 'Court Membership', 'Book our courts and play when it suits you.', 1900, 'monthly', 1, 'month', NULL, 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30', 'court-membership', 'Booking access to our courts (floodlights payable)\nAccess outside coaching sessions\nYear-round usage', 5);

INSERT INTO `memberships` (`id`, `code`, `player_id`, `membership_plan_id`, `plan_name`, `price_pence`, `billing_type`, `session_limit`, `level`, `next_plan_id`, `starts_on`, `ends_on`, `auto_renews`, `cancelled_at`, `last_day`, `lapsed_at`, `reminded_for`, `overdue_for`, `stripe_customer_id`, `stripe_subscription_id`, `created_at`, `updated_at`) VALUES
(1, 'MEM-000001', 5, 5, 'Court Membership', 1900, 'monthly', NULL, NULL, NULL, '2026-11-24 00:00:00', '2026-12-23 00:00:00', 0, NULL, NULL, '2027-01-01 11:42:32', NULL, NULL, NULL, NULL, '2026-11-24 10:00:00', '2027-01-01 11:42:32'),
(2, 'MEM-000002', 1, 2, 'Adult Plan', 4400, 'monthly', 5, NULL, NULL, '2026-11-29 00:00:00', '2026-12-28 00:00:00', 0, NULL, NULL, NULL, NULL, '2026-12-28 00:00:00', NULL, NULL, '2026-11-29 10:00:00', '2027-01-01 11:42:32'),
(3, 'MEM-000003', 3, 1, 'Junior Tots Plan', 4400, 'monthly', 5, NULL, NULL, '2026-12-04 00:00:00', '2027-01-03 00:00:00', 0, NULL, NULL, NULL, '2027-01-03 00:00:00', NULL, NULL, NULL, '2026-12-04 10:00:00', '2027-01-01 11:42:32'),
(4, 'MEM-000004', 8, 1, 'Junior Tots Plan', 4400, 'monthly', 5, NULL, NULL, '2026-12-16 00:00:00', '2027-01-15 00:00:00', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 10:00:00', '2026-12-16 10:00:00'),
(5, 'MEM-000005', 7, 3, 'Junior Performance Plan', 8500, 'monthly', NULL, NULL, NULL, '2026-12-16 00:00:00', '2027-01-15 00:00:00', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-16 10:00:00', '2026-12-16 10:00:00'),
(6, 'MEM-000006', 20, 1, 'Junior Tots Plan', 4400, 'monthly', 5, 'beginner', NULL, '2027-01-01 00:00:00', '2027-01-31 00:00:00', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(7, 'MEM-000007', 22, 1, 'Junior Tots Plan', 4400, 'monthly', 5, NULL, NULL, '2027-01-01 00:00:00', '2027-01-31 00:00:00', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `notices` (`id`, `user_id`, `kind`, `title`, `body`, `link`, `read_at`, `created_at`, `updated_at`) VALUES
(1, 10, 'membership', 'Jan is now a member', 'Welcome to the club, Jan! The membership is paid until 23 December 2026.', '/membership', NULL, '2026-11-24 10:00:00', '2026-11-24 10:00:00'),
(2, 8, 'membership', 'Dana is now a member', 'Welcome to the club, Dana! The membership is paid until 28 December 2026.', '/membership', NULL, '2026-11-29 10:00:00', '2026-11-29 10:00:00'),
(3, 9, 'membership', 'Lily is now a member', 'Welcome to the club, Lily! The membership is paid until 3 January 2027.', '/membership', NULL, '2026-12-04 10:00:00', '2026-12-04 10:00:00'),
(4, 12, 'membership', 'Jack is now a member', 'Welcome to the club, Jack! The membership is paid until 15 January 2027.', '/membership', NULL, '2026-12-16 10:00:00', '2026-12-16 10:00:00'),
(5, 12, 'membership', 'Ella is now a member', 'Welcome to the club, Ella! The membership is paid until 15 January 2027.', '/membership', NULL, '2026-12-16 10:00:00', '2026-12-16 10:00:00'),
(6, 12, 'booking', 'Ella joins Junior Performance', 'Thursdays from 18:00 to 19:30, Fordbridge Park. You see every date in My bookings.', '/bookings', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(7, 12, 'booking', 'Jack joins Junior Beginners', 'Mondays from 16:30 to 17:30, Fordbridge Park. You see every date in My bookings.', '/bookings', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(8, 9, 'booking', 'Lily joins Junior Beginners', 'Mondays from 16:30 to 17:30, Fordbridge Park. You see every date in My bookings.', '/bookings', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(9, 8, 'booking', 'Dana joins Adult Tennis', 'Tuesdays from 19:00 to 20:00, Fordbridge Park. You see every date in My bookings.', '/bookings', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(10, 13, 'booking', 'Trial booked for Harry', 'Harry\'s place is reserved for Wednesday 23 December at 16:00. Harry is now a provisional member.', '/booking/34', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(11, 12, 'booking', 'Trial booked for Poppy', 'Poppy\'s place is reserved for Saturday 19 December at 11:00. Poppy is now a provisional member.', '/booking/35', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(12, 8, 'booking', 'Trial booked for Theo', 'Theo\'s place is reserved for Sunday 20 December at 10:00. Theo is now a provisional member.', '/booking/36', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(13, 10, 'booking', 'Trial booked for Hanna', 'Hanna\'s place is reserved for Sunday 20 December at 10:00. Hanna is now a provisional member.', '/booking/37', NULL, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(14, 13, 'result', 'Harry\'s trial is approved', 'Well done, Harry! You can now choose a membership. The coach recommends Improver level.', '/child/10/result', NULL, '2026-12-26 12:00:00', '2026-12-26 12:00:00'),
(15, 12, 'result', 'The result of Poppy\'s trial', 'Thank you for coming. We cannot offer Poppy a place at the moment. You can read the coach\'s remarks in the app, and the club is happy to talk about it.', '/child/9/result', NULL, '2026-12-26 12:00:00', '2026-12-26 12:00:00'),
(16, 18, 'booking', 'Trial booked for Noah', 'Noah\'s place is reserved for Sunday 3 January at 10:00. Noah is now a provisional member.', '/booking/46', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(17, 18, 'booking', 'Trial booked for Ava', 'Ava\'s place is reserved for Sunday 3 January at 10:00. Ava is now a provisional member.', '/booking/47', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(18, 17, 'booking', 'Trial booked for Isla', 'Isla\'s place is reserved for Sunday 3 January at 10:00. Isla is now a provisional member.', '/booking/48', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(19, 15, 'booking', 'Trial booked for Zara', 'Zara\'s place is reserved for Sunday 3 January at 10:00. Zara is now a provisional member.', '/booking/49', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(20, 14, 'booking', 'Trial booked for Anaya', 'Anaya\'s place is reserved for Sunday 3 January at 10:00. Anaya is now a provisional member.', '/booking/50', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(21, 14, 'booking', 'Trial booked for Rohan', 'Rohan\'s place is reserved for Sunday 3 January at 10:00. Rohan is now a provisional member. Please pay £10 in the app or at the club.', '/booking/51', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(22, 19, 'membership', 'Mia is now a member', 'Welcome to the club, Mia! The membership is paid until 31 January 2027. Mia comes to Junior Beginners, Mondays from 16:30 to 17:30.', '/membership', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(23, 10, 'membership', 'Jan\'s membership has ended', 'The places in classes are free again. We would love to see Jan back: you can start again in the app at any time.', '/membership', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(24, 8, 'membership', 'The payment for Dana\'s membership is missing', 'The membership was paid until 28 December. Please pay £44, so Dana keeps the place in the class.', '/membership', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(25, 9, 'membership', 'Lily\'s membership ends soon', 'It is paid until Sunday 3 January. Renew it for £44, and Lily keeps the place in the class.', '/membership', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(26, 8, 'payment', 'A payment did not work', 'We could not take £44 for Adult Plan for Dana Hughes. Nothing was charged. Please try again with this or another card.', '/payments', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(27, 22, 'membership', 'Eli is now a member', 'Welcome to the club, Eli! The membership is paid until 31 January 2027. Your account in our app is ready: choose "Log in with a code" and enter eli.barnes@example.com.', '/membership', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(28, 8, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(29, 9, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(30, 10, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(31, 12, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(32, 13, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(33, 14, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(34, 15, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(35, 16, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(36, 17, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(37, 18, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(38, 19, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(39, 20, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(40, 22, 'news', 'Courts closed on Sunday morning', 'We are cleaning the courts at Fordbridge Park on Sunday until 09:30. All trials and classes go ahead.', '/notices', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `offers` (`id`, `code`, `player_id`, `assessment_id`, `level`, `expires_on`, `created_at`, `updated_at`) VALUES
(1, 'OFR-000001', 10, 1, 'improver', '2027-04-01', '2026-12-26 12:00:00', '2026-12-26 12:00:00');

INSERT INTO `orders` (`id`, `code`, `token`, `membership_plan_id`, `plan_name`, `price_pence`, `billing_type`, `first_name`, `last_name`, `gender`, `date_of_birth`, `school_year`, `guardian_name`, `email`, `phone`, `home_phone`, `emergency_name`, `emergency_phone`, `medical`, `photo_consent`, `marketing_consent`, `lta_registration`, `status`, `terms_accepted_at`, `paid_at`, `created_at`, `updated_at`, `starts_on`, `player_id`, `source`) VALUES
(1, 'ORD-000001', 'PDkXqPqeriB6EVx2lTRLknZemQ8Fc4hK5VIdC0qT', 2, 'Adult Plan', 4400, 'monthly', 'Nadia', 'Frost', 'female', '1992-11-01', NULL, NULL, 'nadia.frost@example.com', '+447700900500', NULL, 'Pat Frost', '+447700900600', 'None', 0, 0, 0, 'requested', '2026-12-31 11:42:32', NULL, '2026-12-31 11:42:32', '2027-01-01 11:42:32', NULL, NULL, NULL),
(2, 'ORD-000002', 'KBgT3g6AOH98GykgyfeKrKEgkBKUTAO50POtGbDE', 1, 'Junior Tots Plan', 4400, 'monthly', 'Eli', 'Barnes', 'male', '2017-11-01', NULL, 'Karen Barnes', 'eli.barnes@example.com', '+447700900501', NULL, 'Pat Barnes', '+447700900601', 'None', 0, 0, 0, 'active', '2026-12-26 11:42:32', '2026-12-26 11:42:32', '2026-12-26 11:42:32', '2027-01-01 11:42:32', NULL, 22, NULL);

INSERT INTO `pages` (`id`, `slug`, `title`, `body`, `created_at`, `updated_at`) VALUES
(1, 'terms', 'Terms and conditions', 'Tennis Focus Academy is the coaching provider. Spelthorne Community Tennis Centre (Community Tennis Ltd) is the facility provider.\n\n1. Introduction\nThese Terms and Conditions govern your use of our services, website and app. By purchasing any plan or participating in any session, you agree to these Terms in full.\n\n2. Service providers\n- Tennis Focus Academy provides coaching services\n- Spelthorne Community Tennis Centre (Community Tennis Ltd) provides court access and membership services\nWhere applicable, services may be purchased together as part of a monthly plan.\n\n3. Separate services\nWhere a monthly plan is purchased, it may include:\n- A coaching programme, provided by Tennis Focus Academy\n- A court membership, provided by Spelthorne Community Tennis Centre\nThese are separate and independent services, even where purchased together.\n\n4. Contracts\nBy purchasing a plan:\n- Your coaching contract is with Tennis Focus Academy\n- Your court membership contract is with Spelthorne Community Tennis Centre\n\n5. Payments\n- Payments are made monthly in advance\n- Payments may be processed together for convenience\n- This does not affect the fact that services are supplied separately\nFees are non-refundable except where required by law.\n\n6. Court access and guest fees\nCourt access is provided through court membership. Customers without a valid court membership may attend coaching sessions subject to a guest court fee per session.\n\n7. Coaching sessions\n- Sessions must be booked in advance\n- Plans include a maximum number of sessions per month\n- Sessions are non-transferable\n- Missed sessions are not refundable\nSessions must be cancelled within the required notice period.\n\n8. Weather and cancellations\nCoaching sessions may be cancelled due to adverse weather or unsafe conditions.\n- Where possible, alternative sessions will be offered\n- No refunds will be given for weather-related cancellations\n\n9. Medical and fitness\nParticipants must be physically fit to take part in coaching sessions. Any medical conditions must be disclosed prior to participation. Participation is at your own risk.\n\n10. Membership terms\n- Court membership provides access to book courts\n- Floodlight charges may apply\n- Court availability is subject to demand and scheduling\n\n11. Term and cancellation\n- Memberships are rolling monthly agreements\n- One full calendar month\'s notice is required\n- Notice must be given in writing\n\n12. Policies and safeguarding\nWe are committed to providing a safe and inclusive environment. By participating, you agree to all policies including:\n- Child Protection Policy\n- Code of Practice for Young People\n- Code of Practice for Parents and Guardians\n- Equality and Diversity Policy\n- Health and Safety Code\nFailure to comply may result in removal without refund.\n\n13. Clothing and equipment\nAll players must wear appropriate sports clothing. Non-marking tennis shoes must be worn. Players must ensure footwear provides adequate support and grip.\nWe reserve the right to refuse participation if unsuitable footwear or clothing is worn.\n\n14. Code of conduct\nWe reserve the right to suspend or terminate participation without refund for:\n- Inappropriate behaviour\n- Abuse of facilities\n- Safeguarding breaches\n- Disruption to others\n\n15. Liability\nParticipation is at your own risk. We are not liable for injury, loss, or damage except where required by law.\n\n16. Personal property\nParticipants are responsible for their personal belongings. We accept no liability for loss or theft.\n\n17. Data protection\nWe comply with data protection legislation.\n\n18. Website use\nWe reserve the right to amend content, pricing, and terms at any time.\n\n19. Governing law\nThese Terms are governed by the laws of England and Wales.\n\n20. Contact\nFor enquiries relating to coaching services, please contact Tennis Focus Academy (coaching provider): tennisspelthorne@gmail.com\nFor enquiries relating to court membership and facilities, please contact Spelthorne Community Tennis Centre (Community Tennis Ltd): Communitytennisltd@gmail.com\n\n21. Clarification\nCoaching services and court membership may be purchased independently, subject to availability and applicable fees.', '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(2, 'privacy', 'Privacy policy', 'At Spelthorne Community Tennis Centre, we\'re committed to protecting and respecting your privacy.\n\nThis policy explains when and why we collect personal information about people who use our website and app, how we use it, the conditions under which we may disclose it to others and how we keep it secure. We may change this policy from time to time, so please check this page occasionally.\n\nAny questions regarding this policy and our privacy practices should be sent by email to info@tennisspelthorne.com.\n\nHow do we collect information from you?\nWe obtain information about you when you use our website or app, for example when you create an account, ask for a free session, buy a membership or contact us.\n\nWhat type of information is collected?\n- Your name, address, email address and phone numbers\n- Your child\'s or the player\'s name, date of birth, gender, playing experience and school year\n- A profile photo, if you choose to add one\n- Emergency contact details\n- Medical conditions that you tell us about, so that our coaches can keep players safe\n- Which plan you bought and whether it is paid\n\nPayments\nYour card information is not held by us. Payments are taken by Stripe, our payment processor, on its own secure page. We receive confirmation of the payment, but never your card number.\n\nHow is your information used?\n- To process memberships and requests that you have submitted\n- To run sessions safely and contact you, or your emergency contact, about them\n- To carry out our obligations arising from any contracts entered into by you and us\n- To seek your views or comments on the services we provide\n- To notify you of changes to our services\n- To send you communications which you have requested and that may be of interest to you\n\nHow long do we keep it?\nWe review our retention periods for personal information on a regular basis. We will hold your personal information on our systems for as long as is necessary for the relevant activity, or as long as is set out in any relevant contract you hold with us. When you delete your account, we delete everything about your family. Only the records of payments stay for as long as tax law asks us to keep them.\n\nWho has access to your information?\nWe will not sell or rent your information to third parties. We will not share your information with third parties for marketing purposes.\nWe may pass your information to our service providers, such as our coaching provider and our payment processor, to provide services to you on our behalf. We disclose only the personal information that is necessary to deliver the service.\nWe will not release your information to anyone else unless you have asked us to, or we are required to do so by law.\n\nYour choices\nWe will not contact you for marketing purposes by email, phone or text message unless you have given your prior consent. You can change your marketing preferences at any time by emailing info@tennisspelthorne.com.\n\nPhotos\nWe only use photos of players in publicity if you have agreed to it. You can change your mind at any time.\n\nHow you can access and update your information\nYou can see and correct your details in our app. You can also delete your account there, under Account. You have the right to ask for a copy of the information we hold about you, and to ask us to delete it. Please email info@tennisspelthorne.com.\n\nSecurity\nWhen you give us personal information, we take steps to ensure that it\'s treated securely. Our website uses an encrypted connection. Where you have chosen a password which enables you to access certain parts of our services, you are responsible for keeping it confidential. We ask you not to share your password with anyone.\n\nCookies\nThis website only uses the cookies it needs to work, for example to send a form safely. We do not use advertising or tracking cookies.\n\nLinks to other websites\nOur website contains links to other websites, such as our court booking page. This policy applies only to our website and app, so we encourage you to read the privacy statements on the other websites you visit.\n\n16 or under\nWe are concerned to protect the privacy of children aged 16 or under. If you are aged 16 or under, please get your parent\'s or guardian\'s permission before you provide us with personal information.', '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(3, 'refunds', 'Refunds and cancellation', 'This page explains how to cancel a membership and when a payment can be returned. It is part of our terms and conditions.\n\nMonthly payments\nMemberships are rolling monthly agreements, paid monthly in advance by card.\n\nHow to cancel\nTell us in writing that you want to cancel. An email to tennisspelthorne@gmail.com is enough. Please include the player\'s name and your order number.\nOne full calendar month\'s notice is required. We then stop the payments and your membership ends.\n\nRefunds\nFees are non-refundable except where required by law.\n- Missed sessions are not refundable\n- No refunds are given for weather-related cancellations. Where possible, alternative sessions will be offered\n\nYour legal rights\nNothing on this page takes away your rights as a consumer, including any right you have to cancel a purchase made online within 14 days.\n\nIf a payment looks wrong\nContact us and we will put it right. Refunds go back to the card that was used for the payment.\n\nWhat you receive\nMemberships are services at our tennis centre. Nothing is sent by post. Your membership starts when your payment has arrived, and we confirm it by email.', '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(4, 'about', 'About us', 'We are a leading tennis centre and professional tennis coaching team based in Ashford near Staines, Middlesex.\n\nOur highly experienced LTA/PTR qualified tennis coaches are renowned for delivering exceptional quality tennis lessons to individual, group and community players throughout Middlesex, Surrey, Berkshire and beyond.\n\nA fantastic way to have fun, get fit and meet new people, we believe that tennis should be available to everyone, regardless of age, ability, disability or background. Whether you want to learn how to play, play for fun, raise your game to performance level or power-up your tennis technique, we have the perfect tennis class and coach to ensure you fulfil your sporting potential.\n\nNo silly rules\nWe want tennis to be accessible and fun for everyone. No silly all white rules, politics or committees.\n\nOur coaches\nCoaching is provided by Tennis Focus Academy. All coaches are fully qualified and DBS checked.\n\nOur venues\n- Fordbridge Park, Ashford, TW15 3SJ, located off Kingston Road\n- Staines Leisure Centre, Knowle Green, Staines-upon-Thames, TW18 1AJ\n- Staines Prep, 3-5 Gresham Road, Staines-upon-Thames, TW18 2BT', '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(5, 'contact', 'Contact us', 'If you have any questions, or you\'d like to start your journey with Tennis Spelthorne, please call or email us. We\'ll be in touch as soon as we can.', '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(6, 'coaching', 'Group coaching', 'Coaching sessions for players who are of an improver or experienced standard. These sessions will allow you to develop your tennis skills in a dynamic and social environment.\n\nImprovers\n- Mondays 7:30-8:30pm\n- Tuesdays 9:15-10:15am\n- Sundays 9:30-10:30am\n\nIntermediates\n- Tuesdays 9:15-10:15am\n- Wednesdays 7:35-8:35pm\n- Fridays 7:00-8:00pm\n\nExperienced players\n- Mondays 6:30-7:30pm\n- Tuesdays 9:15-10:15am\n- Wednesdays 7:35-8:35pm\n- Fridays 7:00-8:00pm', '2027-01-01 11:42:30', '2027-01-01 11:42:30');

INSERT INTO `payments` (`id`, `code`, `token`, `guardian_id`, `player_id`, `payer_name`, `payer_email`, `membership_plan_id`, `programme_id`, `order_id`, `booking_id`, `description`, `amount_pence`, `status`, `method`, `reference`, `is_request`, `stripe_session_id`, `stripe_invoice_id`, `starts_on`, `period_from`, `period_to`, `paid_at`, `refunded_at`, `created_at`, `updated_at`) VALUES
(1, 'PAY-000001', 'KJhubhOdEeUtZKoSJHMrbKHn8Hk5QifS2LAbwuJC', 3, 5, 'Lena Kowalski', 'lena.kowalski@example.com', 5, NULL, NULL, NULL, 'Court Membership for Jan Kowalski', 1900, 'paid', 'cash', NULL, 0, NULL, NULL, NULL, '2026-11-24 00:00:00', '2026-12-23 00:00:00', '2026-11-24 10:00:00', NULL, '2026-11-24 10:00:00', '2026-11-24 10:00:00'),
(2, 'PAY-000002', 'rMMfpO3cBwm3nkalKdI0qEz4jk3h1OPdXPaJYYWa', 1, 1, 'Dana Hughes', 'dana.hughes@example.com', 2, NULL, NULL, NULL, 'Adult Plan for Dana Hughes', 4400, 'paid', 'online', 'DEMO-00048194', 0, NULL, NULL, NULL, '2026-11-29 00:00:00', '2026-12-28 00:00:00', '2026-11-29 10:00:00', NULL, '2026-11-29 10:00:00', '2026-11-29 10:00:00'),
(3, 'PAY-000003', '3wIfII8zJj4JbR6wbD4jPVMQyedh5LuLvOKuByU6', 2, 3, 'Chris Nguyen', 'chris.nguyen@example.com', 1, NULL, NULL, NULL, 'Junior Tots Plan for Lily Nguyen', 4400, 'paid', 'bank_transfer', 'SCT Lily', 0, NULL, NULL, NULL, '2026-12-04 00:00:00', '2027-01-03 00:00:00', '2026-12-04 10:00:00', NULL, '2026-12-04 10:00:00', '2026-12-04 10:00:00'),
(4, 'PAY-000004', 'Mcm2XS4o6kGS3z2vdmSvshyptZyICIB5K0i9OxzJ', 5, 8, 'Morgan Price', 'morgan.price@example.com', 1, NULL, NULL, NULL, 'Junior Tots Plan for Jack Price', 4400, 'paid', 'online', 'DEMO-00048268', 0, NULL, NULL, NULL, '2026-12-16 00:00:00', '2027-01-15 00:00:00', '2026-12-16 10:00:00', NULL, '2026-12-16 10:00:00', '2026-12-16 10:00:00'),
(5, 'PAY-000005', '431cqY8KHAmxzvRbqUxhemipkkJylkgf3g6b7Dmc', 5, 7, 'Morgan Price', 'morgan.price@example.com', 3, NULL, NULL, NULL, 'Junior Performance Plan for Ella Price', 8500, 'paid', 'online', 'DEMO-00048305', 0, NULL, NULL, NULL, '2026-12-16 00:00:00', '2027-01-15 00:00:00', '2026-12-16 10:00:00', NULL, '2026-12-16 10:00:00', '2026-12-16 10:00:00'),
(6, 'PAY-000006', 'GDMq0SdX5HqrnRQcxy5BCG6GeG60qhB2gXkGkcrh', 12, 20, 'Alex Morgan', 'alex.morgan@example.com', 1, 2, NULL, NULL, 'Junior Tots Plan for Mia Morgan', 4400, 'paid', 'online', 'DEMO-00048342', 0, NULL, NULL, NULL, '2027-01-01 00:00:00', '2027-01-31 00:00:00', '2027-01-01 11:42:32', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(7, 'PAY-000007', 'eFIw7qZV0WCrcohZRRhMC4Ja66sZ829qB9F6mSXp', 1, 1, 'Dana Hughes', 'dana.hughes@example.com', 2, NULL, NULL, NULL, 'Adult Plan for Dana Hughes', 4400, 'failed', NULL, NULL, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(8, 'PAY-000008', '67rir617HTP3gK6yJXvoX4jRrANF3HhoSVPJ13DI', 2, 3, 'Chris Nguyen', 'chris.nguyen@example.com', 1, NULL, NULL, NULL, 'Junior Tots Plan for Lily Nguyen', 4400, 'pending', NULL, NULL, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32'),
(9, 'PAY-000009', 'Viq0zV2TIiKvMw65GzwEBljaTXrMtIMQ3aiS0cNP', NULL, NULL, 'Nadia Frost', 'nadia.frost@example.com', 2, NULL, 1, NULL, 'Adult Plan for Nadia Frost', 4400, 'pending', NULL, NULL, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-31 11:42:32', '2027-01-01 11:42:32'),
(10, 'PAY-000010', 'kObPgHJnQGzm2CNh8ie00nuwIlEpGDkcDNiS0KBT', 14, 22, 'Karen Barnes', 'eli.barnes@example.com', 1, NULL, 2, NULL, 'Junior Tots Plan for Eli Barnes', 4400, 'paid', 'online', 'DEMO-00051702', 0, NULL, NULL, NULL, '2027-01-01 00:00:00', '2027-01-31 00:00:00', '2026-12-26 11:42:32', NULL, '2026-12-26 11:42:32', '2027-01-01 11:42:32');

INSERT INTO `players` (`id`, `code`, `guardian_id`, `user_id`, `first_name`, `last_name`, `date_of_birth`, `gender`, `sport_id`, `location_id`, `experience`, `school_year`, `emergency_name`, `emergency_relationship`, `emergency_phone`, `photo_path`, `legacy_membership_number`, `joined_on`, `is_active`, `notes`, `created_at`, `updated_at`, `stage`, `import_id`) VALUES
(1, 'PLY-000001', 1, NULL, 'Dana', 'Hughes', '1989-10-21', 'female', 1, 3, 'Returning after ten years', NULL, 'Pat Hughes', 'Grandparent', '+447700900311', NULL, NULL, '2026-11-07', 1, NULL, '2026-11-07 20:17:00', '2026-11-29 10:00:00', 'member', NULL),
(2, 'PLY-000002', 1, NULL, 'Theo', 'Hughes', '2019-06-20', 'male', 2, 3, NULL, NULL, 'Pat Hughes', 'Grandparent', '+447700900311', NULL, NULL, '2026-11-07', 1, NULL, '2026-11-07 20:18:00', '2026-12-26 12:00:00', 'registered', NULL),
(3, 'PLY-000003', 2, NULL, 'Lily', 'Nguyen', '2017-03-22', 'female', 1, 1, 'Mini tennis', NULL, 'Pat Nguyen', 'Grandparent', '+447700900310', NULL, NULL, '2026-11-16', 1, NULL, '2026-11-16 19:17:00', '2026-12-04 10:00:00', 'member', NULL),
(4, 'PLY-000004', 3, NULL, 'Hanna', 'Kowalski', '2018-08-23', 'female', 1, 2, NULL, NULL, 'Pat Kowalski', 'Grandparent', '+447700900309', NULL, NULL, '2026-11-24', 1, NULL, '2026-11-24 18:17:00', '2026-12-17 09:00:00', 'provisional', NULL),
(5, 'PLY-000005', 3, NULL, 'Jan', 'Kowalski', '2020-02-21', 'male', 2, 2, NULL, NULL, 'Pat Kowalski', 'Grandparent', '+447700900309', NULL, NULL, '2026-11-24', 1, NULL, '2026-11-24 18:18:00', '2027-01-01 11:42:32', 'lapsed', NULL),
(6, 'PLY-000006', 4, NULL, 'Oscar', 'Walsh', '2012-09-23', 'male', 1, 1, 'County trials', NULL, 'Pat Walsh', 'Grandparent', '+447700900308', NULL, NULL, '2026-12-01', 1, NULL, '2026-12-01 17:17:00', '2027-01-01 11:42:31', 'registered', NULL),
(7, 'PLY-000007', 5, NULL, 'Ella', 'Price', '2014-08-25', 'female', 1, 3, 'Two years of group lessons', NULL, 'Pat Price', 'Grandparent', '+447700900307', NULL, NULL, '2026-12-08', 1, NULL, '2026-12-08 16:17:00', '2026-12-16 10:00:00', 'member', NULL),
(8, 'PLY-000008', 5, NULL, 'Jack', 'Price', '2016-06-24', 'male', 1, 3, NULL, NULL, 'Pat Price', 'Grandparent', '+447700900307', NULL, NULL, '2026-12-08', 1, NULL, '2026-12-08 16:18:00', '2026-12-16 10:00:00', 'member', NULL),
(9, 'PLY-000009', 5, NULL, 'Poppy', 'Price', '2020-10-25', 'female', 2, 3, NULL, NULL, 'Pat Price', 'Grandparent', '+447700900307', NULL, NULL, '2026-12-08', 1, NULL, '2026-12-08 16:19:00', '2026-12-26 12:00:00', 'closed', NULL),
(10, 'PLY-000010', 6, NULL, 'Harry', 'Evans', '2017-11-25', 'male', 1, 3, NULL, NULL, 'Pat Evans', 'Grandparent', '+447700900306', NULL, NULL, '2026-12-13', 1, NULL, '2026-12-13 15:17:00', '2026-12-26 12:00:00', 'offered', NULL),
(11, 'PLY-000011', 7, NULL, 'Anaya', 'Shah', '2016-01-27', 'female', 1, 2, 'School team', NULL, 'Pat Shah', 'Grandparent', '+447700900305', NULL, NULL, '2026-12-17', 1, NULL, '2026-12-17 14:17:00', '2027-01-01 11:42:32', 'provisional', NULL),
(12, 'PLY-000012', 7, NULL, 'Rohan', 'Shah', '2019-01-27', 'male', 2, 2, NULL, NULL, 'Pat Shah', 'Grandparent', '+447700900305', NULL, NULL, '2026-12-17', 1, NULL, '2026-12-17 14:18:00', '2027-01-01 11:42:32', 'provisional', NULL),
(13, 'PLY-000013', 8, NULL, 'Zara', 'Okafor', '2018-11-27', 'female', 1, 1, 'Some badminton', NULL, 'Pat Okafor', 'Grandparent', '+447700900304', NULL, NULL, '2026-12-21', 1, NULL, '2026-12-21 13:17:00', '2027-01-01 11:42:32', 'provisional', NULL),
(14, 'PLY-000014', 8, NULL, 'Kofi', 'Okafor', '2021-02-25', 'male', 2, 1, NULL, NULL, 'Pat Okafor', 'Grandparent', '+447700900304', NULL, NULL, '2026-12-21', 1, NULL, '2026-12-21 13:18:00', '2027-01-01 11:42:31', 'registered', NULL),
(15, 'PLY-000015', 9, NULL, 'Finn', 'Doyle', '2016-10-29', 'male', 1, 1, NULL, NULL, 'Pat Doyle', 'Grandparent', '+447700900303', NULL, NULL, '2026-12-24', 0, NULL, '2026-12-24 12:17:00', '2027-01-01 11:42:31', 'registered', NULL),
(16, 'PLY-000016', 9, NULL, 'Ruby', 'Doyle', '2020-07-29', 'female', 2, 1, NULL, NULL, 'Pat Doyle', 'Grandparent', '+447700900303', NULL, NULL, '2026-12-24', 1, NULL, '2026-12-24 12:18:00', '2027-01-01 11:42:31', 'registered', NULL),
(17, 'PLY-000017', 10, NULL, 'Isla', 'Carter', '2013-05-30', 'female', 1, 3, 'Club player for three years', NULL, 'Pat Carter', 'Grandparent', '+447700900302', NULL, NULL, '2026-12-27', 1, NULL, '2026-12-27 11:17:00', '2027-01-01 11:42:32', 'provisional', NULL),
(18, 'PLY-000018', 11, NULL, 'Ava', 'Bennett', '2019-08-31', 'female', 2, 2, NULL, NULL, 'Pat Bennett', 'Grandparent', '+447700900301', NULL, NULL, '2026-12-29', 1, NULL, '2026-12-29 10:17:00', '2027-01-01 11:42:32', 'provisional', NULL),
(19, 'PLY-000019', 11, NULL, 'Noah', 'Bennett', '2017-08-31', 'male', 1, 2, 'Summer camp', NULL, 'Pat Bennett', 'Grandparent', '+447700900301', NULL, NULL, '2026-12-29', 1, NULL, '2026-12-29 10:18:00', '2027-01-01 11:42:32', 'provisional', NULL),
(20, 'PLY-000020', 12, 21, 'Mia', 'Morgan', '2018-06-01', 'female', 1, 1, 'School club for one year', NULL, 'Pat Morgan', 'Grandparent', '+447700900300', NULL, NULL, '2026-12-31', 1, NULL, '2026-12-31 09:17:00', '2027-01-01 11:42:32', 'member', NULL),
(21, 'PLY-000021', 12, NULL, 'Leo', 'Morgan', '2015-06-01', 'male', 1, 1, 'Plays with family at weekends', NULL, 'Pat Morgan', 'Grandparent', '+447700900300', NULL, NULL, '2026-12-31', 1, NULL, '2026-12-31 09:18:00', '2027-01-01 11:42:31', 'registered', NULL),
(22, 'PLY-000022', 14, NULL, 'Eli', 'Barnes', '2017-11-01', 'male', 1, 1, NULL, NULL, 'Pat Barnes', NULL, '+447700900601', NULL, NULL, '2027-01-01', 1, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', 'member', NULL);

INSERT INTO `programmes` (`id`, `kind`, `name`, `description`, `sport_id`, `location_id`, `coach_id`, `level`, `age_min`, `age_max`, `capacity`, `weekly`, `starts_on`, `ends_on`, `start_time`, `duration_minutes`, `open_to`, `free_places`, `price_pence`, `booking_hours`, `cancel_hours`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'class', 'Mini Tennis Reds', 'Games with soft balls and small nets.', 2, 1, 3, 'beginner', 4, 7, 10, 1, '2026-12-19', NULL, '09:30', 45, 'members', NULL, 0, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(2, 'class', 'Junior Beginners', 'The first strokes, in small groups.', 1, 1, 1, 'beginner', 7, 12, 12, 1, '2026-12-21', NULL, '16:30', 60, 'members', NULL, 0, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(3, 'class', 'Junior Improvers', 'Longer rallies, serving and the first matches.', 1, 2, 2, 'improver', 8, 14, 12, 1, '2026-12-23', NULL, '17:00', 60, 'members', NULL, 0, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(4, 'class', 'Junior Performance', 'For players who compete.', 1, 1, 2, 'advanced', 10, 17, 8, 1, '2026-12-17', NULL, '18:00', 90, 'members', NULL, 0, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(5, 'class', 'Adult Tennis', 'Coaching and friendly matches after work.', 1, 1, 4, 'intermediate', 18, 99, 16, 1, '2026-12-22', NULL, '19:00', 60, 'members', NULL, 0, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(6, 'class', 'Pickleball Social', 'Easy to learn. Paddles and balls are there for you.', 3, 2, 4, 'beginner', 16, 99, 16, 1, '2026-12-18', NULL, '18:30', 90, 'all', NULL, 800, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(7, 'trial', 'Tots Trial', 'A playful first session. A parent stays with the child.', 2, 1, 3, 'beginner', 3, 6, 8, 1, '2026-12-19', NULL, '11:00', 45, 'all', 5, 1000, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(8, 'trial', 'Junior Trial', 'Meet the coach and try tennis. We have rackets for everyone.', 1, 1, 1, 'beginner', 7, 13, 10, 1, '2026-12-20', NULL, '10:00', 60, 'all', 5, 1000, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(9, 'trial', 'Junior Trial Staines', 'Meet the coach and try tennis. We have rackets for everyone.', 1, 2, 2, 'beginner', 7, 13, 10, 1, '2026-12-23', NULL, '16:00', 60, 'all', 5, 1000, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(10, 'trial', 'Teen Trial', 'For teenagers who are new or coming back.', 1, 1, 2, 'beginner', 12, 17, 8, 1, '2026-12-17', NULL, '17:00', 60, 'all', 5, 1000, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00'),
(11, 'trial', 'Adult Trial', 'For complete beginners and people coming back to tennis.', 1, 1, 4, 'beginner', 18, 99, 12, 1, '2026-12-22', NULL, '18:00', 60, 'all', 5, 1000, 2, 24, 1, '2026-12-17 09:00:00', '2026-12-17 09:00:00');

INSERT INTO `session_requests` (`id`, `code`, `first_name`, `last_name`, `email`, `phone`, `programme`, `experience`, `days`, `message`, `heard_from`, `status`, `notes`, `created_at`, `updated_at`, `source`) VALUES
(1, 'FRE-000001', 'Erin', 'Lane', 'erin.lane@example.com', '+447700900400', 'Adult tennis', 'Some', 'Mondays, Wednesdays', 'I played at school and would like to start again.', NULL, 'new', NULL, '2026-12-31 11:42:32', '2027-01-01 11:42:32', NULL),
(2, 'FRE-000002', 'Theo', 'Marsh', 'theo.marsh@example.com', '+447700900401', 'Pickleball', 'None', 'Fridays', NULL, NULL, 'contacted', NULL, '2026-12-28 11:42:32', '2027-01-01 11:42:32', NULL),
(3, 'FRE-000003', 'Imani', 'Cole', 'imani.cole@example.com', '+447700900402', 'Junior tennis', 'None', 'Saturdays', 'For my son, he is 8.', NULL, 'booked', NULL, '2026-12-23 11:42:32', '2027-01-01 11:42:32', NULL);

INSERT INTO `settings` (`key`, `value`) VALUES
('contact_email', 'tennisspelthorne@gmail.com'),
('contact_phone', '+447956493529'),
('contact_address', 'Fordbridge Park\nAshford\nTW15 3SJ');

INSERT INTO `sports` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Tennis', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(2, 'Mini tennis', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(3, 'Pickleball', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30');

INSERT INTO `staff_roles` (`id`, `name`, `permissions`, `is_full`, `created_at`, `updated_at`) VALUES
(1, 'Admin', '{}', 1, '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(2, 'Front desk', '{"schedule":"see","bookings":"change","people":"change","members":"change","payments":"see","requests":"change"}', 0, '2027-01-01 11:42:30', '2027-01-01 11:42:30'),
(3, 'Website editor', '{"requests":"see","news":"change","content":"change"}', 0, '2027-01-01 11:42:30', '2027-01-01 11:42:30');

INSERT INTO `users` (`id`, `role`, `first_name`, `last_name`, `email`, `pending_email`, `mobile`, `email_verified_at`, `password`, `is_active`, `terms_accepted_at`, `terms_version`, `last_login_at`, `created_at`, `updated_at`, `google_id`, `apple_id`, `invited_at`, `import_id`, `staff_role_id`) VALUES
(1, 'admin', 'Demo', 'Admin', 'dev.ashwanitiwari@gmail.com', NULL, NULL, '2027-01-01 11:42:30', '$2y$12$WvnEHF2zwYgOdlDMdx5SkuAt57aqp9FPrezDhy3ZdzO13wPVQ.mMK', 1, NULL, NULL, NULL, '2027-01-01 11:42:30', '2027-01-01 11:42:30', NULL, NULL, NULL, NULL, 1),
(2, 'admin', 'Nina', 'Hart', 'nina.hart@example.com', NULL, NULL, '2027-01-01 11:42:30', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, NULL, NULL, NULL, '2027-01-01 11:42:30', '2027-01-01 11:42:30', NULL, NULL, NULL, NULL, 2),
(3, 'admin', 'Tom', 'Blake', 'tom.blake@example.com', NULL, NULL, '2027-01-01 11:42:30', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, NULL, NULL, NULL, '2027-01-01 11:42:30', '2027-01-01 11:42:30', NULL, NULL, NULL, NULL, 3),
(4, 'coach', 'Rachel', 'Stone', 'rachel.stone@example.com', NULL, '+447700900800', '2027-01-01 11:42:30', '$2y$12$QmDp5xbv6Uhh0ICJ/qLfxuTRDIRimtei5OTrWNCTFi4B1IYd/PnP6', 1, NULL, NULL, NULL, '2027-01-01 11:42:30', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(5, 'coach', 'Marcus', 'Bell', 'marcus.bell@example.com', NULL, '+447700900801', '2027-01-01 11:42:31', '$2y$12$HaS65Rk4ZSkZQEXwDh8XreJdfzq0AZvS3pqM8WJrQ1jlwVmeN3Sr6', 1, NULL, NULL, NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(6, 'coach', 'Yuki', 'Tanaka', 'yuki.tanaka@example.com', NULL, '+447700900802', '2027-01-01 11:42:31', '$2y$12$X/thBIYxLW/yNEC3Y5hkS.TUbB3wf4y.MZfmXXPQoj1WoFsQdKRZG', 1, NULL, NULL, NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(7, 'coach', 'Owen', 'Fraser', 'owen.fraser@example.com', NULL, '+447700900803', '2027-01-01 11:42:31', '$2y$12$t15XIbEM.wnEeBBfhtZPaeu5/cvdFgqiarcJEVPi5qUvZ450Zwll6', 1, NULL, NULL, NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(8, 'parent', 'Dana', 'Hughes', 'dana.hughes@example.com', NULL, '+447700900111', '2026-11-07 20:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-11-07 20:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(9, 'parent', 'Chris', 'Nguyen', 'chris.nguyen@example.com', NULL, '+447700900110', '2026-11-16 19:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-11-16 19:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(10, 'parent', 'Lena', 'Kowalski', 'lena.kowalski@example.com', NULL, '+447700900109', '2026-11-24 18:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-11-24 18:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(11, 'parent', 'Jamie', 'Walsh', 'jamie.walsh@example.com', NULL, '+447700900108', '2026-12-01 17:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 0, '2026-12-01 17:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(12, 'parent', 'Morgan', 'Price', 'morgan.price@example.com', NULL, '+447700900107', '2026-12-08 16:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-08 16:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(13, 'parent', 'Taylor', 'Evans', 'taylor.evans@example.com', NULL, '+447700900106', '2026-12-13 15:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-13 15:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(14, 'parent', 'Priya', 'Shah', 'priya.shah@example.com', NULL, '+447700900105', '2026-12-17 14:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-17 14:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(15, 'parent', 'Sam', 'Okafor', 'sam.okafor@example.com', NULL, '+447700900104', '2026-12-21 13:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-21 13:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(16, 'parent', 'Casey', 'Doyle', 'casey.doyle@example.com', NULL, '+447700900103', '2026-12-24 12:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-24 12:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(17, 'parent', 'Robin', 'Carter', 'robin.carter@example.com', NULL, '+447700900102', '2026-12-27 11:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-27 11:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(18, 'parent', 'Jordan', 'Bennett', 'jordan.bennett@example.com', NULL, '+447700900101', '2026-12-29 10:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-29 10:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(19, 'parent', 'Alex', 'Morgan', 'alex.morgan@example.com', NULL, '+447700900100', '2026-12-31 09:12:00', '$2y$12$NE1ZZz9BA.jo/4/i6/eUceSgdvhoQEabOoRmScgnMYODXD0j7Vz3e', 1, '2026-12-31 09:12:00', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(20, 'parent', 'Billie', 'Ford', 'billie.ford@example.com', NULL, '+447700900150', NULL, NULL, 1, NULL, NULL, NULL, '2027-01-01 11:42:31', '2027-01-01 11:42:31', NULL, NULL, NULL, NULL, NULL),
(21, 'player', 'Mia', 'Morgan', NULL, NULL, NULL, NULL, '$2y$12$UZxzwnCGQX/Bqx4qLXRj1eoYCJ5t34DbHzkOCe3OI/hts5gsc52qu', 1, NULL, NULL, NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL, NULL, NULL, NULL, NULL),
(22, 'parent', 'Karen', 'Barnes', 'eli.barnes@example.com', NULL, '+447700900501', NULL, NULL, 1, '2026-12-26 11:42:32', '2027-01-01 11:42:30', NULL, '2027-01-01 11:42:32', '2027-01-01 11:42:32', NULL, NULL, NULL, NULL, NULL);

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_12_30_055534_create_personal_access_tokens_table', 1),
(5, '2026_12_30_100000_create_club_tables', 1),
(6, '2026_12_30_120000_create_website_tables', 1),
(7, '2026_12_31_090000_create_booking_tables', 1),
(8, '2027_01_02_090000_create_membership_tables', 1),
(9, '2027_01_03_090000_create_staff_roles_table', 1);

SET FOREIGN_KEY_CHECKS = 1;
