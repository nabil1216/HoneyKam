using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.GATEWAY;

namespace DRAGINWIN.MANAGERS
{
  public  class UserManager
    {
        UserGateway _userGateway = new UserGateway();

        public List<User> GetAllUser()
        {

            List<User> chats = _userGateway.GetAllUserAsync().GetAwaiter().GetResult();

            return chats;
        }

        public List<User> GetAll()
        {
            List<User> users = _userGateway.GetAllUserAsync().GetAwaiter().GetResult();

            return users;
        }
        public User GetUserByEmail(string email)
        {
            var user = _userGateway.GetUserByEmailAsync(email).GetAwaiter().GetResult();

            return user;
        }
        public User GetUserByIdAsync(int userId)
        {
            var user = _userGateway.GetUserByIdAsync(userId).GetAwaiter().GetResult();

            return user;
        }

    }
}
