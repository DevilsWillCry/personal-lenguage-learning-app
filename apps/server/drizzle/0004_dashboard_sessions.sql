ALTER TABLE `study_sessions` ADD `accuracy` real;--> statement-breakpoint
CREATE INDEX `study_sessions_started_idx` ON `study_sessions` (`started_at`);--> statement-breakpoint
CREATE INDEX `error_events_created_idx` ON `error_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `review_logs_reviewed_idx` ON `review_logs` (`reviewed_at`);