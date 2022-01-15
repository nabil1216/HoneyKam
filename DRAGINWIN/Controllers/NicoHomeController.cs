using AutoMapper;
using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using DRAGINWIN.Middlewares;
using DRAGINWIN.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Mvc;

namespace DRAGINWIN.Controllers
{

    public class NicoHomeController : Controller
    {
        public IUserManager _userService;
        public IPlayManager _playManager;
        public VideoManager _videoManager;
        public IAdvertisementManager _advertisementManager;



        public NicoHomeController(IUserManager userService, IPlayManager playManager, VideoManager videoManager, IAdvertisementManager advertisementManager)
        {
            _userService = userService;
            _playManager = playManager;
            _videoManager = videoManager;
            _advertisementManager = advertisementManager;
        }

        public ActionResult Index()
        {
            return View();
        }
        public ActionResult Dashboard()
        {
            return View();
        }

        public ActionResult PlayList()
        {

            var k = _playManager.GetAllPlay();
            var m = _userService.GetAllUser();
            var final = (from a in k
                         join b in m on a.UserId equals b.UserId
                         orderby a.CreateDate
                         select new PlayModel
                         {
                             PlayId = a.PlayId,
                             UserName = b.UserName,
                             CreateDate = a.CreateDate,
                             Status = a.Status,
                         });
            ViewBag.PlayList = final;

            return View();
        }


        public ActionResult LearnMore()
        {
            return View();
        }

  
        public ActionResult PlayRotate()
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

            if(Session["UserId"] != null)
            {
                ViewBag.UserId = (int)Session["UserId"];

            }

            return View();
        }

     

        public ActionResult Play_1()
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

            ChatModel m = new ChatModel();
            return View();
        }


        public ActionResult Play()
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
            else
            {

                Session["UserId"] = null;
           
            }


            List<Videos> videos = _videoManager.GetAllUser().Where(x=>x.PrivacyStatus == 0 ).OrderBy(x => x.Rank).ToList();



            //if (videos.Count >0)
            //{
            //    int id = videos.Find(x => x.Link == "Admin").UserId;

            //    Videos videos1 = videos.Find(x => x.Id == id);

            //    videos.RemoveAll(x => x.Id == id);
            //    if (videos1 != null)
            //        videos.Insert(0, videos1);

            //}
         
            ViewBag.Advertisement = _advertisementManager.GetAllUser().OrderBy(x => Guid.NewGuid()).ToList();

            ViewBag.Video = videos.OrderBy(x=>x.AdminRank).ToList();


            ChatModel m = new ChatModel();

            return View(m);
        }

    


        public ActionResult PlayTest()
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
            else
            {

                Session["UserId"] = null;

            }


            List<Videos> videos = _videoManager.GetAllUser();

            //Videos videos1 = videos.Find(x => x.Id == 11);

            //videos.RemoveAll(x => x.Id == 11);
            //if(videos1 !=null)
            //videos.Insert(0, videos1);

            ViewBag.Video = videos;


            ChatModel m = new ChatModel();

            return View(m);
        }



        public ActionResult PlayTest2()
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
            else
            {

                Session["UserId"] = null;

            }


            List<Videos> videos = _videoManager.GetAllUser();

            //Videos videos1 = videos.Find(x => x.Id == 11);

            //videos.RemoveAll(x => x.Id == 11);
            //if(videos1 !=null)
            //videos.Insert(0, videos1);

            ViewBag.Video = videos;


            ChatModel m = new ChatModel();

            return View(m);
        }




        public JsonResult playinsert(int id)
        {
            Play p = new Play();

            var k =_playManager.GetAllPlay();
            if(k.Count %3 ==0)
            {
                p.Status = "Win";
            }
            else
            {
                p.Status = "Loose";
            }
            p.CreateDate = DateTime.Now;
            p.UserId = id;
            p.GiftStatus = 1;
           
            _playManager.InsertPlay(p);

            return Json(p.Status, JsonRequestBehavior.AllowGet);
        }


        public JsonResult UpdatePlayGiftchannels(int CId,int status)
        {
            var id = (int)Session["UserId"];

            List<Play> p = _playManager.GetAllPlay();

            Play ps = p.Find(x => x.PlayId == CId);

            ps.GiftStatus = status+1;
            _playManager.UpdatePlay(ps);


            return Json(1, JsonRequestBehavior.AllowGet);

        }



        public JsonResult GetAllChatSubmit()
        {
            var chats = _playManager.GetAllChat();
            var users = _userService.GetAllUser();
            var ChatList = (from user in users
                            join chat in chats

                            on user.UserId equals chat.UserId
                            orderby chat.ChatId descending
                            select new ChatModel
                            {
                                UserName = user.UserName,
                                Message = chat.Message,
                                CreateDate = chat.CreateDate,
                                UserId = user.UserId,
                                ChatId= chat.ChatId
                            }).Take(15).ToList();


            //if (File.Exists("MyFile.txt"))
            //{
            //}
            //    if (File.Exists(Server.MapPath("/images/items/" + item.Name + ".jpg")))

                //foreach(var t in ChatList)
                //{
                //    if (File.Exists(Server.MapPath("/images/items/" + item.Name + ".jpg")))
                //    {

                //    }
                //        ImageURL
                //}


                return Json(ChatList, JsonRequestBehavior.AllowGet);
        }

        public JsonResult GetTop5Chat(int Id)
        {
            var chats = _playManager.GetAllChat();
            var users = _userService.GetAllUser();
            var ChatList = (from user in users
                            join chat in chats

                            on user.UserId equals chat.UserId
                            orderby chat.ChatId descending
                            where chat.ChatId < Id
                            select new ChatModel
                            {
                                UserName = user.UserName,
                                Message = chat.Message,
                                CreateDate = chat.CreateDate,
                                UserId = user.UserId,
                                ChatId = chat.ChatId
                            }).Take(5).ToList();


            return Json(ChatList, JsonRequestBehavior.AllowGet);
        }



        public JsonResult ChatSubmit(string message)
        {
            Chat c = new Chat(); 
            c.Message = message; 
            c.UserId = (int)Session["UserId"];
 
            c.CreateDate = DateTime.Now;

            _playManager.Insert(c);

             

            return Json(c, JsonRequestBehavior.AllowGet);
        }



        [HttpPost]
        public ActionResult InsertChat(ChatModel c)
        {
            c.UserId = (int)Session["UserId"];

            Chat ch= Mapper.Map<Chat>(c);

            ch.CreateDate = DateTime.Now;

            _playManager.Insert(ch);

            return RedirectToAction("Play_");
        }

        public ActionResult User()
        {

            List<User> user = _userService.GetAllUser();

            List<UserModel> usermodel = new List<UserModel>();

            foreach (User s in user)
            {
                UserModel u = new UserModel();

                u.UserName = s.UserName;
                
                u.Email = s.Email;
                u.CreateDate = s.CreateDate;

                usermodel.Add(u);

            }

            ViewBag.User = usermodel;

            return View();
        }

        public ActionResult About()
        {
            ViewBag.Message = "Your application description page.";

            return View();
        }

        public ActionResult Contact()
        {
            ViewBag.Message = "Your contact page.";

            return View();
        }
    }
}