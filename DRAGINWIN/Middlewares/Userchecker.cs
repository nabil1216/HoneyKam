using Microsoft.Ajax.Utilities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;
using System.Web.Routing;

namespace DRAGINWIN.Middlewares
{
    public class Userchecker : ActionFilterAttribute
    {
      
        public override void OnActionExecuting(ActionExecutingContext filterContext)
        { 
            
            if (HttpContext.Current.Session["UserId"] == null)
            {
                filterContext.Controller.TempData["FlashMessage"] = "Log in first to access";
                filterContext.Result = new RedirectToRouteResult(new RouteValueDictionary(new { controller = "NicoHome", action = "Play" }));

            }
            else  
            {
                base.OnActionExecuting(filterContext);
            }
           
        }

    }
}