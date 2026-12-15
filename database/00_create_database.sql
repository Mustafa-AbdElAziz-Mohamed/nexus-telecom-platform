/*
  00_create_database.sql
  Creates the Nexus database. Run against the master database.
  {{DB}} is replaced by the API bootstrapper with the configured database name
  (default NexusTelecom). If you run this file by hand, replace {{DB}} yourself.
*/
IF DB_ID(N'{{DB}}') IS NULL
BEGIN
    CREATE DATABASE [{{DB}}];
END
GO

-- Simple recovery keeps the transaction log small while bulk loading demo data.
ALTER DATABASE [{{DB}}] SET RECOVERY SIMPLE;
GO
