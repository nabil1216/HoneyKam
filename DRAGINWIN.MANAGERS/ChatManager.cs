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
        public async Task<List<Chat>> GetAllChatAsync()
        {

            List<Chat> chats = await _chatGateway.GetAllChatAsync();

            return chats;
        }
        public async Task InsertChatAsync(Chat chat)
        {
            await _chatGateway.InsertChatAsync(chat);
        }


    }
}
