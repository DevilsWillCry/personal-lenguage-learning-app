CREATE TABLE `activity_log` (
	`id` text PRIMARY KEY NOT NULL,
	`module` text NOT NULL,
	`activity_type` text NOT NULL,
	`ref_id` text,
	`duration_s` integer,
	`score` real,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `activity_log_created_idx` ON `activity_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `ai_interactions` (
	`id` text PRIMARY KEY NOT NULL,
	`provider` text NOT NULL,
	`model` text,
	`purpose` text NOT NULL,
	`input_tokens` integer,
	`output_tokens` integer,
	`cost_estimate` real,
	`status` text NOT NULL,
	`latency_ms` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `assessments` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`started_at` integer NOT NULL,
	`finished_at` integer,
	`results` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `common_mistakes` (
	`id` text PRIMARY KEY NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`wrong` text NOT NULL,
	`right` text NOT NULL,
	`explanation` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `common_mistakes_target_idx` ON `common_mistakes` (`target_type`,`target_id`);--> statement-breakpoint
CREATE TABLE `comparisons` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`a` text NOT NULL,
	`b` text NOT NULL,
	`explanation_md` text DEFAULT '' NOT NULL,
	`examples` text,
	`topic_ids` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `comparisons_slug_unique` ON `comparisons` (`slug`);--> statement-breakpoint
CREATE TABLE `error_events` (
	`id` text PRIMARY KEY NOT NULL,
	`skill` text NOT NULL,
	`error_tag` text NOT NULL,
	`target_type` text,
	`target_id` text,
	`source_type` text,
	`source_id` text,
	`snippet` text,
	`correction` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `error_events_tag_idx` ON `error_events` (`error_tag`,`created_at`);--> statement-breakpoint
CREATE TABLE `examples` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`sense_id` text,
	`sentence_en` text NOT NULL,
	`translation_es` text,
	`context_label` text,
	`origin` text DEFAULT 'manual' NOT NULL,
	`source_type` text,
	`source_id` text,
	`source_offset` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `lexical_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sense_id`) REFERENCES `senses`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `examples_item_idx` ON `examples` (`item_id`);--> statement-breakpoint
CREATE TABLE `exercise_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`exercise_id` text NOT NULL,
	`response` text,
	`is_correct` integer,
	`self_rating` text,
	`feedback` text,
	`verified_use_item_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `exercise_attempts_exercise_idx` ON `exercise_attempts` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`cefr` text,
	`prompt` text NOT NULL,
	`answer` text NOT NULL,
	`origin` text DEFAULT 'seed' NOT NULL,
	`validated` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `exercises_target_idx` ON `exercises` (`target_type`,`target_id`);--> statement-breakpoint
CREATE TABLE `grammar_examples` (
	`id` text PRIMARY KEY NOT NULL,
	`topic_id` text NOT NULL,
	`sentence_en` text NOT NULL,
	`translation_es` text,
	`context_label` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`topic_id`) REFERENCES `grammar_topics`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `grammar_examples_topic_idx` ON `grammar_examples` (`topic_id`);--> statement-breakpoint
CREATE TABLE `grammar_topics` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`category` text NOT NULL,
	`cefr` text NOT NULL,
	`title` text NOT NULL,
	`explanation_md` text DEFAULT '' NOT NULL,
	`structure_md` text DEFAULT '' NOT NULL,
	`contrasts_md` text DEFAULT '' NOT NULL,
	`situations_md` text DEFAULT '' NOT NULL,
	`order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grammar_topics_slug_unique` ON `grammar_topics` (`slug`);--> statement-breakpoint
CREATE TABLE `item_relations` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`relation` text NOT NULL,
	`term` text NOT NULL,
	`related_item_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `lexical_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`related_item_id`) REFERENCES `lexical_items`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `item_relations_item_idx` ON `item_relations` (`item_id`);--> statement-breakpoint
CREATE TABLE `lexical_items` (
	`id` text PRIMARY KEY NOT NULL,
	`term` text NOT NULL,
	`lemma` text NOT NULL,
	`kind` text DEFAULT 'word' NOT NULL,
	`pos` text,
	`ipa` text,
	`audio_url` text,
	`cefr` text,
	`notes` text,
	`origin` text DEFAULT 'manual' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lexical_items_lemma_uq` ON `lexical_items` (`lemma`);--> statement-breakpoint
CREATE TABLE `login_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`at` integer NOT NULL,
	`ok` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `login_attempts_at_idx` ON `login_attempts` (`at`);--> statement-breakpoint
CREATE TABLE `profile` (
	`id` text PRIMARY KEY NOT NULL,
	`native_language` text DEFAULT 'es' NOT NULL,
	`target_language` text DEFAULT 'en' NOT NULL,
	`declared_level` text DEFAULT 'B1' NOT NULL,
	`target_level` text DEFAULT 'B2' NOT NULL,
	`professional_goal` text,
	`daily_minutes` integer DEFAULT 25 NOT NULL,
	`default_correction_mode` text DEFAULT 'explain' NOT NULL,
	`timezone` text DEFAULT 'Europe/Madrid' NOT NULL,
	`request_retention` real DEFAULT 0.9 NOT NULL,
	`new_cards_per_day` integer DEFAULT 10 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reading_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`reading_id` text NOT NULL,
	`status` text DEFAULT 'unread' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`finished_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`reading_id`) REFERENCES `readings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reading_progress_reading_id_unique` ON `reading_progress` (`reading_id`);--> statement-breakpoint
CREATE TABLE `readings` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`cefr` text NOT NULL,
	`topic` text NOT NULL,
	`word_count` integer DEFAULT 0 NOT NULL,
	`difficulty` real,
	`pedagogical_goal` text,
	`source_kind` text DEFAULT 'authentic' NOT NULL,
	`source_url` text,
	`license` text,
	`author` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `review_idempotency` (
	`key` text PRIMARY KEY NOT NULL,
	`card_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `review_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text NOT NULL,
	`rating` text NOT NULL,
	`response_text` text,
	`was_correct` integer,
	`response_ms` integer,
	`reviewed_at` integer NOT NULL,
	`state_before` text,
	`state_after` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `srs_cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `review_logs_card_idx` ON `review_logs` (`card_id`,`reviewed_at`);--> statement-breakpoint
CREATE TABLE `senses` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`definition_en` text,
	`translation_es` text,
	`usage_context` text,
	`register` text DEFAULT 'neutral' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `lexical_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `senses_item_idx` ON `senses` (`item_id`);--> statement-breakpoint
CREATE TABLE `skill_estimate_history` (
	`id` text PRIMARY KEY NOT NULL,
	`skill` text NOT NULL,
	`cefr` text NOT NULL,
	`score` integer NOT NULL,
	`confidence` text NOT NULL,
	`source` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `skill_estimate_history_skill_idx` ON `skill_estimate_history` (`skill`,`created_at`);--> statement-breakpoint
CREATE TABLE `skill_estimates` (
	`id` text PRIMARY KEY NOT NULL,
	`skill` text NOT NULL,
	`cefr` text NOT NULL,
	`score` integer DEFAULT 50 NOT NULL,
	`confidence` text DEFAULT 'none' NOT NULL,
	`source` text DEFAULT 'declared' NOT NULL,
	`updated_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `skill_estimates_skill_unique` ON `skill_estimates` (`skill`);--> statement-breakpoint
CREATE TABLE `srs_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text,
	`grammar_topic_id` text,
	`card_type` text NOT NULL,
	`last_exercise_id` text,
	`due` integer NOT NULL,
	`stability` real DEFAULT 0 NOT NULL,
	`difficulty` real DEFAULT 0 NOT NULL,
	`elapsed_days` integer DEFAULT 0 NOT NULL,
	`scheduled_days` integer DEFAULT 0 NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`lapses` integer DEFAULT 0 NOT NULL,
	`state` integer DEFAULT 0 NOT NULL,
	`last_review` integer,
	`suspended` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `lexical_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`grammar_topic_id`) REFERENCES `grammar_topics`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "srs_cards_target_chk" CHECK(("srs_cards"."item_id" IS NULL) <> ("srs_cards"."grammar_topic_id" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `srs_cards_item_type_uq` ON `srs_cards` (`item_id`,`card_type`);--> statement-breakpoint
CREATE UNIQUE INDEX `srs_cards_topic_type_uq` ON `srs_cards` (`grammar_topic_id`,`card_type`);--> statement-breakpoint
CREATE INDEX `srs_cards_due_idx` ON `srs_cards` (`due`);--> statement-breakpoint
CREATE TABLE `study_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`planned_minutes` integer,
	`actual_minutes` integer,
	`perceived_difficulty` integer,
	`plan` text,
	`created_at` integer NOT NULL,
	CONSTRAINT "study_sessions_difficulty_chk" CHECK("study_sessions"."perceived_difficulty" IS NULL OR "study_sessions"."perceived_difficulty" BETWEEN 1 AND 5)
);
