using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.ENTITIES
{
  public  class Play
    {
        public int PlayId { get; set; }

        public int UserId { get; set; }
        public GiftStatus GiftStatus { get; set; }

        public string Status { get; set; }

        public decimal? PrizeAmount { get; set; }
        public int? AwardedAdvertisementId { get; set; }

        public DateTime CreateDate { get; set; }
    }
}
