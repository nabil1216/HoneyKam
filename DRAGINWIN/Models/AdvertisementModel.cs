using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Web;

namespace DRAGINWIN.Models
{
    public class AdvertisementModel
    {
        public int Id { get; set; }
        [Required]
        public int UserId { get; set; }
        [Required]
        public string Title { get; set; }

        [Display(Name = "Product Link")]
        [Required]
        public string ProductLink { get; set; }

        [Required]
        [Display(Name = "Video Link")]
        public string VideoLink { get; set; }

        [Required]
        [Display(Name = "Product Information")]
        public string ProductInfo { get; set; }

        [Required]
        [Display(Name = "Full Specification")]
        public string FullSpecification { get; set; }

        [Required]
        [Display(Name = "Image File")]
        public HttpPostedFileBase imageFile { get; set; }



    }
}