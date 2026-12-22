CREATE TABLE "weights" (
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"pounds" numeric(5, 1) NOT NULL,
	CONSTRAINT "weights_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
ALTER TABLE "weights" ADD CONSTRAINT "weights_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;