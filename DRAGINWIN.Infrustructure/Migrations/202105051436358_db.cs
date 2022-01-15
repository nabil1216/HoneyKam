namespace DRAGINWIN.Infrustructure.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class db : DbMigration
    {
        public override void Up()
        {
            AddColumn("dbo.Videos", "AutoMute", c => c.Int(nullable: false));
            AddColumn("dbo.Videos", "AutoPlay", c => c.Int(nullable: false));
        }
        
        public override void Down()
        {
            DropColumn("dbo.Videos", "AutoPlay");
            DropColumn("dbo.Videos", "AutoMute");
        }
    }
}
