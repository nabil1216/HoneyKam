using DRAGINWIN.Entity;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.Infrustructure
{
    public class DaginwinDbContext: DbContext
    {
        public DaginwinDbContext():base("DaginwinDbContext")
        {
            //Database.SetInitializer<DaginwinDbContext>(new DropCreateDatabaseIfModelChanges<DaginwinDbContext>());
            //Database.SetInitializer<DaginwinDbContext>(new DropCreateDatabaseIfModelChanges<DaginwinDbContext>());
        }
        public DbSet<User> Users { get; set; }
        public DbSet<Chat> Chats { get; set; }
        public DbSet<Play> Plays { get; set; }

        public DbSet<Videos> Videos { get; set; }

        public DbSet<Advertisement> Advertisements { get; set; }





    }

}
