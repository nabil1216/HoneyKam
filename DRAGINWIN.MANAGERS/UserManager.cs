using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;

namespace DRAGINWIN.MANAGERS
{
  public  class UserManager
    {
        public List<User> GetAllChat()
        {

            List<User> chats = _chatGateway.GetAllChat();

            return chats;
        }
    }
}
