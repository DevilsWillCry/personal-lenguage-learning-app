CREATE TABLE `cron_state` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `review_idempotency_created_idx` ON `review_idempotency` (`created_at`);