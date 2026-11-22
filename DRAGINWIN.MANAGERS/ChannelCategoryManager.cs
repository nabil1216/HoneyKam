using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
    public class ChannelCategoryManager : Manager<ChannelCategory>
    {
        public ChannelCategoryManager(IRepository<ChannelCategory> repository) : base(repository)
        {
        }
    }
}
