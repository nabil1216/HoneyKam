namespace DRAGINWIN.Infrustructure.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class DOBUpdates1 : DbMigration
    {
        public override void Up()
        {
            AlterColumn("dbo.Users", "DOB", c => c.String());
        }
        
        public override void Down()
        {
            AlterColumn("dbo.Users", "DOB", c => c.DateTime(nullable: false));
        }
    }
}
