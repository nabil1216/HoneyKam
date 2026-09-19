using System.ComponentModel.DataAnnotations;

namespace DRAGINWIN.WEB.Models
{
    public class RegistrationViewModel
    {
        [Required]
        [Display(Name = "Name")]
        public string UserName { get; set; }

        public string FirstName { get; set; }
        public string Lastname { get; set; }
        public string ShipTo { get; set; }
        public string Number { get; set; }
        public string Street { get; set; }
        public string Ext { get; set; }
        public string City { get; set; }
        public string Zip { get; set; }

        [Required]
        [Display(Name = "Email")]
        [EmailAddress]
        public string Email { get; set; }

        [Required]
        [DataType(DataType.Password)]
        [Display(Name = "Password")]
        public string Password { get; set; }

        [Display(Name = "Retype Password")]
        [Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
        public string RetypePassword { get; set; }

        public string Gender { get; set; }
        public string DOB { get; set; }
    }
}
