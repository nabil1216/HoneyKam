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

        public async Task<List<User>> GetAllUser()
        {

            var chats = await _userGateway.GetAllUserAsync();

            return chats;
        }

        public async Task<List<User>> GetAll()
        {
            var users = await _userGateway.GetAllUserAsync();

            return users;
        }
        public async Task<User> GetUserByEmail(string email)
        {
            var user = await _userGateway.GetUserByEmailAsync(email);

            return user;
        }
        public async Task<User> GetUserByIdAsync(int userId)
        {
            var user = await _userGateway.GetUserByIdAsync(userId);

            return user;
        }

        public async Task<User> UserRegistration(User user)
        {
            var existingEmail = await _userGateway.GetUserByEmailAsync(user.Email);
            if (existingEmail != null)
                throw new ArgumentException("Email Exist!!!");
            var inserted = await _userGateway.InsertUserAsync(user);
            if(inserted != 1)
                throw new ArgumentException("Server Error!!!");

            return await _userGateway.GetUserByEmailAsync(user.Email);
        }

    }
}
