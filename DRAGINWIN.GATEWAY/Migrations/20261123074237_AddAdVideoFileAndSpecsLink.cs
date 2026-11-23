using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DRAGINWIN.GATEWAY.Migrations
{
    /// <inheritdoc />
    public partial class AddAdVideoFileAndSpecsLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FullSpecsLink",
                table: "Advertisements",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VideoFile",
                table: "Advertisements",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FullSpecsLink",
                table: "Advertisements");

            migrationBuilder.DropColumn(
                name: "VideoFile",
                table: "Advertisements");
        }
    }
}
