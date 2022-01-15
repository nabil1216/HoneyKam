using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Web;

namespace DRAGINWIN.Models
{
    public class UserModel
    {
        
        public int UserId { get; set; }
        public string UserName { get; set; }

        [Required]
        public string Email { get; set; }
        [Required]

        public string Password { get; set; }
        public string NewPassword { get; set; }
        public string ConfirmPassword { get; set; }

        
        public int ChangePassCode { get; set; }

        public DateTime CreateDate { get; set; }





    }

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

        public string RetypePassword { get; set; }

        public string Gender { get; set; }
        public string DOB { get; set; }

        [Display(Name = "Remember me?")]
        public bool RememberMe { get; set; }
    }

}