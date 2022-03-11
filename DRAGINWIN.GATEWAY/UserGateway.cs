using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using DRAGINWIN.ENTITIES;

namespace DRAGINWIN.GATEWAY
{
  public  class UserGateway :ConnectionGateway
    {
        public List<User> GetAllUser()
        {
            try
            {
                Query = @"SELECT isnull(UserId,0) as UserId, 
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

                Command.CommandText = Query;
                Command.Parameters.Clear();
                Connection.Open();
                Reader = Command.ExecuteReader();
                User user = null;

                List<User> users = new List<User>();
                while (Reader.Read())
                {
                    user = new User()
                    {
                        UserId = (int)Reader["UserId"],
                        UserName = Reader["UserName"].ToString(),
                        DOB = Reader["DOB"].ToString(),
                        Gender = Reader["Gender"].ToString(),
                        FirstName = Reader["FirstName"].ToString(),
                        Lastname = Reader["Lastname"].ToString(),
                       
                        Email = Reader["Email"].ToString(),
                       
                        Password = Reader["Password"].ToString(),
                        Role = (int)Reader["Role"],
                        Active =  (int)Reader ["Active"],

                        CreateDate = Convert.ToDateTime(Reader["CreateDate"])



                    };

                    users.Add(user);
                }
                Reader.Close();
                return users;

            }
            finally
            {
                if (Connection != null && Connection.State != ConnectionState.Closed)
                {
                    Connection.Close();
                }
            }
        }
    }
}
