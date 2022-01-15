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
    public class VideoService : VideoManager
    {
        DbContext _context;

        public VideoService(DbContext context)
        {
            _context = context;
        }

        public List<Videos> GetAllUser()
        {
            List<Videos> k = _context.Set<Videos>().ToList();
            return k;
        }

        public bool Insert(Videos e)
        {
            if (_context.Set<Videos>().Add(e) == e)
            { 
                _context.SaveChanges();
                return true;
            }
            else
                return false;
        }


        public bool Update(Videos e)
        {

            if (_context.Set<Videos>().Any(x => x.Id == e.Id))
            {
                _context.Set<Videos>().Attach(e);
                _context.Entry(e).State = EntityState.Modified;
                _context.SaveChanges();
                return true;
            }
            else
                return false;
        }


        public bool Delete(Videos e)
        {
            var KPIIndicator = _context.Set<Videos>().Where(i => i.Id == e.Id).SingleOrDefault();
            if (KPIIndicator != null)
            {
                _context.Set<Videos>().Remove(KPIIndicator);
                _context.SaveChanges();
            }
            return true;
        }
    }
}
