using System.ComponentModel.DataAnnotations;

namespace DRAGINWIN.WEB.Models
{
    public class PasswordResetVm
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; }

        public int ChangePassCode { get; set; }

        [Required]
        [DataType(DataType.Password)]
        public string NewPassword { get; set; }

        [DataType(DataType.Password)]
        [Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
        public string ConfirmPassword { get; set; }
    }
}
