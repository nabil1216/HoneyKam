using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;
using System.Web.Routing;

namespace DRAGINWIN
{
    public class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            routes.IgnoreRoute("{resource}.axd/{*pathInfo}");


            // routes.MapMvcAttributeRoutes();
                    routes.MapRoute(
        name: "Instructions",
        url: "Instructions",
        new { controller = "NicoAccount", action = "Instructions", id = UrlParameter.Optional }
        );

            routes.MapRoute(
     name: "Privacy",
     url: "Privacy",
     new { controller = "NicoAccount", action = "Privacy", id = UrlParameter.Optional }
     );

            routes.MapRoute(
   name: "Advertise",
   url: "Advertise",
   new { controller = "NicoUser", action = "Advertisement", id = UrlParameter.Optional }
   );


            routes.MapRoute(
name: "Help",
url: "Help",
new { controller = "NicoAccount", action = "Help", id = UrlParameter.Optional }
);

            routes.MapRoute(
     name: "Terms",
     url: "Terms",
     new { controller = "NicoAccount", action = "Terms", id = UrlParameter.Optional }
     );

            routes.MapRoute(
              name: "UserProfile",
              url: "{username}",
              new { controller = "NicoUser", action = "Profile"}
              );

           


            routes.MapRoute(
        name: "ChannelProfile",
        url: "Channel/{username}",
        new { controller = "Channel", action = "Profile", id = UrlParameter.Optional }
        );

                    routes.MapRoute(
         name: "OtherProfile",
         url: "Profile/{username}",
         new { controller = "NicoUser", action = "OtherProfile", id = UrlParameter.Optional }
         );

            //            routes.MapRoute(
            //name: "Instructions",
            //url: "Instructions",
            //new { controller = "NicoAccount", action = "Instructions", id = UrlParameter.Optional }
            //);https://www.draginwin.com/Home/PlayRotate




                    routes.MapRoute(
        name: "PasswordResetter",
        url: "Account/PasswordResetter",
        defaults: new { controller = "NicoAccount", action = "PasswordResetter", id = UrlParameter.Optional }
        );


            routes.MapRoute(
    name: "PlayRotate",
    url: "Home/PlayRotate",
    defaults: new { controller = "NicoHome", action = "PlayRotate", id = UrlParameter.Optional }
);

            routes.MapRoute(
         name: "Default",
         url: "{controller}/{action}/{id}",
         defaults: new { controller = "NicoHome", action = "Play", id = UrlParameter.Optional }
     );

         



        }
    }
}
