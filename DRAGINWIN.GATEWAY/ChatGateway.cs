using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;

namespace DRAGINWIN.GATEWAY
{
   public class ChatGateway : RepositoryBase
    {
        public async Task<List<Chat>> GetAllChatAsync()
        {
            var query = @"SELECT isnull(ChatId,0) as ChatId, 
                              isnull(UserId,0) as UserId, 
                              isnull(Message,'') as Message, 



            isnull(CreateDate,'') as CreateDate

                              from chats ";
            var chats = await GetEntities<Chat>(query);
            return chats.ToList();
        }

        public async Task InsertChatAsync(Chat chat)
        {
            var query = @"INSERT INTO [dbo].[Chats]
                               ([UserId]
                               ,[Message]
                               ,[CreateDate])
                         VALUES
                               (@UserId
                               ,@Message
                               ,GETDATE())";
            var resp = await InsertAsync(query, new Dictionary<string, string>()
            {
                { "UserId", chat.UserId.ToString() },
                { "Message", chat.Message }
            });
        }
    }
}
