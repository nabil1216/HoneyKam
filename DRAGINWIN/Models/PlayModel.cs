using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;

namespace DRAGINWIN.Models
{
    public class PlayModel
    {
        public int PlayId { get; set; }

        public int UserId { get; set; }
        public string UserName { get; set; }

        public string Status { get; set; }
        public DateTime CreateDate { get; set; }
    }
}