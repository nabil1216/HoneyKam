using DRAGINWIN.Entity;
using System;
using System.Collections.Generic;
using System.Text;

namespace DRAGINWIN.Manager
{
    public interface IAdvertisementManager
    {
        List<Advertisement> GetAllUser();
        int Insert(Advertisement e);
        bool Update(Advertisement e);
        bool Delete(Advertisement e);
    }
}
