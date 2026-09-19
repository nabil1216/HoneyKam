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
                endpoints.MapControllerRoute(
                    name: "default",
                    pattern: "{controller=Home}/{action=Index}/{id?}");
                endpoints.MapHub<ChatHub>($"/{nameof(ChatHub)}");
            });

            #region For  includes Area

            app.UseEndpoints(endpoints =>
            {

                endpoints.MapAreaControllerRoute(
                name: "areas", "Admin",
                pattern: "{area:exists}/{controller=Dashboard}/{action=Dashboard}");
                endpoints.MapRazorPages();

              

                //endpoints.MapAreaControllerRoute(
                // name: "areas", "JobSector",
                // pattern: "{area:exists}/{controller=Sector}/{action=SectorList}/{id?}");
                //endpoints.MapRazorPages();

                //endpoints.MapAreaControllerRoute(
                //  name: "areas", "JobDivision",
                //  pattern: "{area:exists}/{controller=Division}/{action=DivisionList}");
                //endpoints.MapRazorPages();

                //endpoints.MapAreaControllerRoute(
                //    name: "areas", "JobDivision",
                //    pattern: "{area:exists}/{controller=Division}/{action=DivisionList}/{id?}");
                //endpoints.MapRazorPages();

                //endpoints.MapAreaControllerRoute(
                //    name: "areas", "BloodGroup",
                //    pattern: "{area:exists}/{controller=BloodGroup}/{action=BloodGroupList}/{id?}");
                //endpoints.MapRazorPages();

                //endpoints.MapAreaControllerRoute(
                //  name: "areas", "State",
                //  pattern: "{area:exists}/{controller=State}/{action=StateEntry}/{id?}");
                //endpoints.MapRazorPages();

                //endpoints.MapAreaControllerRoute(
                //    name: "areas", "BloodBank",
                //    pattern: "{area:exists}/{controller=BloodBank}/{action=BloodBankEntry}/{id?}");
                //endpoints.MapRazorPages();
            });

            #endregion

        }
    }
}
