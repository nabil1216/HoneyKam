using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.Service
{
    public class AdvertisementService: IAdvertisementManager
    {
        DbContext _context;
        public AdvertisementService(DbContext context)
        {
            _context = context;
        }

        public List<Advertisement> GetAllUser()
        {
            List<Advertisement> k = _context.Set<Advertisement>().ToList();
            return k;
        }

        public int Insert(Advertisement e)
        {
            if (_context.Set<Advertisement>().Add(e) == e)
            {
                _context.SaveChanges();
                return e.Id;
            }
            else
                return e.Id;
        }


        public bool Update(Advertisement e)
        {

            if (_context.Set<Advertisement>().Any(x => x.Id == e.Id))
            {
                _context.Set<Advertisement>().Attach(e);
                _context.Entry(e).State = EntityState.Modified;
                _context.SaveChanges();
                return true;
            }
            else
                return false;
        }


        public bool Delete(Advertisement e)
        {
            var KPIIndicator = _context.Set<Advertisement>().Where(i => i.Id == e.Id).SingleOrDefault();
            if (KPIIndicator != null)
            {
                _context.Set<Advertisement>().Remove(KPIIndicator);
                _context.SaveChanges();
            }
            return true;
        }
    }
}
