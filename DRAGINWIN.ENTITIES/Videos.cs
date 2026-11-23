using System.ComponentModel.DataAnnotations.Schema;

namespace DRAGINWIN.ENTITIES
{
  public  class Videos
    {
        public int Id { get; set; }

        /// <summary>
        /// Admin can set 1st video.... then Link== "Admin" and userID = videoID
        /// </summary>
        public string Link { get; set; }
        public string Title { get; set; }
        public int Rank { get; set; }

        public int AdminRank { get; set; }



        public int UserId { get; set; }

        /// <summary>
        /// Not a real column - populated by joining against Users when needed.
        /// </summary>
        [NotMapped]
        public string UserName { get; set; }

        /// <summary>
        /// 1st video of user
        /// </summary>
        public int PrimaryStatus { get; set; }
        /// <summary>
        /// Video show=1 or not  show = 0
        /// </summary>
        public int PrivacyStatus { get; set; }


        /// <summary>
        /// it means twitchvideo= 0 or youtube video = 1
        /// </summary>
        public int Status { get; set; }


        /// <summary>
        /// ChannelCategory.Id this channel is filed under; 0 = not set (shown as "Other").
        /// </summary>
        public int CategoryId { get; set; }

        /// <summary>Not a column: set on a MAIN channel whose live stream has finished (it is no longer live, so it stops being the default).</summary>
        [NotMapped]
        public bool Ended { get; set; }

        public int AutoMute { get; set; }
        public int AutoPlay { get; set; }
    }
}
