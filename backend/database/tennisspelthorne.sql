-- Made from the SQLite database by: php artisan data:mysql
-- Importing this file replaces the tables that are already there.

SET NAMES utf8mb4;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `cache`;

DROP TABLE IF EXISTS `cache_locks`;

DROP TABLE IF EXISTS `coaches`;

DROP TABLE IF EXISTS `failed_jobs`;

DROP TABLE IF EXISTS `guardians`;

DROP TABLE IF EXISTS `job_batches`;

DROP TABLE IF EXISTS `jobs`;

DROP TABLE IF EXISTS `locations`;

DROP TABLE IF EXISTS `membership_plans`;

DROP TABLE IF EXISTS `pages`;

DROP TABLE IF EXISTS `personal_access_tokens`;

DROP TABLE IF EXISTS `players`;

DROP TABLE IF EXISTS `sessions`;

DROP TABLE IF EXISTS `settings`;

DROP TABLE IF EXISTS `sports`;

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

INSERT INTO `coaches` (`id`, `code`, `user_id`, `qualification`, `bio`, `created_at`, `updated_at`) VALUES
(1, 'COA-000001', 2, 'Level 4 senior club coach', 'Leads the junior programme and the beginner sessions.', '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(2, 'COA-000002', 3, 'Level 3 coach', 'Works with players aged 10 and over.', '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(3, 'COA-000003', 4, 'Level 2 coach', 'Mini tennis and first-time players.', '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(4, 'COA-000004', 5, 'Level 2 coach', 'Weekend groups and holiday camps.', '2026-12-30 07:14:22', '2026-12-30 07:14:22');

INSERT INTO `guardians` (`id`, `code`, `user_id`, `telephone`, `address_line_1`, `address_line_2`, `town`, `county`, `postcode`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'PAR-000001', 6, NULL, '21 Example Street', NULL, 'Stanwell', 'Surrey', 'TW19 0AB', NULL, '2026-11-05 20:12:00', '2026-12-30 07:14:22'),
(2, 'PAR-000002', 7, NULL, '20 Example Street', NULL, 'Staines-upon-Thames', 'Surrey', 'TW18 0AC', NULL, '2026-11-14 19:12:00', '2026-12-30 07:14:22'),
(3, 'PAR-000003', 8, NULL, '19 Example Street', NULL, 'Ashford', 'Surrey', 'TW15 0AC', NULL, '2026-11-22 18:12:00', '2026-12-30 07:14:22'),
(4, 'PAR-000004', 9, NULL, '18 Example Street', NULL, 'Sunbury-on-Thames', 'Surrey', 'TW16 0AB', NULL, '2026-11-29 17:12:00', '2026-12-30 07:14:22'),
(5, 'PAR-000005', 10, NULL, '17 Example Street', NULL, 'Shepperton', 'Surrey', 'TW17 0AB', NULL, '2026-12-06 16:12:00', '2026-12-30 07:14:22'),
(6, 'PAR-000006', 11, NULL, '16 Example Street', NULL, 'Stanwell', 'Surrey', 'TW19 0AA', NULL, '2026-12-11 15:12:00', '2026-12-30 07:14:22'),
(7, 'PAR-000007', 12, NULL, '15 Example Street', NULL, 'Ashford', 'Surrey', 'TW15 0AB', NULL, '2026-12-15 14:12:00', '2026-12-30 07:14:22'),
(8, 'PAR-000008', 13, NULL, '14 Example Street', NULL, 'Staines-upon-Thames', 'Surrey', 'TW18 0AB', NULL, '2026-12-19 13:12:00', '2026-12-30 07:14:22'),
(9, 'PAR-000009', 14, NULL, '13 Example Street', NULL, 'Sunbury-on-Thames', 'Surrey', 'TW16 0AA', NULL, '2026-12-22 12:12:00', '2026-12-30 07:14:22'),
(10, 'PAR-000010', 15, NULL, '12 Example Street', NULL, 'Shepperton', 'Surrey', 'TW17 0AA', NULL, '2026-12-25 11:12:00', '2026-12-30 07:14:22'),
(11, 'PAR-000011', 16, NULL, '11 Example Street', NULL, 'Ashford', 'Surrey', 'TW15 0AA', NULL, '2026-12-27 10:12:00', '2026-12-30 07:14:22'),
(12, 'PAR-000012', 17, NULL, '10 Example Street', NULL, 'Staines-upon-Thames', 'Surrey', 'TW18 0AA', NULL, '2026-12-29 09:12:00', '2026-12-30 07:14:22'),
(13, 'PAR-000013', 18, NULL, NULL, NULL, 'Ashford', NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22');

INSERT INTO `locations` (`id`, `name`, `address`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Riverside Courts', '1 Example Lane, Staines-upon-Thames', 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(2, 'Oakfield School', '2 Example Road, Ashford', 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(3, 'Meadow Park', '3 Example Way, Shepperton', 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22');

INSERT INTO `membership_plans` (`id`, `name`, `description`, `price_pence`, `billing_type`, `validity_count`, `validity_unit`, `session_limit`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Junior monthly', 'One group session a week in term time.', 3200, 'monthly', 1, 'month', 4, 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(2, 'Junior quarterly', 'One group session a week, paid each quarter.', 9000, 'quarterly', 3, 'month', 12, 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(3, 'Family yearly', 'Unlimited group sessions for one child, all year.', 34000, 'yearly', 1, 'year', NULL, 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(4, 'Holiday camp', 'Five days of coaching in the school holidays.', 11500, 'one_time', 5, 'day', 5, 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(5, 'Summer trial pass', 'Last summer only.', 4500, 'one_time', 6, 'week', 6, 0, '2026-12-30 07:14:22', '2026-12-30 07:14:22');

INSERT INTO `pages` (`id`, `slug`, `title`, `body`, `created_at`, `updated_at`) VALUES
(1, 'terms', 'Terms and conditions', 'This is placeholder text for the demo. The club will supply the final wording.\n\nYour account\nKeep your details up to date and your password private. You are responsible for the profiles you add for your children.\n\nBookings and payments\nBooking, cancellation and refund rules will appear here before bookings open.', '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(2, 'privacy', 'Privacy policy', 'This is placeholder text for the demo. The club will supply the final wording.\n\nWhat we collect\nYour name and contact details, and your children\'s names, dates of birth, optional photos and emergency contacts.\n\nHow we use it\nTo run sessions safely, manage memberships and contact you about them.\n\nYour choices\nYou can see and correct your details in the app at any time. Contact the club to have your data removed.', '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(3, 'about', 'About us', 'This is placeholder text for the demo. The club will supply the final wording.\n\nWe run friendly tennis sessions for children, teenagers and adults at several local venues, from first-time players to club regulars.', '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(4, 'contact', 'Contact us', 'Send us a message or call us. We usually reply within one working day.', '2026-12-30 07:14:22', '2026-12-30 07:14:22');

INSERT INTO `players` (`id`, `code`, `guardian_id`, `user_id`, `first_name`, `last_name`, `date_of_birth`, `gender`, `sport_id`, `location_id`, `experience`, `school_year`, `emergency_name`, `emergency_relationship`, `emergency_phone`, `photo_path`, `legacy_membership_number`, `joined_on`, `is_active`, `notes`, `created_at`, `updated_at`) VALUES
(1, 'PLY-000001', 1, NULL, 'Dana', 'Hughes', '1989-10-19', 'female', 1, 3, 'Returning after ten years', NULL, 'Pat Hughes', 'Grandparent', '+447700900311', NULL, NULL, '2026-11-05', 1, NULL, '2026-11-05 20:17:00', '2026-12-30 07:14:22'),
(2, 'PLY-000002', 1, NULL, 'Theo', 'Hughes', '2019-06-19', 'male', 2, 3, NULL, NULL, 'Pat Hughes', 'Grandparent', '+447700900311', NULL, NULL, '2026-11-05', 1, NULL, '2026-11-05 20:18:00', '2026-12-30 07:14:22'),
(3, 'PLY-000003', 2, NULL, 'Lily', 'Nguyen', '2017-03-20', 'female', 1, 1, 'Mini tennis', NULL, 'Pat Nguyen', 'Grandparent', '+447700900310', NULL, NULL, '2026-11-14', 1, NULL, '2026-11-14 19:17:00', '2026-12-30 07:14:22'),
(4, 'PLY-000004', 3, NULL, 'Hanna', 'Kowalski', '2018-08-21', 'female', 1, 2, NULL, NULL, 'Pat Kowalski', 'Grandparent', '+447700900309', NULL, NULL, '2026-11-22', 1, NULL, '2026-11-22 18:17:00', '2026-12-30 07:14:22'),
(5, 'PLY-000005', 3, NULL, 'Jan', 'Kowalski', '2020-02-21', 'male', 2, 2, NULL, NULL, 'Pat Kowalski', 'Grandparent', '+447700900309', NULL, NULL, '2026-11-22', 1, NULL, '2026-11-22 18:18:00', '2026-12-30 07:14:22'),
(6, 'PLY-000006', 4, NULL, 'Oscar', 'Walsh', '2012-09-22', 'male', 1, 1, 'County trials', NULL, 'Pat Walsh', 'Grandparent', '+447700900308', NULL, NULL, '2026-11-29', 1, NULL, '2026-11-29 17:17:00', '2026-12-30 07:14:22'),
(7, 'PLY-000007', 5, NULL, 'Ella', 'Price', '2014-08-23', 'female', 1, 3, 'Two years of group lessons', NULL, 'Pat Price', 'Grandparent', '+447700900307', NULL, NULL, '2026-12-06', 1, NULL, '2026-12-06 16:17:00', '2026-12-30 07:14:22'),
(8, 'PLY-000008', 5, NULL, 'Jack', 'Price', '2016-06-23', 'male', 1, 3, NULL, NULL, 'Pat Price', 'Grandparent', '+447700900307', NULL, NULL, '2026-12-06', 1, NULL, '2026-12-06 16:18:00', '2026-12-30 07:14:22'),
(9, 'PLY-000009', 5, NULL, 'Poppy', 'Price', '2020-10-23', 'female', 2, 3, NULL, NULL, 'Pat Price', 'Grandparent', '+447700900307', NULL, NULL, '2026-12-06', 1, NULL, '2026-12-06 16:19:00', '2026-12-30 07:14:22'),
(10, 'PLY-000010', 6, NULL, 'Harry', 'Evans', '2017-11-24', 'male', 1, 3, NULL, NULL, 'Pat Evans', 'Grandparent', '+447700900306', NULL, NULL, '2026-12-11', 1, NULL, '2026-12-11 15:17:00', '2026-12-30 07:14:22'),
(11, 'PLY-000011', 7, NULL, 'Anaya', 'Shah', '2016-01-25', 'female', 1, 2, 'School team', NULL, 'Pat Shah', 'Grandparent', '+447700900305', NULL, NULL, '2026-12-15', 1, NULL, '2026-12-15 14:17:00', '2026-12-30 07:14:22'),
(12, 'PLY-000012', 7, NULL, 'Rohan', 'Shah', '2019-01-25', 'male', 2, 2, NULL, NULL, 'Pat Shah', 'Grandparent', '+447700900305', NULL, NULL, '2026-12-15', 1, NULL, '2026-12-15 14:18:00', '2026-12-30 07:14:22'),
(13, 'PLY-000013', 8, NULL, 'Zara', 'Okafor', '2018-11-26', 'female', 1, 1, 'Some badminton', NULL, 'Pat Okafor', 'Grandparent', '+447700900304', NULL, NULL, '2026-12-19', 1, NULL, '2026-12-19 13:17:00', '2026-12-30 07:14:22'),
(14, 'PLY-000014', 8, NULL, 'Kofi', 'Okafor', '2021-02-26', 'male', 2, 1, NULL, NULL, 'Pat Okafor', 'Grandparent', '+447700900304', NULL, NULL, '2026-12-19', 1, NULL, '2026-12-19 13:18:00', '2026-12-30 07:14:22'),
(15, 'PLY-000015', 9, NULL, 'Finn', 'Doyle', '2016-10-27', 'male', 1, 1, NULL, NULL, 'Pat Doyle', 'Grandparent', '+447700900303', NULL, NULL, '2026-12-22', 0, NULL, '2026-12-22 12:17:00', '2026-12-30 07:14:22'),
(16, 'PLY-000016', 9, NULL, 'Ruby', 'Doyle', '2020-07-27', 'female', 2, 1, NULL, NULL, 'Pat Doyle', 'Grandparent', '+447700900303', NULL, NULL, '2026-12-22', 1, NULL, '2026-12-22 12:18:00', '2026-12-30 07:14:22'),
(17, 'PLY-000017', 10, NULL, 'Isla', 'Carter', '2013-05-28', 'female', 1, 3, 'Club player for three years', NULL, 'Pat Carter', 'Grandparent', '+447700900302', NULL, NULL, '2026-12-25', 1, NULL, '2026-12-25 11:17:00', '2026-12-30 07:14:22'),
(18, 'PLY-000018', 11, NULL, 'Ava', 'Bennett', '2019-08-29', 'female', 2, 2, NULL, NULL, 'Pat Bennett', 'Grandparent', '+447700900301', NULL, NULL, '2026-12-27', 1, NULL, '2026-12-27 10:17:00', '2026-12-30 07:14:22'),
(19, 'PLY-000019', 11, NULL, 'Noah', 'Bennett', '2017-08-29', 'male', 1, 2, 'Summer camp', NULL, 'Pat Bennett', 'Grandparent', '+447700900301', NULL, NULL, '2026-12-27', 1, NULL, '2026-12-27 10:18:00', '2026-12-30 07:14:22'),
(20, 'PLY-000020', 12, 19, 'Mia', 'Morgan', '2018-05-30', 'female', 1, 1, 'School club for one year', NULL, 'Pat Morgan', 'Grandparent', '+447700900300', NULL, NULL, '2026-12-29', 1, NULL, '2026-12-29 09:17:00', '2026-12-30 07:14:23'),
(21, 'PLY-000021', 12, NULL, 'Leo', 'Morgan', '2015-05-30', 'male', 1, 1, 'Plays with family at weekends', NULL, 'Pat Morgan', 'Grandparent', '+447700900300', NULL, NULL, '2026-12-29', 1, NULL, '2026-12-29 09:18:00', '2026-12-30 07:14:22');

INSERT INTO `settings` (`key`, `value`) VALUES
('contact_email', 'hello@example.com'),
('contact_phone', '+447700900999'),
('contact_address', 'Riverside Courts\n1 Example Lane\nStaines-upon-Thames');

INSERT INTO `sports` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Tennis', 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(2, 'Mini tennis', 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(3, 'Pickleball', 1, '2026-12-30 07:14:22', '2026-12-30 07:14:22');

INSERT INTO `users` (`id`, `role`, `first_name`, `last_name`, `email`, `pending_email`, `mobile`, `email_verified_at`, `password`, `is_active`, `terms_accepted_at`, `terms_version`, `last_login_at`, `created_at`, `updated_at`) VALUES
(1, 'admin', 'Demo', 'Admin', 'admin@example.com', NULL, NULL, '2026-12-30 07:14:22', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(2, 'coach', 'Rachel', 'Stone', 'rachel.stone@example.com', NULL, '+447700900800', NULL, NULL, 1, NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(3, 'coach', 'Marcus', 'Bell', 'marcus.bell@example.com', NULL, '+447700900801', NULL, NULL, 1, NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(4, 'coach', 'Yuki', 'Tanaka', 'yuki.tanaka@example.com', NULL, '+447700900802', NULL, NULL, 1, NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(5, 'coach', 'Owen', 'Fraser', 'owen.fraser@example.com', NULL, '+447700900803', NULL, NULL, 1, NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(6, 'parent', 'Dana', 'Hughes', 'dana.hughes@example.com', NULL, '+447700900111', '2026-11-05 20:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-11-05 20:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(7, 'parent', 'Chris', 'Nguyen', 'chris.nguyen@example.com', NULL, '+447700900110', '2026-11-14 19:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-11-14 19:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(8, 'parent', 'Lena', 'Kowalski', 'lena.kowalski@example.com', NULL, '+447700900109', '2026-11-22 18:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-11-22 18:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(9, 'parent', 'Jamie', 'Walsh', 'jamie.walsh@example.com', NULL, '+447700900108', '2026-11-29 17:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 0, '2026-11-29 17:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(10, 'parent', 'Morgan', 'Price', 'morgan.price@example.com', NULL, '+447700900107', '2026-12-06 16:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-06 16:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(11, 'parent', 'Taylor', 'Evans', 'taylor.evans@example.com', NULL, '+447700900106', '2026-12-11 15:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-11 15:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(12, 'parent', 'Priya', 'Shah', 'priya.shah@example.com', NULL, '+447700900105', '2026-12-15 14:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-15 14:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(13, 'parent', 'Sam', 'Okafor', 'sam.okafor@example.com', NULL, '+447700900104', '2026-12-19 13:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-19 13:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(14, 'parent', 'Casey', 'Doyle', 'casey.doyle@example.com', NULL, '+447700900103', '2026-12-22 12:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-22 12:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(15, 'parent', 'Robin', 'Carter', 'robin.carter@example.com', NULL, '+447700900102', '2026-12-25 11:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-25 11:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(16, 'parent', 'Jordan', 'Bennett', 'jordan.bennett@example.com', NULL, '+447700900101', '2026-12-27 10:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-27 10:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(17, 'parent', 'Alex', 'Morgan', 'alex.morgan@example.com', NULL, '+447700900100', '2026-12-29 09:12:00', '$2y$12$6mXhHq0CxQz0RxtKzGzqe.iJX8tPWpMK0QQUCEBpA9kWmjDqCYKX2', 1, '2026-12-29 09:12:00', '2026-12-30 07:14:22', NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(18, 'parent', 'Billie', 'Ford', 'billie.ford@example.com', NULL, '+447700900150', NULL, NULL, 1, NULL, NULL, NULL, '2026-12-30 07:14:22', '2026-12-30 07:14:22'),
(19, 'player', 'Mia', 'Morgan', NULL, NULL, NULL, NULL, '$2y$12$ytSjl7ulzwN/0wbTaEVV6uI1acuu4HGci2iWJp7GEkrDp4efIIP/W', 1, NULL, NULL, NULL, '2026-12-30 07:14:23', '2026-12-30 07:14:23');

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_12_30_055534_create_personal_access_tokens_table', 1),
(5, '2026_12_30_100000_create_club_tables', 1);

SET FOREIGN_KEY_CHECKS = 1;
