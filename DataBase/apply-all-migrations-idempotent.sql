IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260919125005_InitialCreate'
)
BEGIN
    CREATE TABLE [Advertisements] (
        [Id] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [Title] nvarchar(max) NULL,
        [ProductLink] nvarchar(max) NULL,
        [VideoLink] nvarchar(max) NULL,
        [ProductInfo] nvarchar(max) NULL,
        [FullSpecification] nvarchar(max) NULL,
        [ImageFile] nvarchar(max) NULL,
        CONSTRAINT [PK_Advertisements] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260919125005_InitialCreate'
)
BEGIN
    CREATE TABLE [Chats] (
        [ChatId] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [Message] nvarchar(max) NULL,
        [CreateDate] datetime2 NOT NULL,
        CONSTRAINT [PK_Chats] PRIMARY KEY ([ChatId])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260919125005_InitialCreate'
)
BEGIN
    CREATE TABLE [Plays] (
        [PlayId] int NOT NULL IDENTITY,
        [UserId] int NOT NULL,
        [GiftStatus] int NOT NULL,
        [Status] nvarchar(max) NULL,
        [CreateDate] datetime2 NOT NULL,
        CONSTRAINT [PK_Plays] PRIMARY KEY ([PlayId])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260919125005_InitialCreate'
)
BEGIN
    CREATE TABLE [Users] (
        [UserId] int NOT NULL IDENTITY,
        [Active] int NOT NULL,
        [Role] int NOT NULL,
        [UserName] nvarchar(max) NULL,
        [FirstName] nvarchar(max) NULL,
        [Lastname] nvarchar(max) NULL,
        [ShipTo] nvarchar(max) NULL,
        [Number] nvarchar(max) NULL,
        [Street] nvarchar(max) NULL,
        [Ext] nvarchar(max) NULL,
        [City] nvarchar(max) NULL,
        [Zip] nvarchar(max) NULL,
        [Email] nvarchar(max) NULL,
        [Gender] nvarchar(max) NULL,
        [Password] nvarchar(max) NULL,
        [CreateDate] datetime2 NOT NULL,
        [DOB] nvarchar(max) NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY ([UserId])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260919125005_InitialCreate'
)
BEGIN
    CREATE TABLE [Videos] (
        [Id] int NOT NULL IDENTITY,
        [Link] nvarchar(max) NULL,
        [Title] nvarchar(max) NULL,
        [Rank] int NOT NULL,
        [AdminRank] int NOT NULL,
        [UserId] int NOT NULL,
        [PrimaryStatus] int NOT NULL,
        [PrivacyStatus] int NOT NULL,
        [Status] int NOT NULL,
        [AutoMute] int NOT NULL,
        [AutoPlay] int NOT NULL,
        CONSTRAINT [PK_Videos] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260919125005_InitialCreate'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260919125005_InitialCreate', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260920124100_AddPriceAndPrizeFields'
)
BEGIN
    ALTER TABLE [Plays] ADD [AwardedAdvertisementId] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260920124100_AddPriceAndPrizeFields'
)
BEGIN
    ALTER TABLE [Plays] ADD [PrizeAmount] decimal(18,2) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260920124100_AddPriceAndPrizeFields'
)
BEGIN
    ALTER TABLE [Advertisements] ADD [Price] decimal(18,2) NOT NULL DEFAULT 0.0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260920124100_AddPriceAndPrizeFields'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260920124100_AddPriceAndPrizeFields', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260928120147_AddGameCounter'
)
BEGIN
    CREATE TABLE [GameCounters] (
        [Id] int NOT NULL,
        [TotalPlays] bigint NOT NULL,
        CONSTRAINT [PK_GameCounters] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20260928120147_AddGameCounter'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260928120147_AddGameCounter', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122144301_AddChannelCategories'
)
BEGIN
    ALTER TABLE [Videos] ADD [CategoryId] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122144301_AddChannelCategories'
)
BEGIN
    CREATE TABLE [ChannelCategories] (
        [Id] int NOT NULL IDENTITY,
        [Name] nvarchar(60) NOT NULL,
        [Rank] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ChannelCategories] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122144301_AddChannelCategories'
)
BEGIN
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'IsActive', N'Name', N'Rank') AND [object_id] = OBJECT_ID(N'[ChannelCategories]'))
        SET IDENTITY_INSERT [ChannelCategories] ON;
    EXEC(N'INSERT INTO [ChannelCategories] ([Id], [IsActive], [Name], [Rank])
    VALUES (1, CAST(1 AS bit), N''Sports'', 1),
    (2, CAST(1 AS bit), N''Entertainment'', 2),
    (3, CAST(1 AS bit), N''Gaming'', 3),
    (4, CAST(1 AS bit), N''Music'', 4),
    (5, CAST(1 AS bit), N''Education'', 5),
    (6, CAST(1 AS bit), N''News'', 6),
    (7, CAST(1 AS bit), N''Other'', 7)');
    IF EXISTS (SELECT * FROM [sys].[identity_columns] WHERE [name] IN (N'Id', N'IsActive', N'Name', N'Rank') AND [object_id] = OBJECT_ID(N'[ChannelCategories]'))
        SET IDENTITY_INSERT [ChannelCategories] OFF;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122144301_AddChannelCategories'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261122144301_AddChannelCategories', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122150904_AddChatRoom'
)
BEGIN
    ALTER TABLE [Chats] ADD [RoomUserId] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122150904_AddChatRoom'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261122150904_AddChatRoom', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122152349_AddChatInvites'
)
BEGIN
    ALTER TABLE [Users] ADD [ChatInviteCode] nvarchar(64) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122152349_AddChatInvites'
)
BEGIN
    CREATE TABLE [ChatInvites] (
        [Id] int NOT NULL IDENTITY,
        [OwnerUserId] int NOT NULL,
        [InvitedUserId] int NOT NULL,
        [CreateDate] datetime2 NOT NULL,
        CONSTRAINT [PK_ChatInvites] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122152349_AddChatInvites'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ChatInvites_OwnerUserId_InvitedUserId] ON [ChatInvites] ([OwnerUserId], [InvitedUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261122152349_AddChatInvites'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261122152349_AddChatInvites', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123061742_AddVideoLiveOnly'
)
BEGIN
    ALTER TABLE [Videos] ADD [LiveOnly] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123061742_AddVideoLiveOnly'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261123061742_AddVideoLiveOnly', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123062504_DropVideoLiveOnly'
)
BEGIN
    DECLARE @var sysname;
    SELECT @var = [d].[name]
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[Videos]') AND [c].[name] = N'LiveOnly');
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [Videos] DROP CONSTRAINT [' + @var + '];');
    ALTER TABLE [Videos] DROP COLUMN [LiveOnly];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123062504_DropVideoLiveOnly'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261123062504_DropVideoLiveOnly', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123074237_AddAdVideoFileAndSpecsLink'
)
BEGIN
    ALTER TABLE [Advertisements] ADD [FullSpecsLink] nvarchar(max) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123074237_AddAdVideoFileAndSpecsLink'
)
BEGIN
    ALTER TABLE [Advertisements] ADD [VideoFile] nvarchar(max) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123074237_AddAdVideoFileAndSpecsLink'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261123074237_AddAdVideoFileAndSpecsLink', N'9.0.6');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123075649_AddAdClickCount'
)
BEGIN
    ALTER TABLE [Advertisements] ADD [ClickCount] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261123075649_AddAdClickCount'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261123075649_AddAdClickCount', N'9.0.6');
END;

COMMIT;
GO

