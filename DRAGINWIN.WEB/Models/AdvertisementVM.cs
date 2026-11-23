using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace DRAGINWIN.WEB.Models
{
    // The ad entry form (ClientApp/advertise-form). Limits follow the client's entry spec:
    // 1 title (max chars), 2 picture (auto-cropped to 4:3 and compressed), 3 designated website, 4 video (link or
    // upload, max size), 5 description (max chars), 6 "Full Specs" affiliate link.
    public class AdvertisementVM
    {
        public const int TitleMax = 60;
        public const int DescriptionMax = 500;
        public const long ImageMaxBytes = 15L * 1024 * 1024;
        public const long VideoMaxBytes = 50L * 1024 * 1024;

        public int Id { get; set; }
        public int UserId { get; set; }

        [Required(ErrorMessage = "Enter a product title.")]
        [StringLength(TitleMax, ErrorMessage = "Title can be at most 60 characters.")]
        public string Title { get; set; }

        [Display(Name = "Designated Website")]
        [Required(ErrorMessage = "Enter the website, e.g. casio.com/camera810.")]
        public string ProductLink { get; set; }

        // Either a link (YouTube etc.) or an uploaded file - checked in the controller.
        [Display(Name = "Video Link")]
        public string VideoLink { get; set; }
        public IFormFile VideoUpload { get; set; }

        [Required(ErrorMessage = "Enter a description.")]
        [StringLength(DescriptionMax, ErrorMessage = "Description can be at most 500 characters.")]
        [Display(Name = "Description")]
        public string ProductInfo { get; set; }

        [Display(Name = "Full Specs Link")]
        [Required(ErrorMessage = "Enter the Full Specs link.")]
        public string FullSpecsLink { get; set; }

        [Display(Name = "Full Specification")]
        public string FullSpecification { get; set; }

        [Required]
        [Range(0.01, 100000, ErrorMessage = "Enter a price greater than 0.")]
        [Display(Name = "Price (USD)")]
        public decimal Price { get; set; }

        // Required only when creating a new ad (Id == 0) - enforced in AdvertiseController.
        [Display(Name = "Image File")]
        public IFormFile ImageLoFile { get; set; }
        public string ImageFile { get; set; }
    }
}
