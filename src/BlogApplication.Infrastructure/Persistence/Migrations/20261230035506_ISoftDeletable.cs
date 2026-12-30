using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BlogApplication.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ISoftDeletable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "analytics");

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "UserFollows",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "UserFollows",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "PostLikes",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "PostLikes",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedAt",
                table: "CommentLikes",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "CommentLikes",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "daily_actor_rollups",
                schema: "analytics",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DateUtc = table.Column<DateOnly>(type: "date", nullable: false),
                    ActorId = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    EventType = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    EventCount = table.Column<int>(type: "int", nullable: false),
                    ComputedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_daily_actor_rollups", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "daily_entity_rollups",
                schema: "analytics",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DateUtc = table.Column<DateOnly>(type: "date", nullable: false),
                    EntityId = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    EventType = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    EventCount = table.Column<int>(type: "int", nullable: false),
                    UniqueActors = table.Column<int>(type: "int", nullable: false),
                    ComputedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_daily_entity_rollups", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "daily_event_rollups",
                schema: "analytics",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DateUtc = table.Column<DateOnly>(type: "date", nullable: false),
                    EventType = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    EventCount = table.Column<int>(type: "int", nullable: false),
                    UniqueActors = table.Column<int>(type: "int", nullable: false),
                    ComputedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_daily_event_rollups", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "period_event_rollups",
                schema: "analytics",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Granularity = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    PeriodStartUtc = table.Column<DateOnly>(type: "date", nullable: false),
                    PeriodEndUtc = table.Column<DateOnly>(type: "date", nullable: false),
                    EventType = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    EventCount = table.Column<int>(type: "int", nullable: false),
                    UniqueActors = table.Column<int>(type: "int", nullable: false),
                    ComputedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_period_event_rollups", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "raw_events",
                schema: "analytics",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EventId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    EventType = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    OccurredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IngestedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ActorId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    EntityType = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    EntityId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    SchemaVersion = table.Column<int>(type: "int", nullable: false),
                    PropertiesJson = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_raw_events", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "UX_daily_actor_rollups_date_actor_event",
                schema: "analytics",
                table: "daily_actor_rollups",
                columns: new[] { "DateUtc", "ActorId", "EventType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UX_daily_entity_rollups_date_entity_event",
                schema: "analytics",
                table: "daily_entity_rollups",
                columns: new[] { "DateUtc", "EntityId", "EventType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_daily_event_rollups_DateUtc_EventType",
                schema: "analytics",
                table: "daily_event_rollups",
                columns: new[] { "DateUtc", "EventType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_period_event_rollups_Granularity_PeriodStartUtc_EventType",
                schema: "analytics",
                table: "period_event_rollups",
                columns: new[] { "Granularity", "PeriodStartUtc", "EventType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_raw_events_EventId",
                schema: "analytics",
                table: "raw_events",
                column: "EventId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_raw_events_OccurredAtUtc",
                schema: "analytics",
                table: "raw_events",
                column: "OccurredAtUtc");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "daily_actor_rollups",
                schema: "analytics");

            migrationBuilder.DropTable(
                name: "daily_entity_rollups",
                schema: "analytics");

            migrationBuilder.DropTable(
                name: "daily_event_rollups",
                schema: "analytics");

            migrationBuilder.DropTable(
                name: "period_event_rollups",
                schema: "analytics");

            migrationBuilder.DropTable(
                name: "raw_events",
                schema: "analytics");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "UserFollows");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "UserFollows");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "PostLikes");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "PostLikes");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                table: "CommentLikes");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "CommentLikes");
        }
    }
}
