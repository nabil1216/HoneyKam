using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;

namespace DRAGINWIN.Models
{
    public class ChatModel
    {
        public int ChatId { get; set; }
        public int UserId { get; set; }
        public string UserName { get; set; }
        public string ImageURL { get; set; }

        public int Email { get; set; }
        
        public string Message { get; set; }
        public DateTime CreateDate { get; set; }
    }
}