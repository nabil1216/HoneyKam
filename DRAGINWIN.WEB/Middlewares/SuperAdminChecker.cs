using DRAGINWIN.WEB;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace DRAGINWIN.WEB.Middlewares
{
    public class SuperAdminChecker : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext filterContext)
        {
            var userLog = filterContext.HttpContext.Session.GetLoginUser();
            if (userLog == null || userLog.Role != 1)
            {
                filterContext.Result = new RedirectResult("/");
            }
            else
            {
                base.OnActionExecuting(filterContext);
            }
        }
    }
}
