CREATE TABLE "goals" (
	"user_id" text NOT NULL,
	"week" date NOT NULL,
	"calories" integer NOT NULL,
	"water_ml" integer NOT NULL,
	"pounds" numeric(5, 1),
	CONSTRAINT "goals_user_id_week_pk" PRIMARY KEY("user_id","week")
);
--> statement-breakpoint
CREATE TABLE "water" (
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"ml" integer NOT NULL,
	CONSTRAINT "water_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "water" ADD CONSTRAINT "water_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;