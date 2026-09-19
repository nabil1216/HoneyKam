using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
    public class VideoManager : Manager<Videos>
    {
        public VideoManager(IRepository<Videos> repository) : base(repository)
        {
        }
    }
}
