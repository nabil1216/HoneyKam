using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.GATEWAY;

namespace DRAGINWIN.MANAGERS
{
  public  class ChatManager
    {
        ChatGateway _chatGateway= new ChatGateway();
        public List<Chat> GetAllChat()
        {

            List<Chat> chats = _chatGateway.GetAllChat();

            return chats;
        }

    }
}
