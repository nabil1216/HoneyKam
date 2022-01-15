using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;

namespace DRAGINWIN.Controllers
{
    public class BlogController : Controller
    {
        public IPlayManager _playManager;
        public VideoManager video;
        public IUserManager _userService;
        public IAdvertisementManager _advertisementManager;


        public BlogController()
        {

        }

        public BlogController(IPlayManager playManager, VideoManager videoManager, IUserManager userManager, IAdvertisementManager advertisement)
        {
            _playManager = playManager;
            video = videoManager;
            _userService = userManager;
            _advertisementManager = advertisement;
        }

        // GET: Blog
        public ActionResult ProductTitle(int Id)
        {
            Advertisement advertisement = _advertisementManager.GetAllUser().Where(x => x.Id == Id).FirstOrDefault();
            ViewBag.Ads = advertisement;
            //User v = new User();

            //if (Session["UserId"] != null)
            //{
            //    int id = (int)Session["UserId"];

            //    if (id > 0)
            //    {

            //        List<User> users = _userService.GetAllUser();
            //        v = users.Find(x => x.UserId == id);

            //        List<Videos> videos = video.GetAllUser();

            //        List<Videos> p = video.GetAllUser();

            //        videos = videos.FindAll(x => x.UserId == id);

            //        List<Advertisement> ads = _advertisementManager.GetAllUser();

            //        ViewBag.Ads = ads;

            //        videos = videos.OrderByDescending(x => x.UserId == id).ThenBy(x => x.Rank).ToList();

            //        var max = videos.Max(r => r.Rank);
            //        foreach (var t in videos)
            //        {
            //            if (t.Rank == 0)
            //            {
            //                max = max + 1;
            //                t.Rank = max;
            //                video.Update(t);

            //            }
            //        }


            //        ViewBag.Video = videos;
            //        ViewBag.VideoCount = videos.Count;


            //        v.file = "https://bootdey.com/img/Content/avatar/avatar7.png";

            //        ViewBag.User = v;


            //    }
            //}

            return View(advertisement);
        }
    }
}