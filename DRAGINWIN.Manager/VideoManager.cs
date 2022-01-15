using DRAGINWIN.Entity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.Manager
{
   public interface VideoManager
    {
        List<Videos> GetAllUser();
        bool Insert(Videos e);
        bool Update(Videos e);
        bool Delete(Videos e);
    }
}
