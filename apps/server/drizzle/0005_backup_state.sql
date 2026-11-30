CREATE TABLE `backup_state` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`table_idx` integer DEFAULT 0 NOT NULL,
	`cursor` text,
	`progress` text NOT NULL,
	`started_at` integer NOT NULL,
	`done_at` integer
);
