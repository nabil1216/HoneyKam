namespace DRAGINWIN.Infrustructure.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class assaa : DbMigration
    {
        public override void Up()
        {
            AddColumn("dbo.Users", "Number", c => c.String());
            AddColumn("dbo.Users", "Street", c => c.String());
            AddColumn("dbo.Users", "Ext", c => c.String());
            AddColumn("dbo.Users", "City", c => c.String());
            AddColumn("dbo.Users", "Zip", c => c.String());
        }
        
        public override void Down()
        {
            DropColumn("dbo.Users", "Zip");
            DropColumn("dbo.Users", "City");
            DropColumn("dbo.Users", "Ext");
            DropColumn("dbo.Users", "Street");
            DropColumn("dbo.Users", "Number");
        }
    }
}
