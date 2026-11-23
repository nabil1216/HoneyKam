using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DRAGINWIN.GATEWAY.Migrations
{
    /// <inheritdoc />
    public partial class AddChatInvites : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ChatInviteCode",
                table: "Users",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ChatInvites",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerUserId = table.Column<int>(type: "int", nullable: false),
                    InvitedUserId = table.Column<int>(type: "int", nullable: false),
                    CreateDate = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ChatInvites", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ChatInvites_OwnerUserId_InvitedUserId",
                table: "ChatInvites",
                columns: new[] { "OwnerUserId", "InvitedUserId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ChatInvites");

            migrationBuilder.DropColumn(
                name: "ChatInviteCode",
                table: "Users");
        }
    }
}
