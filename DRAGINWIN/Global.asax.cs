using AutoMapper;
using DRAGINWIN.Entity;
using DRAGINWIN.Infrustructure;
using DRAGINWIN.Manager;
using DRAGINWIN.Models;
using DRAGINWIN.Service;
using Microsoft.Practices.Unity;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Linq;
using System.Web;
using System.Web.Mvc;
using System.Web.Optimization;
using System.Web.Routing;
using Unity;
using Unity.Mvc4;

namespace DRAGINWIN
{
    public class MvcApplication : System.Web.HttpApplication
    {
        protected void Application_Start()
        {
            AreaRegistration.RegisterAllAreas();
            FilterConfig.RegisterGlobalFilters(GlobalFilters.Filters);
            RouteConfig.RegisterRoutes(RouteTable.Routes);
            BundleConfig.RegisterBundles(BundleTable.Bundles);


            // Unity Container
            IUnityContainer container = new UnityContainer();

            container.RegisterType<IUserManager, UserService>();
            container.RegisterType<IPlayManager, PlayService>();
            container.RegisterType<VideoManager, VideoService>();
            container.RegisterType<IAdvertisementManager, AdvertisementService>();

            container.RegisterType<DbContext, DaginwinDbContext>();

            DependencyResolver.SetResolver(new UnityDependencyResolver(container));

            Mapper.Initialize(conf =>
            {
                conf.CreateMap<RegistrationViewModel, User>();
                conf.CreateMap<User, RegistrationViewModel>();

                conf.CreateMap<UserModel, User>();
                conf.CreateMap<User, UserModel>();

                conf.CreateMap<ChatModel, Chat>();
                conf.CreateMap<Chat, ChatModel>();

                //conf.CreateMap<VideosModel, Videos>();
                //conf.CreateMap<Videos, VideosModel>();

                conf.CreateMap<AdvertisementModel, Advertisement>();
                conf.CreateMap<Advertisement, AdvertisementModel>();
            });

        }
    }
}
