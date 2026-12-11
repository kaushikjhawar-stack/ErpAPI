/*
  IMPORTANT:
  1. Select your EXISTING ERP database before running this script.
  2. This script creates only the six Product & Material Setup tables
     if they do not already exist.
  3. It does not drop or overwrite existing tables.
  4. If your database already has equivalent tables, inspect and map them
     instead of running this script.
*/

IF OBJECT_ID(N'dbo.ProductGroups', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.ProductGroups (
    GroupId INT IDENTITY(1,1) PRIMARY KEY,
    GroupCode NVARCHAR(50) NOT NULL UNIQUE,
    GroupName NVARCHAR(150) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL
  );
END;

IF OBJECT_ID(N'dbo.ProductRanges', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.ProductRanges (
    RangeId INT IDENTITY(1,1) PRIMARY KEY,
    RangeCode NVARCHAR(50) NOT NULL UNIQUE,
    RangeName NVARCHAR(150) NOT NULL,
    SkivingRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    SplittingRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    ClickingRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    EmbossingRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    LiningRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    StitchingRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    FinishingRatePerPcs DECIMAL(18,4) NOT NULL DEFAULT 0,
    CuttingRatePerPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    GulcheKhurpaRate DECIMAL(18,4) NOT NULL DEFAULT 0,
    FinalCuttingRate DECIMAL(18,4) NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL
  );
END;

IF OBJECT_ID(N'dbo.ProductCategories', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.ProductCategories (
    CategoryId INT IDENTITY(1,1) PRIMARY KEY,
    CategoryCode NVARCHAR(50) NOT NULL UNIQUE,
    CategoryName NVARCHAR(150) NOT NULL,
    Notes NVARCHAR(1000) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL
  );
END;

IF OBJECT_ID(N'dbo.ProductColors', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.ProductColors (
    ColorId INT IDENTITY(1,1) PRIMARY KEY,
    ColorCode NVARCHAR(50) NOT NULL UNIQUE,
    ColorName NVARCHAR(150) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL
  );
END;

IF OBJECT_ID(N'dbo.ProductMaterials', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.ProductMaterials (
    MaterialId INT IDENTITY(1,1) PRIMARY KEY,
    ItemCode NVARCHAR(50) NOT NULL UNIQUE,
    ItemName NVARCHAR(200) NOT NULL,
    Reference NVARCHAR(150) NULL,
    ItemType NVARCHAR(100) NULL,
    UOM NVARCHAR(50) NULL,
    Location NVARCHAR(150) NULL,
    GroupId INT NULL,
    ColorId INT NULL,
    AreaInSqInch DECIMAL(18,4) NOT NULL DEFAULT 0,
    Length DECIMAL(18,4) NOT NULL DEFAULT 0,
    OpeningStock DECIMAL(18,4) NOT NULL DEFAULT 0,
    OpeningRate DECIMAL(18,4) NOT NULL DEFAULT 0,
    OpeningValue DECIMAL(18,4) NOT NULL DEFAULT 0,
    ItemRate DECIMAL(18,4) NOT NULL DEFAULT 0,
    GSTPercent DECIMAL(8,4) NOT NULL DEFAULT 0,
    MinStockLevel DECIMAL(18,4) NOT NULL DEFAULT 0,
    MaxStockLevel DECIMAL(18,4) NOT NULL DEFAULT 0,
    WastagePercent DECIMAL(8,4) NOT NULL DEFAULT 0,
    ReorderLevel DECIMAL(18,4) NOT NULL DEFAULT 0,
    ImagePath NVARCHAR(500) NULL,
    LastPurchaseDate DATE NULL,
    DaysLyingFromPurchase INT NOT NULL DEFAULT 0,
    LastConsumptionDate DATE NULL,
    ItemSpecification NVARCHAR(150) NULL,
    HSNCode NVARCHAR(50) NULL,
    Narration NVARCHAR(1000) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_ProductMaterials_Groups FOREIGN KEY (GroupId) REFERENCES dbo.ProductGroups(GroupId),
    CONSTRAINT FK_ProductMaterials_Colors FOREIGN KEY (ColorId) REFERENCES dbo.ProductColors(ColorId)
  );
END;

IF OBJECT_ID(N'dbo.ProductStyles', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.ProductStyles (
    StyleId INT IDENTITY(1,1) PRIMARY KEY,
    StyleNo NVARCHAR(50) NOT NULL UNIQUE,
    StyleName NVARCHAR(200) NOT NULL,
    BuyerStyleNo NVARCHAR(100) NULL,
    StyleDescription NVARCHAR(500) NULL,
    NoOfPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    Dimension NVARCHAR(150) NULL,
    ProductionPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    ImagePath NVARCHAR(500) NULL,
    RangeId INT NULL,
    BuyerCode NVARCHAR(50) NULL,
    BuyerName NVARCHAR(200) NULL,
    CategoryId INT NULL,
    CollectionCode NVARCHAR(100) NULL,
    SeasonCode NVARCHAR(100) NULL,
    ColorId INT NULL,
    LeatherUsed NVARCHAR(150) NULL,
    SKURefNo NVARCHAR(100) NULL,
    PatternLocation NVARCHAR(200) NULL,
    Unit NVARCHAR(50) NULL,
    OpeningStock DECIMAL(18,4) NOT NULL DEFAULT 0,
    ClickingPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    SplittingPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    EmbossingPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    ROTOPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    CanvasCuttingPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    EmbroideryPart DECIMAL(18,4) NOT NULL DEFAULT 0,
    PatternRecordDate DATE NULL,
    ClickDieMakingDate DATE NULL,
    HSNCode NVARCHAR(50) NULL,
    PicturePath NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_ProductStyles_Ranges FOREIGN KEY (RangeId) REFERENCES dbo.ProductRanges(RangeId),
    CONSTRAINT FK_ProductStyles_Categories FOREIGN KEY (CategoryId) REFERENCES dbo.ProductCategories(CategoryId),
    CONSTRAINT FK_ProductStyles_Colors FOREIGN KEY (ColorId) REFERENCES dbo.ProductColors(ColorId)
  );
END;
