using System;
using System.Collections.Generic;
using System.Text;

namespace DRAGINWIN.Entity
{
    public class Chat
    {
        public int ChatId { get; set; } 
        public int UserId { get; set; }
        public string Message { get; set; } 
        public DateTime CreateDate { get; set; }
    }
}
