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
        public DbSet<GameCounter> GameCounters { get; set; }
        public DbSet<ChannelCategory> ChannelCategories { get; set; }
        public DbSet<ChatInvite> ChatInvites { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<User>().HasKey(u => u.UserId);
            modelBuilder.Entity<Chat>().HasKey(c => c.ChatId);
            modelBuilder.Entity<Play>().HasKey(p => p.PlayId);
            modelBuilder.Entity<Videos>().HasKey(v => v.Id);
            modelBuilder.Entity<Advertisement>().HasKey(a => a.Id);
            modelBuilder.Entity<Advertisement>().Property(a => a.Price).HasPrecision(18, 2);
            modelBuilder.Entity<Play>().Property(p => p.PrizeAmount).HasPrecision(18, 2);
            modelBuilder.Entity<GameCounter>().HasKey(g => g.Id);
            modelBuilder.Entity<GameCounter>().Property(g => g.Id).ValueGeneratedNever();
            modelBuilder.Entity<ChatInvite>().HasKey(i => i.Id);
            modelBuilder.Entity<ChatInvite>().HasIndex(i => new { i.OwnerUserId, i.InvitedUserId }).IsUnique();
            modelBuilder.Entity<User>().Property(u => u.ChatInviteCode).HasMaxLength(64);
            modelBuilder.Entity<ChannelCategory>().HasKey(c => c.Id);
            modelBuilder.Entity<ChannelCategory>().Property(c => c.Name).HasMaxLength(60).IsRequired();
            modelBuilder.Entity<ChannelCategory>().HasData(
                new ChannelCategory { Id = 1, Name = "Sports", Rank = 1, IsActive = true },
                new ChannelCategory { Id = 2, Name = "Entertainment", Rank = 2, IsActive = true },
                new ChannelCategory { Id = 3, Name = "Gaming", Rank = 3, IsActive = true },
                new ChannelCategory { Id = 4, Name = "Music", Rank = 4, IsActive = true },
                new ChannelCategory { Id = 5, Name = "Education", Rank = 5, IsActive = true },
                new ChannelCategory { Id = 6, Name = "News", Rank = 6, IsActive = true },
                new ChannelCategory { Id = 7, Name = "Other", Rank = 7, IsActive = true });
        }
    }
}
