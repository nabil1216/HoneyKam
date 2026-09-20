using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DRAGINWIN.GATEWAY.Migrations
{
    /// <inheritdoc />
    public partial class AddPriceAndPrizeFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AwardedAdvertisementId",
                table: "Plays",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "PrizeAmount",
                table: "Plays",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Price",
                table: "Advertisements",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AwardedAdvertisementId",
                table: "Plays");

            migrationBuilder.DropColumn(
                name: "PrizeAmount",
                table: "Plays");

            migrationBuilder.DropColumn(
                name: "Price",
                table: "Advertisements");
        }
    }
}
