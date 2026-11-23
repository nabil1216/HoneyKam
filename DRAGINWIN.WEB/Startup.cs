using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.HttpsPolicy;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using DRAGINWIN.WEB.Mappings;
using Microsoft.AspNetCore.Http;
using DRAGINWIN.WEB.Hubs;
using DRAGINWIN.ENTITIES.Interfaces;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.GATEWAY;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.WEB.Models;

namespace DRAGINWIN.WEB
{
    public class Startup
    {
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        public IConfiguration Configuration { get; }

        // This method gets called by the runtime. Use this method to add services to the container.
        public void ConfigureServices(IServiceCollection services)
        {
            var mappingConfig = new MapperConfiguration(mc =>
            {
                mc.AddProfile(new MappingProfile());
            });
            IMapper mapper = mappingConfig.CreateMapper();
            services.AddSingleton(mapper);

            services.AddDbContext<DraginwinDbContext>(options =>
                options.UseSqlServer(Configuration.GetSection("DataBase")["DaginwinDb"]));
            services.AddScoped<DbContext>(sp => sp.GetRequiredService<DraginwinDbContext>());

            services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
            services.AddScoped<UserManager>();
            services.AddScoped<ChatManager>();
            services.AddScoped<VideoManager>();
            services.AddScoped<ChannelCategoryManager>();
            services.AddScoped<ChatInviteManager>();
            services.AddMemoryCache();
            services.AddSingleton<DRAGINWIN.WEB.Services.LiveCheckService>();
            services.AddScoped<PlayManager>();
            services.AddScoped<AdvertisementManager>();

            services.Configure<SmtpSettings>(Configuration.GetSection("Smtp"));

            services.AddSignalR();
            services.AddHttpClient();
            services.AddControllersWithViews();
            services.AddDistributedMemoryCache();
            services.AddSession(options => {
                options.IdleTimeout = TimeSpan.FromMinutes(30);//You can set Time   
            });
            services.AddSingleton<IHttpContextAccessor, HttpContextAccessor>();
            services.AddMvc();
        }

        // This method gets called by the runtime. Use this method to configure the HTTP request pipeline.
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            app.UseDeveloperExceptionPage();
            app.UseHttpsRedirection();
            app.UseStaticFiles();
            app.UseSession();
            app.UseRouting();

            app.UseAuthorization();

            app.UseEndpoints(endpoints =>
            {
                // The area route must be registered before the default route (the
                // default route's {controller}/{action} both have defaults, so it can
                // generate/match literally any controller+action pair and always "wins"
                // if tried first). "Admin" is a required literal segment here (not
                // {area:exists}, which - via MapAreaControllerRoute - also assigns
                // "area" a *default* value, letting this route match even zero-segment
                // paths like "/" and silently route them into the admin area). Every
                // link to a non-admin destination is written as a literal path string
                // in this app instead of Url.Action/asp-action/RedirectToAction, since
                // unqualified route-value generation is likewise ambiguous between the
                // two route families and easy to get silently wrong.
                endpoints.MapControllerRoute(
                    name: "areas",
                    pattern: "Admin/{controller=Dashboard}/{action=Dashboard}",
                    defaults: new { area = "Admin" });

                endpoints.MapControllerRoute(
                    name: "default",
                    pattern: "{controller=Home}/{action=Index}/{id?}");

                endpoints.MapHub<ChatHub>($"/{nameof(ChatHub)}");
                endpoints.MapRazorPages();
            });
        }
    }
}
