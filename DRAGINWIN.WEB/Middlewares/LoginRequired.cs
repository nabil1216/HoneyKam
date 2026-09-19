using DRAGINWIN.WEB;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace DRAGINWIN.WEB.Middlewares
{
    public class LoginRequired : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext filterContext)
        {
            var userLog = filterContext.HttpContext.Session.GetLoginUser();

            if (userLog == null)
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
