using AutoMapper;
using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using DRAGINWIN.Middlewares;
using DRAGINWIN.Models;
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Web;
using System.Web.Helpers;
using System.Web.Mvc;

namespace DRAGINWIN.Controllers
{

    public class NicoUserController : Controller
    {
        public IPlayManager _playManager;
        public VideoManager video;
        public IUserManager _userService;
        public IAdvertisementManager _advertisementManager;

          
        public NicoUserController()
        {

        }

        public NicoUserController(IPlayManager playManager,VideoManager videoManager,IUserManager userManager,IAdvertisementManager advertisement)
        {
            _playManager = playManager;
            video = videoManager;
            _userService = userManager;
            _advertisementManager = advertisement;
        }

        // GET: User
        public ActionResult Index()
        {
            return View();
        }

        public ActionResult PlayList()
        {
            var id = (int)Session["UserId"];

            var k= _playManager.GetAllPlay().FindAll(x=>x.UserId==id);
            ViewBag.PlayList = k;
            return View();
        }


        public ActionResult Videos()
        {
            VideosModel v = new VideosModel();
            return View(v);
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public ActionResult Videos(VideosModel v)
        {
            Videos u = Mapper.Map<Videos>(v);

            video.Insert(u);
            return View(v);
        }

        [Userchecker]

        //[Route("{username}")]
        public ActionResult AdminProfile(string username)
        {
            List<Videos> p = video.GetAllUser();
            List<User> users = _userService.GetAllUser();
            List<Play> play = _playManager.GetAllPlay();

            ViewBag.Videos = p.Count()-1;
            ViewBag.users = users.Count();
            ViewBag.play = play.Count();
            ViewBag.Win = play.FindAll(x=>x.Status == "Win").Count();
            ViewBag.Loose = play.FindAll(x => x.Status == "Loose").Count();
            ViewBag.Ads = _advertisementManager.GetAllUser().ToList();
            ViewBag.AdsCount = _advertisementManager.GetAllUser().Count();

            var videos = p.OrderByDescending(x => x.AdminRank).ToList();

            if (videos.Count > 0)
            {
                var max = videos.Max(r => r.AdminRank);
                foreach (var t in videos)
                {
                    if (t.AdminRank == 0)
                    {
                        max = max + 1;
                        t.AdminRank = max;
                        video.Update(t);

                    }
                }
            }


            ViewBag.AllUser = users;


            int id = p.Find(x => x.Link == "Admin").UserId;

            Videos primary = new Videos();

            foreach (var a in p)
            {
                if (a.Id == id)
                {
                    a.PrimaryStatus = 1;
                    primary = a;
                   // p.Remove(a);
                }
                else
                {
                    a.PrimaryStatus = 0;
                }
            }
            //p.Remove(primary);
            //p.Insert(0,primary);

            ViewBag.Video = p.OrderBy(x=> x.AdminRank).ToList();

                 

            return View();
        }



        [Userchecker]

        [Route("{username}")]
        public ActionResult Profile(string username)
        {
            User v = new User();

            if (Session["UserId"] != null)
            {
                int id = (int)Session["UserId"];

                if (id > 0)
                {

                    List<User> users = _userService.GetAllUser();
                    v = users.Find(x => x.UserId == id);

                    List<Videos> videos = video.GetAllUser();

                    List<Videos> p = video.GetAllUser();

                    videos = videos.FindAll(x => x.UserId == id);

                    List<Advertisement> ads = _advertisementManager.GetAllUser().Where(x=>x.UserId == id).ToList();

                    List<Play> Playlist = _playManager.GetAllPlay().Where(x=> x.Status == "Win").ToList();
                    ViewBag.Playlist = Playlist;


                    ViewBag.Ads = ads;

                   // List<Advertisement> Playlist = _playManager.GetAllPlay().Where(x => x.Status == "Win").ToList();



                    ViewBag.Video = videos;
                    
                    v.file = "https://bootdey.com/img/Content/avatar/avatar7.png";

                    ViewBag.User = v;

                  
                }
            }

          
            return View(v);
        }



       /// [Userchecker]

        //[Route("{username}/{id}")]
        public ActionResult OtherProfile(string username)
       {


            var chats = _playManager.GetAllChat();

            var users = _userService.GetAllUser();

            var ChatList = (from user in users
                            join chat in chats

                            on user.UserId equals chat.UserId
                            orderby chat.CreateDate
                            select new ChatModel
                            {
                                UserName = user.UserName,
                                Message = chat.Message,
                                CreateDate = chat.CreateDate,
                                UserId = user.UserId
                            }).ToList();

            ViewBag.ChatList = ChatList;

            if (Convert.ToString(Session["UserId"]) != "")
            {
                ViewBag.UserId = (int)Session["UserId"];

            }



            User u = users.Find(x => x.UserName == username);
            if(u!= null)
            {
                List<Videos> videos = video.GetAllUser().Where(x => x.Link != "Admin" && x.UserId == u.UserId && x.PrivacyStatus == 0).ToList();

                var newList = videos.OrderBy(x => x.Rank).ToList();
                ViewBag.Video = newList;
            }


            ViewBag.Advertisement = _advertisementManager.GetAllUser().OrderBy(x => Guid.NewGuid()).ToList();


            ChatModel m = new ChatModel();


            return View(m);
        }



        public ActionResult Advertisement()
        {
            AdvertisementModel v = new AdvertisementModel();
            return View(v);
        }

        [HttpPost]
        public ActionResult Advertisement(AdvertisementModel advertisementModel)
        {
            if (ModelState.IsValid)
            {
                Advertisement u = Mapper.Map<Advertisement>(advertisementModel);

                int advertisement = _advertisementManager.Insert(u);

                string filename = advertisement + ".jpg";

                Directory.CreateDirectory(Server.MapPath("~/Images/Advertisement"));
                var uploadDir = "~/Images/Advertisement";
                Image sourceimage = Image.FromStream(advertisementModel.imageFile.InputStream);
                var imagePath = Path.Combine(Server.MapPath(uploadDir), filename);
                sourceimage.Save(imagePath, ImageFormat.Png);

                List<User> users = _userService.GetAllUser();
                //User user = users.Find(x => x.UserId == advertisementModel.UserId);

            //    string url = Server.MapPath("~") + "/" + user.UserName;

                ModelState.Clear();

                ViewBag.Message = 1;
            }

            return View(advertisementModel);
        }



        [HttpPost]
        public ActionResult UploadFiles(HttpPostedFileBase file, User user)
        {
            if (ModelState.IsValid)
            {
                try
                {

                    WebImage img = new WebImage(file.InputStream);
                    if (img.Width > 500)
                        img.Resize(500, 500);

                    string filename = user.UserId.ToString();
                    //Method 2 Get file details from HttpPostedFileBase class    

                    if (file != null)
                    {
                        string path = Path.Combine(Server.MapPath("~/Images/ProfileImage"), filename);
                        img.Save(path,"jpeg",true);
                        Console.WriteLine("****************************************************************" + path);

                    }
                    ViewBag.FileStatus = "File uploaded successfully.";

                    Console.WriteLine("****************************************************************" + ViewBag.FileStatus);

                }
                catch (Exception ex)
                {
                    Console.WriteLine("****************************************************************"+ex.Message.ToString());
                    ViewBag.FileStatus = "Error while file uploading."; ;
                }
            }
            return RedirectToAction("Profile");

         //   return View();
        }




        public JsonResult Submitchannels(string title,string name, int status)
        {
            var id = (int)Session["UserId"];
            List<Videos> p = video.GetAllUser().Where(x=>x.UserId == id).ToList();


            Videos v = new Videos();
            v.Link = name;
            v.UserId = id;
            v.Status = status;
            v.Title = title;
            v.Rank = p.Count;
            v.PrivacyStatus = 0;
            
            video.Insert(v);


            p = p.FindAll(x=> x.UserId == id);


            return Json(p, JsonRequestBehavior.AllowGet);
             
        }


        public JsonResult GetAllChannels()
        {
            var id = (int)Session["UserId"];
             
            List<Videos> p = video.GetAllUser();

            p = p.FindAll(x => x.UserId == id);


            return Json(p, JsonRequestBehavior.AllowGet);

        }


        public JsonResult GetAllChannelsProfile()
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            p = p.OrderByDescending(x => x.UserId == id).ThenBy(x=> x.PrimaryStatus).ToList();


            return Json(p, JsonRequestBehavior.AllowGet);

        }


        public JsonResult GetAllChannelsAdmin()
        {


            List<Videos> p = video.GetAllUser();

            int id = p.Find(x => x.Link == "Admin").UserId;

            foreach(var a in p)
            {
                if(a.Id == id)
                {
                    a.PrimaryStatus = 1;
                }
                else
                {
                    a.PrimaryStatus = 0;
                }
            }
         


            return Json(p, JsonRequestBehavior.AllowGet);

        }


        public JsonResult ActiveChannels(int CId)
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.Id == CId);

            ps.Status = 1;
            video.Update(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }


        public JsonResult StopVideo()
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.PrimaryStatus == 1);

            ps.AutoPlay = ps.AutoPlay == 0 ? 1 : 0;
            video.Update(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }
        public JsonResult muteVideo()
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.PrimaryStatus == 1);

            ps.AutoMute = ps.AutoMute == 0 ? 1 : 0;
            video.Update(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }

        

        public JsonResult DeleteAds(int CId)
        {
            var id = (int)Session["UserId"];

            List<Advertisement> p = _advertisementManager.GetAllUser();

            Advertisement ps = p.Find(x => x.UserId == id && x.Id == CId);

            
            _advertisementManager.Delete(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }

        public JsonResult DeleteAdsAdmin(int CId)
        {
            

            List<Advertisement> p = _advertisementManager.GetAllUser();

            Advertisement ps = p.Find(x => x.Id == CId);


            _advertisementManager.Delete(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }



        public JsonResult DeleteChannels(int CId)
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.Id == CId);

            ps.Status = 1;
            video.Delete(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }

        public JsonResult DeleteChannelsAdmin(int CId)
        {
       
            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.Id == CId);

       
            video.Delete(ps);


            return Json(p, JsonRequestBehavior.AllowGet);

        }


        public JsonResult GetChannels(int CId)
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.Id == CId);

           


            return Json(ps, JsonRequestBehavior.AllowGet);

        }

        public JsonResult Updatechannels(int channelId, string title, string name, int status)
        {

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.Id == channelId);

            ps.Title = title;
            ps.Link = name;
            ps.Status = status;


            video.Update(ps);





            return Json(p, JsonRequestBehavior.AllowGet);

        }

        public JsonResult UpdateRankChannels(int channelId, int order)
        {

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.Id == channelId);

            if (order< ps.Rank)
            {
                Videos ps1 = p.Find(x => x.UserId == ps.UserId && x.Rank == order);

                List<Videos> v = p.Where(x => x.UserId == ps.UserId && x.Rank >= order && x.Rank < ps.Rank).ToList();

                foreach (var vid in v)
                {
                    vid.Rank++;
                    video.Update(vid);
                }

                ps.Rank = order;
                video.Update(ps);

                //ps1.Rank = order + 1;
                //video.Update(ps1);

         
            }
            else if(order > ps.Rank)
            {
                Videos ps1 = p.Find(x => x.UserId == ps.UserId && x.Rank == order);

                List<Videos> v = p.Where(x => x.UserId == ps.UserId && x.Rank <= order && x.Rank > ps.Rank).ToList();

                foreach (var vid in v)
                {
                    int rt = vid.Rank--;
                    if (rt > 0)
                    {
                        video.Update(vid);

                    }
                }


                if (ps1 != null)
                {
                    ps.Rank = order;
                    video.Update(ps);

                    //ps1.Rank = order - 1;
                    //video.Update(ps1);
                }
                else
                {
                    ps.Rank = order;
                    video.Update(ps);
                }
         

          
            }

             
          
            //List<Videos> v1 = p.Where(x => x.UserId == ps.UserId && x.Rank < order).ToList();
            //foreach (var vid in v1)
            //{
            //    vid.Rank--;
            //    video.Update(vid);
            //}



            return Json(p, JsonRequestBehavior.AllowGet);

        }



        public JsonResult UpdateAdminRankChannels(int channelId, int order)
        {

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.Id == channelId);

            if (order < ps.AdminRank)
            {
                Videos ps1 = p.Find(x => x.AdminRank == order);

                List<Videos> v = p.Where(x =>  x.AdminRank >= order && x.AdminRank < ps.AdminRank).ToList();

                foreach (var vid in v)
                {
                    vid.AdminRank++;
                    video.Update(vid);
                }

                ps.AdminRank = order;
                video.Update(ps);

                //ps1.Rank = order + 1;
                //video.Update(ps1);


            }
            else if (order > ps.AdminRank)
            {
                Videos ps1 = p.Find(x =>  x.AdminRank == order);

                List<Videos> v = p.Where(x =>   x.AdminRank <= order && x.AdminRank > ps.AdminRank).ToList();

                foreach (var vid in v)
                {
                    int rt = vid.AdminRank--;
                    if (rt > 0)
                    {
                        video.Update(vid);

                    }
                }


                if (ps1 != null)
                {
                    ps.AdminRank = order;
                    video.Update(ps);

                    //ps1.Rank = order - 1;
                    //video.Update(ps1);
                }
                else
                {
                    ps.AdminRank = order;
                    video.Update(ps);
                }



            }



            //List<Videos> v1 = p.Where(x => x.UserId == ps.UserId && x.Rank < order).ToList();
            //foreach (var vid in v1)
            //{
            //    vid.Rank--;
            //    video.Update(vid);
            //}



            return Json(p, JsonRequestBehavior.AllowGet);

        }


        





        public JsonResult Privacychannels(int CId)
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.Id == CId);

            if(ps.PrivacyStatus == 1)
            {
                ps.PrivacyStatus = 0;

            }
            else
            {
                ps.PrivacyStatus = 1;

            }


            video.Update(ps);





            return Json(p, JsonRequestBehavior.AllowGet);

        }



        public JsonResult Primarychannels(int CId)
        {
            var id = (int)Session["UserId"];

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.UserId == id && x.Id == CId);

            Videos ps1 = p.Find(x => x.UserId == id && x.PrimaryStatus == 1);

            if(ps1 != null)
            {
                ps.AutoMute = ps1.AutoMute;
                ps.AutoPlay = ps1.AutoPlay;
            }
          

            if(ps1!= null)
            {
                ps1.PrimaryStatus = 0;
                video.Update(ps1);

            }

            ps.PrimaryStatus = 1;
            video.Update(ps);


            


            return Json(p, JsonRequestBehavior.AllowGet);

        }



        public JsonResult Primarychannelsforadmin(int CId)
        {
            
            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.Id == CId);

            Videos ps1 = p.Find(x => x.Link == "Admin");
             
            ps1.UserId = ps.Id;
            video.Update(ps1); 

            return Json(p, JsonRequestBehavior.AllowGet);

        }

        public JsonResult Privatechannelsforadmin(int CId)
        {

            List<Videos> p = video.GetAllUser();

            Videos ps = p.Find(x => x.Id == CId);
             
            ps.PrivacyStatus = ps.PrivacyStatus == 0 ? 1 : 0;
            video.Update(ps);

            return Json(p, JsonRequestBehavior.AllowGet);

        }


    }
}