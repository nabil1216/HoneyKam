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
    public class PlayService : IPlayManager
    {
        DbContext _context;

        public PlayService(DbContext context)
        {
            _context = context;
        }

        public List<Chat> GetAllChat()
        {
            List<Chat> k = _context.Set<Chat>().ToList();
            return k;
        }

        public List<Play> GetAllPlay()
        {
            List<Play> k = _context.Set<Play>().ToList();
            return k;
        }


        public bool InsertPlay(Play e)
        {
            if (_context.Set<Play>().Add(e) == e)
            {
                _context.SaveChanges();
                return true;
            }
            else
                return false;
        }


        public bool UpdatePlay(Play e)
        {

            _context.Set<Play>().Attach(e);
        _context.Entry(e).State = EntityState.Modified;
            _context.SaveChanges();

            return true;

}


        public bool Insert(Chat e)
        { 
            e.CreateDate = DateTime.Now;
           
            if (_context.Set<Chat>().Add(e) == e)
            {
                _context.SaveChanges();
                return true;
            }
            else
                return false;
        }
    }
}
