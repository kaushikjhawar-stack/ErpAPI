/* Costing module schema for Microsoft SQL Server.
   Run against Inventory_Production_DB after the existing master migrations. */
IF OBJECT_ID(N'dbo.costing_headers', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.costing_headers (
    costing_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_costing_headers PRIMARY KEY,
    costing_no NVARCHAR(40) NOT NULL,
    style_id BIGINT NULL, buyer_id INT NULL, currency_id INT NULL, location_id INT NULL,
    buyer_style_no NVARCHAR(100) NULL, costing_type NVARCHAR(40) NOT NULL CONSTRAINT DF_costing_type DEFAULT('Production'),
    costing_date DATE NOT NULL CONSTRAINT DF_costing_date DEFAULT(CONVERT(date, GETDATE())),
    order_quantity DECIMAL(18,4) NOT NULL CONSTRAINT DF_costing_qty DEFAULT(0),
    commission_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costing_commission DEFAULT(0),
    conversion_rate DECIMAL(18,6) NOT NULL CONSTRAINT DF_costing_conversion DEFAULT(1),
    weight_kg DECIMAL(18,4) NOT NULL CONSTRAINT DF_costing_weight DEFAULT(0),
    freight_rate_per_kg DECIMAL(18,4) NOT NULL CONSTRAINT DF_costing_freight_rate DEFAULT(0),
    dispatch_mode NVARCHAR(30) NOT NULL CONSTRAINT DF_costing_dispatch DEFAULT('Air'),
    colour NVARCHAR(100) NULL, leather NVARCHAR(180) NULL, technical_remark NVARCHAR(1000) NULL,
    remarks NVARCHAR(1000) NULL, created_by NVARCHAR(100) NULL, updated_by NVARCHAR(100) NULL,
    approval_status NVARCHAR(20) NOT NULL CONSTRAINT DF_costing_status DEFAULT('Draft'),
    prime_cost DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_prime DEFAULT(0),
    labour_total DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_labour DEFAULT(0),
    packing_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_pack DEFAULT(0),
    escalation_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_escalation DEFAULT(0),
    overhead_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_overhead DEFAULT(0),
    bank_misc_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_bank DEFAULT(0),
    transport_handling_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_transport DEFAULT(0),
    profit_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_profit DEFAULT(0),
    basic_cost DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_basic DEFAULT(0),
    ex_factory_price DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_exfactory DEFAULT(0),
    commission_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_comm_value DEFAULT(0),
    fob_price DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_fob DEFAULT(0),
    cnf_price DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_cnf DEFAULT(0),
    insurance_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_insurance DEFAULT(0),
    cif_price DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_cif DEFAULT(0),
    value_in_euro DECIMAL(18,2) NOT NULL CONSTRAINT DF_costing_euro DEFAULT(0),
    created_at DATETIME2(0) NOT NULL CONSTRAINT DF_costing_created DEFAULT(SYSDATETIME()),
    updated_at DATETIME2(0) NULL,
    CONSTRAINT UQ_costing_headers_costing_no UNIQUE(costing_no)
  );
END;
GO
IF OBJECT_ID(N'dbo.costing_materials', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.costing_materials (
    costing_material_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_costing_materials PRIMARY KEY,
    costing_id BIGINT NOT NULL, material_id BIGINT NULL, item_code NVARCHAR(40) NOT NULL,
    item_name NVARCHAR(180) NOT NULL, hsn_code NVARCHAR(30) NULL, specification NVARCHAR(500) NULL,
    measurement_data NVARCHAR(MAX) NULL, uom NVARCHAR(30) NULL,
    quantity DECIMAL(18,4) NOT NULL CONSTRAINT DF_costmat_qty DEFAULT(0),
    rate DECIMAL(18,4) NOT NULL CONSTRAINT DF_costmat_rate DEFAULT(0),
    wastage_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costmat_waste DEFAULT(0),
    amount DECIMAL(18,2) NOT NULL CONSTRAINT DF_costmat_amount DEFAULT(0),
    CONSTRAINT FK_costing_materials_header FOREIGN KEY(costing_id) REFERENCES dbo.costing_headers(costing_id) ON DELETE CASCADE
  );
END;
GO
IF OBJECT_ID(N'dbo.costing_packing_items', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.costing_packing_items (
    packing_item_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_costing_packing_items PRIMARY KEY,
    costing_id BIGINT NOT NULL, item_code NVARCHAR(40) NOT NULL, item_name NVARCHAR(180) NOT NULL,
    hsn_code NVARCHAR(30) NULL, uom NVARCHAR(30) NULL,
    quantity DECIMAL(18,4) NOT NULL CONSTRAINT DF_costpack_qty DEFAULT(0),
    rate DECIMAL(18,4) NOT NULL CONSTRAINT DF_costpack_rate DEFAULT(0),
    amount DECIMAL(18,2) NOT NULL CONSTRAINT DF_costpack_amount DEFAULT(0),
    specification NVARCHAR(500) NULL,
    CONSTRAINT FK_costing_packing_header FOREIGN KEY(costing_id) REFERENCES dbo.costing_headers(costing_id) ON DELETE CASCADE
  );
END;
GO
IF OBJECT_ID(N'dbo.costing_labour', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.costing_labour (
    costing_labour_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_costing_labour PRIMARY KEY,
    costing_id BIGINT NOT NULL, labour_id INT NULL, charge_key NVARCHAR(50) NOT NULL,
    description NVARCHAR(160) NULL, amount DECIMAL(18,2) NOT NULL CONSTRAINT DF_costlab_amount DEFAULT(0),
    CONSTRAINT FK_costing_labour_header FOREIGN KEY(costing_id) REFERENCES dbo.costing_headers(costing_id) ON DELETE CASCADE
  );
END;
GO
IF OBJECT_ID(N'dbo.costing_charges', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.costing_charges (
    charge_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_costing_charges PRIMARY KEY,
    costing_id BIGINT NOT NULL,
    packing_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_pack_pct DEFAULT(0), packing_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_pack_val DEFAULT(0),
    escalation_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_esc_pct DEFAULT(0), escalation_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_esc_val DEFAULT(0),
    overhead_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_oh_pct DEFAULT(0), overhead_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_oh_val DEFAULT(0),
    bank_misc_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_bank_pct DEFAULT(0), bank_misc_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_bank_val DEFAULT(0),
    transport_handling_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_trans_pct DEFAULT(0), transport_handling_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_trans_val DEFAULT(0),
    profit_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_profit_pct DEFAULT(0), profit_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_profit_val DEFAULT(0),
    freight_amount DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_freight DEFAULT(0),
    insurance_percent DECIMAL(9,4) NOT NULL CONSTRAINT DF_costchg_ins_pct DEFAULT(0), insurance_value DECIMAL(18,2) NOT NULL CONSTRAINT DF_costchg_ins_val DEFAULT(0),
    updated_at DATETIME2(0) NULL,
    CONSTRAINT FK_costing_charges_header FOREIGN KEY(costing_id) REFERENCES dbo.costing_headers(costing_id) ON DELETE CASCADE
  );
  CREATE INDEX IX_costing_charges_costing_id ON dbo.costing_charges(costing_id, charge_id DESC);
END;
GO
IF OBJECT_ID(N'dbo.costing_approval_history', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.costing_approval_history (
    approval_id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_costing_approval_history PRIMARY KEY,
    costing_id BIGINT NOT NULL, previous_status NVARCHAR(20) NULL, new_status NVARCHAR(20) NOT NULL,
    approved_by NVARCHAR(100) NULL, remarks NVARCHAR(1000) NULL,
    action_date DATETIME2(0) NOT NULL CONSTRAINT DF_costing_approval_date DEFAULT(SYSDATETIME()),
    CONSTRAINT FK_costing_approval_header FOREIGN KEY(costing_id) REFERENCES dbo.costing_headers(costing_id) ON DELETE CASCADE
  );
END;
GO

-- Upgrade an earlier manually-created costing schema without dropping user data.
IF OBJECT_ID(N'dbo.costing_headers', N'U') IS NOT NULL
BEGIN
  IF COL_LENGTH('dbo.costing_headers','weight_kg') IS NULL ALTER TABLE dbo.costing_headers ADD weight_kg DECIMAL(18,4) NOT NULL CONSTRAINT DF_costing_weight_upgrade DEFAULT(0);
  IF COL_LENGTH('dbo.costing_headers','freight_rate_per_kg') IS NULL ALTER TABLE dbo.costing_headers ADD freight_rate_per_kg DECIMAL(18,4) NOT NULL CONSTRAINT DF_costing_freight_rate_upgrade DEFAULT(0);
  IF COL_LENGTH('dbo.costing_headers','dispatch_mode') IS NULL ALTER TABLE dbo.costing_headers ADD dispatch_mode NVARCHAR(30) NOT NULL CONSTRAINT DF_costing_dispatch_upgrade DEFAULT('Air');
  IF COL_LENGTH('dbo.costing_headers','colour') IS NULL ALTER TABLE dbo.costing_headers ADD colour NVARCHAR(100) NULL;
  IF COL_LENGTH('dbo.costing_headers','leather') IS NULL ALTER TABLE dbo.costing_headers ADD leather NVARCHAR(180) NULL;
  IF COL_LENGTH('dbo.costing_headers','technical_remark') IS NULL ALTER TABLE dbo.costing_headers ADD technical_remark NVARCHAR(1000) NULL;
END;
GO
IF OBJECT_ID(N'dbo.costing_materials', N'U') IS NOT NULL
BEGIN
  IF COL_LENGTH('dbo.costing_materials','hsn_code') IS NULL ALTER TABLE dbo.costing_materials ADD hsn_code NVARCHAR(30) NULL;
  IF COL_LENGTH('dbo.costing_materials','specification') IS NULL ALTER TABLE dbo.costing_materials ADD specification NVARCHAR(500) NULL;
  IF COL_LENGTH('dbo.costing_materials','measurement_data') IS NULL ALTER TABLE dbo.costing_materials ADD measurement_data NVARCHAR(MAX) NULL;
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name='IX_costing_headers_date' AND object_id=OBJECT_ID('dbo.costing_headers'))
  CREATE INDEX IX_costing_headers_date ON dbo.costing_headers(costing_date DESC, costing_id DESC);
GO
