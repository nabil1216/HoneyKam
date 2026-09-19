using Microsoft.AspNetCore.Identity;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.ENTITIES.Interfaces;

namespace DRAGINWIN.MANAGERS
{
    public class UserManager : Manager<User>
    {
        private readonly PasswordHasher<User> _passwordHasher = new PasswordHasher<User>();

        public UserManager(IRepository<User> repository) : base(repository)
        {
        }

        public User GetUserByEmail(string email)
        {
            return GetFirstOrDefault(u => u.Email == email);
        }

        public User GetUserById(int userId)
        {
            return GetFirstOrDefault(u => u.UserId == userId);
        }

        public User GetUserByUserName(string userName)
        {
            return GetFirstOrDefault(u => u.UserName == userName);
        }

        public User Register(User user)
        {
            if (GetUserByEmail(user.Email) != null)
                throw new System.ArgumentException("Email Exist!!!");

            user.Password = _passwordHasher.HashPassword(user, user.Password);

            if (!Add(user))
                throw new System.ArgumentException("Server Error!!!");

            return GetUserByEmail(user.Email);
        }

        public bool VerifyPassword(User user, string providedPassword)
        {
            var result = _passwordHasher.VerifyHashedPassword(user, user.Password, providedPassword);
            return result == PasswordVerificationResult.Success || result == PasswordVerificationResult.SuccessRehashNeeded;
        }

        public bool IsUsernameTaken(string userName)
        {
            return GetUserByUserName(userName) != null;
        }

        public bool UpdatePassword(int userId, string newPassword)
        {
            var user = GetUserById(userId);
            if (user == null)
                return false;

            user.Password = _passwordHasher.HashPassword(user, newPassword);
            return Update(user);
        }
    }
}
