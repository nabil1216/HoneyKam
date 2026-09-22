using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace DRAGINWIN.WEB.Models
{
    public class AdvertisementVM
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
        [Range(0.01, 100000, ErrorMessage = "Enter a price greater than 0.")]
        [Display(Name = "Price (USD)")]
        public decimal Price { get; set; }

        // Required only when creating a new ad (Id == 0) - enforced in
        // AdvertiseController rather than here, so editing an existing ad
        // doesn't force re-uploading its image every time.
        [Display(Name = "Image File")]
        public IFormFile ImageLoFile { get; set; }
        public string ImageFile { get; set; }
    }
}
