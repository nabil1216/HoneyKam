using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using DRAGINWIN.WEB.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using DRAGINWIN.MANAGERS;

namespace DRAGINWIN.WEB.Controllers
{
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        public IUserManager _userService;
        public IPlayManager _playManager;
        public VideoManager _videoManager;
        public IAdvertisementManager _advertisementManager;
        
        ChatManager _chatManager= new ChatManager();
        UserManager _userManager=new UserManager();

        public HomeController(IUserManager userService, IPlayManager playManager, VideoManager videoManager, IAdvertisementManager advertisementManager, ILogger<HomeController> logger)
        {
            _userService = userService;
            _playManager = playManager;
            _videoManager = videoManager;
            _advertisementManager = advertisementManager;
            _logger = logger;
        }

        public IActionResult Index()
        {
            //var chats = _playManager.GetAllChat();
            var chats = _chatManager.GetAllChat();

            //var users = _userService.GetAllUser();
            var users = _userManager.GetAllUser();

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

            if (Convert.ToString(HttpContext.Session.GetString("UserId")) != "")
            {
                ViewBag.UserId = Convert.ToInt32(HttpContext.Session.GetString("UserId"));

            }
            else
            {
                HttpContext.Session.SetString("UserId", null);
            }


            List<Videos> videos = _videoManager.GetAllUser().Where(x => x.PrivacyStatus == 0).OrderBy(x => x.Rank).ToList();

            ViewBag.Advertisement = _advertisementManager.GetAllUser().OrderBy(x => Guid.NewGuid()).ToList();

            ViewBag.Video = videos.OrderBy(x => x.AdminRank).ToList();


            ChatModel m = new ChatModel();

            return View(m);
        }

        public IActionResult Privacy()
        {
            return View();
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
