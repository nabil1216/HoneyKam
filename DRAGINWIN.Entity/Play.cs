using System;
using System.Collections.Generic;
using System.Text;

namespace DRAGINWIN.Entity
{
    public class Play
    {
        public int PlayId { get; set; }

        public int UserId { get; set; }
        public int GiftStatus { get; set; }

        public string Status { get; set; }
        
        public DateTime CreateDate { get; set; }
    }
}
