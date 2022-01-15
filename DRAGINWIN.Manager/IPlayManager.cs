using DRAGINWIN.Entity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DRAGINWIN.Manager
{
    public interface IPlayManager
    {
        List<Chat> GetAllChat();
        List<Play> GetAllPlay();
        bool InsertPlay(Play e);
        bool UpdatePlay(Play e);
        bool Insert(Chat e);
    }
}
