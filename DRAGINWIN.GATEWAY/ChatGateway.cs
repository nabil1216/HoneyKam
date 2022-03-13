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
          //  try
          //  {
          //      Query = @"SELECT isnull(ChatId,0) as ChatId, 
          //                  isnull(UserId,0) as UserId, 
          //                  isnull(Message,'') as Message, 
                           

                            
						    //isnull(CreateDate,'') as CreateDate
                       
          //                  from chats ";

          //      Command.CommandText = Query;
          //      Command.Parameters.Clear();
          //      Connection.Open();
          //      Reader = Command.ExecuteReader();
          //      Chat chat = null;

          //      List<Chat> chats = new List<Chat>();
          //      while (Reader.Read())
          //      {
          //          chat = new Chat()
          //          {
          //              ChatId = (int)Reader["ChatId"],
          //              UserId = (int)Reader["UserId"],
          //              Message = Reader["Message"].ToString(),
                      
          //              CreateDate = Convert.ToDateTime(Reader["CreateDate"]),



          //          };

          //          chats.Add(chat);
          //      }
          //      Reader.Close();
          //      return chats;

          //  }
          //  finally
          //  {
          //      if (Connection != null && Connection.State != ConnectionState.Closed)
          //      {
          //          Connection.Close();
          //      }
          //  }
        }
    }
}
