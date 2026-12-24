-- =========================================================
-- Nile Bite Restaurant - Simple SQL Server Database (CNC111)
-- Compatible with Visual Studio LocalDB & SQL Server Express
-- =========================================================

IF DB_ID(N'NileBiteDB') IS NULL
BEGIN
    CREATE DATABASE NileBiteDB;
END
GO

USE NileBiteDB;
GO

-- 1. Menu Items Table
IF OBJECT_ID(N'dbo.MenuItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MenuItems (
        Id          INT IDENTITY(1,1) PRIMARY KEY,
        Slug        NVARCHAR(50)   NOT NULL UNIQUE,
        Name        NVARCHAR(100)  NOT NULL,
        Category    NVARCHAR(50)   NOT NULL,
        Description NVARCHAR(255)  NOT NULL,
        Price       DECIMAL(10, 2) NOT NULL CHECK (Price > 0),
        IsFeatured  BIT            NOT NULL DEFAULT 0
    );
END
GO

-- 2. Reservations & Order Inquiries Table
IF OBJECT_ID(N'dbo.Reservations', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Reservations (
        Id            INT IDENTITY(1,1) PRIMARY KEY,
        CustomerName  NVARCHAR(100) NOT NULL,
        Phone         NVARCHAR(11)  NOT NULL,
        InquiryType   NVARCHAR(50)  NOT NULL,
        BranchName    NVARCHAR(50)  NOT NULL,
        PreferredDate DATE          NOT NULL,
        Guests        INT           NOT NULL CHECK (Guests BETWEEN 1 AND 25),
        Notes         NVARCHAR(500) NULL,
        CreatedAt     DATETIME      NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 3. Contact Messages Table
IF OBJECT_ID(N'dbo.ContactMessages', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ContactMessages (
        Id         INT IDENTITY(1,1) PRIMARY KEY,
        SenderName NVARCHAR(100)  NOT NULL,
        Email      NVARCHAR(150)  NOT NULL,
        Message    NVARCHAR(1000) NOT NULL,
        CreatedAt  DATETIME       NOT NULL DEFAULT GETDATE()
    );
END
GO

-- Seed Menu Items (matches Phase 1 menu.html)
IF NOT EXISTS (SELECT 1 FROM dbo.MenuItems)
BEGIN
    INSERT INTO dbo.MenuItems (Slug, Name, Category, Description, Price, IsFeatured)
    VALUES
        (N'lentil-soup',      N'Lentil Soup',              N'Appetizers & Starters',  N'Warm creamy Egyptian yellow lentil soup served with toasted pita and lemon.', 45.00, 0),
        (N'hummus-trio',      N'Hummus & Tahini Trio',     N'Appetizers & Starters',  N'Freshly blended chickpeas, sesame tahini, and roasted eggplant dip.',          55.00, 0),
        (N'cheese-sambousek', N'Cheese Sambousek (4 pcs)', N'Appetizers & Starters',  N'Crispy golden pastry rolls stuffed with seasoned white cheese and mint.',      65.00, 0),
        (N'kofta',            N'Charcoal Grilled Kofta',   N'Main Courses',           N'300g spiced beef kofta grilled over charcoal with rice and salads.',          185.00, 1),
        (N'shawarma',         N'Chicken Shawarma Fatteh',  N'Main Courses',           N'Marinated chicken slices, toasted bread, yellow rice, and garlic sauce.',     150.00, 1),
        (N'mixed-grill',      N'Mixed Grill Platter',      N'Main Courses',           N'Combination of kofta, shish tawook, and kebab skewers with two sides.',       260.00, 0),
        (N'molokhia',         N'Molokhia & Half Chicken',  N'Main Courses',           N'Traditional green molokhia soup with roasted chicken and vermicelli rice.',   195.00, 1),
        (N'om-ali',           N'Om Ali',                   N'Desserts & Beverages',   N'Baked puff pastry with warm milk, nuts, raisins, and cream.',                  70.00, 0),
        (N'mango-juice',      N'Fresh Mango Juice',        N'Desserts & Beverages',   N'100% natural Egyptian seasonal mango juice.',                                  50.00, 0),
        (N'mint-lemonade',    N'Mint Lemonade',            N'Desserts & Beverages',   N'Chilled freshly squeezed lemon blended with garden mint leaves.',              40.00, 0);
END
GO

-- Sample Test Rows
IF NOT EXISTS (SELECT 1 FROM dbo.Reservations)
BEGIN
    INSERT INTO dbo.Reservations (CustomerName, Phone, InquiryType, BranchName, PreferredDate, Guests, Notes)
    VALUES
        (N'Ahmed Hassan', N'01012345678', N'Table Reservation', N'Nasr City Branch', '2026-12-28', 4, N'Family seating near window, code NILE15');
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.ContactMessages)
BEGIN
    INSERT INTO dbo.ContactMessages (SenderName, Email, Message)
    VALUES
        (N'Sara Mahmoud', N'sara@example.com', N'Do you offer catering trays for graduation gatherings?');
END
GO
