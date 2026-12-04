// @ts-nocheck -- generated; drizzle `sql` types resolve to two declaration copies
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."membership_fees_competition" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"trains_per_week" numeric NOT NULL,
  	"amount" numeric NOT NULL
  );
  
  CREATE TABLE "payload"."membership_fees" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"recreational_amount" numeric NOT NULL,
  	"student_discount_percent" numeric NOT NULL,
  	"cancellation_fee" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload"."membership_fees_competition" ADD CONSTRAINT "membership_fees_competition_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."membership_fees"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "membership_fees_competition_order_idx" ON "payload"."membership_fees_competition" USING btree ("_order");
  CREATE INDEX "membership_fees_competition_parent_id_idx" ON "payload"."membership_fees_competition" USING btree ("_parent_id");`)

  // Seed the fees that were previously hardcoded in messages, so the live site is unchanged.
  await db.execute(sql`
   INSERT INTO "payload"."membership_fees" ("id", "recreational_amount", "student_discount_percent", "cancellation_fee", "updated_at", "created_at")
    VALUES (1, 180, 10, 50, now(), now());
   INSERT INTO "payload"."membership_fees_competition" ("_order", "_parent_id", "id", "trains_per_week", "amount") VALUES
    (1, 1, 'seed-two', 2, 350),
    (2, 1, 'seed-onehalf', 1.5, 320),
    (3, 1, 'seed-one', 1, 285);
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."membership_fees_competition" CASCADE;
  DROP TABLE "payload"."membership_fees" CASCADE;`)
}
