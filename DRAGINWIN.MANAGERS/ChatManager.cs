using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
    public class ChatManager : Manager<Chat>
    {
        public ChatManager(IRepository<Chat> repository) : base(repository)
        {
        }
    }
}
