using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.ENTITIES
{
    public class User
    {
        public int UserId { get; set; }
        public int Active { get; set; }
        public int Role { get; set; }

        public string UserName { get; set; }
        public string FirstName { get; set; }
        public string Lastname { get; set; }
        public string ShipTo { get; set; }
        public string Number { get; set; }
        public string Street { get; set; }
        public string Ext { get; set; }
        public string City { get; set; }
        public string Zip { get; set; }


        public string Email { get; set; }
        public string Gender { get; set; }

        public string Password { get; set; }
        public DateTime CreateDate { get; set; }
        public string DOB { get; set; }

        [NotMapped] public string file { get; set; }


    }

}
