using DRAGINWIN.Entity;
using System;
using System.Collections.Generic;
using System.Text;

namespace DRAGINWIN.Manager
{
    public interface IUserManager
    {
        List<User> GetAllUser(); 
        bool Insert(User e);
        int Update(User e);
        User Login(User user);
        bool GetUniqueEmail(string AddressId);
        bool GetUniqueUsername(string AddressId);
        bool InsertDepartment(User kp);
        List<User> getAllDepartment();
         int VerifyEmail(string email);
        int UpdatePassword(User email);
    }
}
