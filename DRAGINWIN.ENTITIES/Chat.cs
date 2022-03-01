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
        public DateTime CreateDate { get; set; }
    }
}
