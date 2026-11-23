using System.ComponentModel.DataAnnotations.Schema;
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
        // Uploaded commercial (alternative to VideoLink) - file name under /Uploads/Advertisement/
        public string VideoFile { get; set; }
        // "Full Specs" link: the advertiser's affiliate / blog page, opens in a new tab
        public string FullSpecsLink { get; set; }
        public decimal Price { get; set; }
        // How many times a visitor (not the advertiser) opened this ad's page
        public int ClickCount { get; set; }

        [NotMapped]
        public IFormFile ImageLogFile { get; set; }
    }
}
