using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;

namespace DRAGINWIN.GATEWAY
{
  public  class UserGateway : RepositoryBase
    {
        public async Task<List<User>> GetAllUserAsync()
        {
            string query = @"SELECT isnull(UserId,0) as UserId, 
                        isnull(UserName,'') as UserName, 
                        isnull(Email,'') as Email, 

isnull(Password,'') as Password,
						isnull(CreateDate,'') as CreateDate,

                        isnull(DOB,'') as DOB, 
						isnull(Gender,'') as Gender,
						isnull(FirstName,'') as FirstName,
						isnull(Lastname,'') as Lastname,

						isnull(Active,0) as Active,
                        isnull(Role,0) as Role

                           
                       
                        from tbl_UserInfo ";
            var chats = await GetEntities<User>(query);
            return chats.ToList();
        }

        public async Task<User> GetUserByEmailAsync(string email)
        {
            string query = @"SELECT isnull(UserId,0) as UserId, 
                        isnull(UserName,'') as UserName, 
                        isnull(Email,'') as Email, 

isnull(Password,'') as Password,
						isnull(CreateDate,'') as CreateDate,

                        isnull(DOB,'') as DOB, 
						isnull(Gender,'') as Gender,
						isnull(FirstName,'') as FirstName,
						isnull(Lastname,'') as Lastname,

						isnull(Active,0) as Active,
                        isnull(Role,0) as Role

                           
                       
                        from tbl_UserInfo
                        where Email = @Email";
            var user = await GetEntity<User>(query, new Dictionary<string, string>(){
                            {"Email", email}
                        });
            return user;
        }

        public async Task<User> GetUserByIdAsync(int UserId)
        {
            string query = @"SELECT isnull(UserId,0) as UserId, 
                        isnull(UserName,'') as UserName, 
                        isnull(Email,'') as Email, 

isnull(Password,'') as Password,
						isnull(CreateDate,'') as CreateDate,

                        isnull(DOB,'') as DOB, 
						isnull(Gender,'') as Gender,
						isnull(FirstName,'') as FirstName,
						isnull(Lastname,'') as Lastname,

						isnull(Active,0) as Active,
                        isnull(Role,0) as Role

                           
                       
                        from tbl_UserInfo
                        where UserId = @UserId";
            var user = await GetEntity<User>(query, new Dictionary<string, string>(){
                            {"UserId", UserId.ToString()}
                        });
            return user;
        }

        public async Task<int> InsertUserAsync(User user)
        {
            string query = @"INSERT INTO tbl_UserInfo (UserName, Email, Password, CreateDate, DOB, Gender, FirstName, Lastname, Active, Role)
                    VALUES (@UserName, @Email, @Password, GETDATE(), @DOB, @Gender, @FirstName, @Lastname, @Active, @Role); ";
            var rowAffected = await InsertAsync(query, new Dictionary<string, string>(){
                            {"UserName", user.UserName},
                            {"Email", user.Email},
                            {"Password", user.Password},
                            {"DOB", user.DOB},
                            {"Gender", user.Gender},
                            {"FirstName", user.FirstName},
                            {"Lastname", user.Lastname},
                            {"Active", user.Active.ToString()},
                            {"Role", user.Role.ToString()},
                        });
            return rowAffected;
        }

    }
}
