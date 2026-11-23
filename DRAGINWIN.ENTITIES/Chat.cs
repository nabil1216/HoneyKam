using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.ENTITIES
{
  public  class Chat
    {
        public int ChatId { get; set; }
        public int UserId { get; set; }
        public string Message { get; set; }
        /// <summary>
        /// 0 = the site-wide chat on the home page; otherwise the UserId whose profile this message
        /// was posted in (each public profile has its own chat room).
        /// </summary>
        public int RoomUserId { get; set; }
        public DateTime CreateDate { get; set; }
    }
}
