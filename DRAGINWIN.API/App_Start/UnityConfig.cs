using DRAGINWIN.Infrustructure;
using DRAGINWIN.Manager;
using DRAGINWIN.Service;
using System.Data.Entity;
using System.Web.Http;
using Unity;
using Unity.AspNet.WebApi;

namespace DRAGINWIN.API
{
    public static class UnityConfig
    {
        public static void RegisterComponents()
        {
			var container = new UnityContainer();

            // register all your components with the container here
            // it is NOT necessary to register your controllers

            // e.g. container.RegisterType<ITestService, TestService>();

            container.RegisterType<IPlayManager, PlayService>();
            container.RegisterType<IUserManager, UserService>();

            container.RegisterType<DbContext, DaginwinDbContext>();




            GlobalConfiguration.Configuration.DependencyResolver = new UnityDependencyResolver(container);
        }
    }
}