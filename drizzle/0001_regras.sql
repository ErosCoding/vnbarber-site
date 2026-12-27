-- Regras que ficam no banco, não só na tela.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "agendamentos" ADD COLUMN "periodo" tstzrange GENERATED ALWAYS AS (tstzrange("inicio", "fim", '[)')) STORED;
--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_sem_choque" EXCLUDE USING gist ("profissional_id" WITH =, "periodo" WITH &&) WHERE ("status" <> 'cancelado');
--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_fim_depois" CHECK ("fim" > "inicio");
--> statement-breakpoint
ALTER TABLE "bloqueios" ADD CONSTRAINT "bloqueios_fim_depois" CHECK ("fim" > "inicio");
--> statement-breakpoint
CREATE INDEX "agendamentos_dia" ON "agendamentos" ("barbearia_id", "inicio");
--> statement-breakpoint
CREATE INDEX "agendamentos_cliente" ON "agendamentos" ("cliente_id", "inicio");
--> statement-breakpoint
CREATE UNIQUE INDEX "uso_item_unico" ON "uso_assinatura" ("item_comanda_id");
