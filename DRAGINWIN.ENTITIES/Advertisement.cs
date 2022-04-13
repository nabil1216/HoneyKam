using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace DRAGINWIN.ENTITIES
{
  public  class Advertisement
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string Title { get; set; }
        public string ProductLink { get; set; }
        public string VideoLink { get; set; }
        public string ProductInfo { get; set; }
        public string FullSpecification { get; set; }
        public string ImageFile { get; set; }
        public IFormFile ImageLogFile { get; set; }
    }
}
