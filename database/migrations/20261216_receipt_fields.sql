-- Receipt metadata additions. Existing rows remain unchanged and receive NULL.
ALTER TABLE stores
  ADD COLUMN logo_url VARCHAR(500) NULL;

ALTER TABLE sales
  ADD COLUMN cashier_name VARCHAR(190) NULL,
  ADD COLUMN amount_paid DECIMAL(14,2) NULL,
  ADD COLUMN change_amount DECIMAL(14,2) NULL;
