namespace DRAGINWIN.Infrustructure.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class updatedb : DbMigration
    {
        public override void Up()
        {
            AddColumn("dbo.Plays", "GiftStatus", c => c.Int(nullable: false));
            AddColumn("dbo.Users", "FirstName", c => c.String());
            AddColumn("dbo.Users", "Lastname", c => c.String());
            AddColumn("dbo.Users", "ShipTo", c => c.String());
            AddColumn("dbo.Videos", "Title", c => c.String());
            AddColumn("dbo.Videos", "Rank", c => c.Int(nullable: false));
            AddColumn("dbo.Videos", "PrivacyStatus", c => c.Int(nullable: false));
        }
        
        public override void Down()
        {
            DropColumn("dbo.Videos", "PrivacyStatus");
            DropColumn("dbo.Videos", "Rank");
            DropColumn("dbo.Videos", "Title");
            DropColumn("dbo.Users", "ShipTo");
            DropColumn("dbo.Users", "Lastname");
            DropColumn("dbo.Users", "FirstName");
            DropColumn("dbo.Plays", "GiftStatus");
        }
    }
}
