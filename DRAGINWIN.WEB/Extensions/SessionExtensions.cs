using DRAGINWIN.ENTITIES;
using Microsoft.AspNetCore.Http;
using Newtonsoft.Json;

namespace DRAGINWIN.WEB
{
    public static class SessionExtensions
    {
        public static User GetLoginUser(this ISession session)
        {
            var json = session.GetString("LoginCred");
            return json == null ? null : JsonConvert.DeserializeObject<User>(json);
        }
    }
}
