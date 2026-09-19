using DRAGINWIN.ENTITIES;
using Microsoft.EntityFrameworkCore;

namespace DRAGINWIN.GATEWAY
{
    public class DraginwinDbContext : DbContext
    {
        public DraginwinDbContext(DbContextOptions<DraginwinDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Chat> Chats { get; set; }
        public DbSet<Play> Plays { get; set; }
        public DbSet<Videos> Videos { get; set; }
        public DbSet<Advertisement> Advertisements { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>().HasKey(u => u.UserId);
            modelBuilder.Entity<Chat>().HasKey(c => c.ChatId);
            modelBuilder.Entity<Play>().HasKey(p => p.PlayId);
            modelBuilder.Entity<Videos>().HasKey(v => v.Id);
            modelBuilder.Entity<Advertisement>().HasKey(a => a.Id);
        }
    }
}
