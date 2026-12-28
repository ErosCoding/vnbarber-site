-- Regras que ficam no banco, não só na tela. Sem extensões: funciona em qualquer Postgres e em qualquer schema.
-- Choque de horário: um gatilho trava o barbeiro durante a transação e recusa sobreposição (código 23P01).
CREATE FUNCTION "agendamento_sem_choque"() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  choque boolean;
BEGIN
  IF NEW.status = 'cancelado' THEN
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('agenda:' || NEW.profissional_id::text));
  EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.agendamentos a WHERE a.profissional_id = $1 AND a.id <> $2 AND a.status <> ''cancelado'' AND a.inicio < $4 AND a.fim > $3)', TG_TABLE_SCHEMA)
    INTO choque USING NEW.profissional_id, NEW.id, NEW.inicio, NEW.fim;
  IF choque THEN
    RAISE EXCEPTION 'agendamentos_sem_choque' USING ERRCODE = '23P01';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER "agendamentos_sem_choque" BEFORE INSERT OR UPDATE OF "inicio", "fim", "profissional_id", "status" ON "agendamentos" FOR EACH ROW EXECUTE FUNCTION "agendamento_sem_choque"();
--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_fim_depois" CHECK ("fim" > "inicio");
--> statement-breakpoint
ALTER TABLE "bloqueios" ADD CONSTRAINT "bloqueios_fim_depois" CHECK ("fim" > "inicio");
--> statement-breakpoint
CREATE INDEX "agendamentos_dia" ON "agendamentos" ("barbearia_id", "inicio");
--> statement-breakpoint
CREATE INDEX "agendamentos_profissional" ON "agendamentos" ("profissional_id", "inicio");
--> statement-breakpoint
CREATE INDEX "agendamentos_cliente" ON "agendamentos" ("cliente_id", "inicio");
--> statement-breakpoint
CREATE UNIQUE INDEX "uso_item_unico" ON "uso_assinatura" ("item_comanda_id");
