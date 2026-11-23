using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DRAGINWIN.GATEWAY.Migrations
{
    /// <inheritdoc />
    public partial class AddVideoLiveOnly : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "LiveOnly",
                table: "Videos",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LiveOnly",
                table: "Videos");
        }
    }
}
