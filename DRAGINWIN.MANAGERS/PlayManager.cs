using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
    public class PlayManager : Manager<Play>
    {
        public PlayManager(IRepository<Play> repository) : base(repository)
        {
        }
    }
}
