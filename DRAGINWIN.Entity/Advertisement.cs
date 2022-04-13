using System;
using System.Collections.Generic;
using System.Text;

namespace DRAGINWIN.Entity
{
    public class Advertisement
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string Title { get; set; }
        public string ProductLink { get; set; }
        public string VideoLink { get; set; }
        public string ProductInfo { get; set; }
        public string FullSpecification { get; set; }
        public string ImageLogFile { get; set; }
        //public HttpPostedFileBase imageFile { get; set; }
    }
}
