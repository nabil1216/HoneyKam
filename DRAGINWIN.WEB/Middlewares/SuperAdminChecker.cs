using DRAGINWIN.ENTITIES;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Newtonsoft.Json;

namespace DRAGINWIN.WEB.Middlewares
{
    public class SuperAdminChecker : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext filterContext)
        {
            User userLog = new User();
            if (filterContext.HttpContext.Session.GetString("LoginCred") != null)
            {
                userLog = JsonConvert.DeserializeObject<User>(filterContext.HttpContext.Session.GetString("LoginCred"));
            }
            else
            {
                userLog = null;
            }
            if (userLog == null)
            {
                filterContext.Result = new RedirectToRouteResult(new RouteValueDictionary(new { controller = "Login", action = "Login" }));
            }
            else
            {
                if(userLog.Role == 1 )
                {
                    base.OnActionExecuting(filterContext);
                }
                else
                {
                    filterContext.Result = new RedirectToRouteResult(new RouteValueDictionary(new { controller = "Login", action = "Login" }));
                }

            }
        }    
    }
}
