using DRAGINWIN.WEB.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using DRAGINWIN.MANAGERS;
using DRAGINWIN.ENTITIES;
using DRAGINWIN.WEB.Middlewares;
using DRAGINWIN.WEB;

namespace DRAGINWIN.WEB.Controllers
{
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        private readonly ChatManager _chatManager;
        private readonly UserManager _userManager;
        private readonly VideoManager _videoManager;
        private readonly AdvertisementManager _advertisementManager;
        private readonly PlayManager _playManager;

        public HomeController(ILogger<HomeController> logger, ChatManager chatManager, UserManager userManager,
            VideoManager videoManager, AdvertisementManager advertisementManager, PlayManager playManager)
        {
            _logger = logger;
            _chatManager = chatManager;
            _userManager = userManager;
            _videoManager = videoManager;
            _advertisementManager = advertisementManager;
            _playManager = playManager;
        }

        public IActionResult Index()
        {
            var chats = _chatManager.GetAll();

            var users = _userManager.GetAll();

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


            List<Videos> videos = _videoManager.GetAll().Where(x => x.PrivacyStatus == 0).OrderBy(x => x.Rank).ToList();

            ViewBag.Advertisement = _advertisementManager.GetAll().OrderBy(x => Guid.NewGuid()).ToList();

            ViewBag.Video = videos.OrderBy(x => x.AdminRank).ToList();

            ChatModel m = new ChatModel();

            return View(m);
        }

        public JsonResult GetPlayBoard()
        {
            var ads = _advertisementManager.GetAll().OrderBy(x => Guid.NewGuid()).ToList();

            var board = new List<object>();
            for (int i = 0; i < 25 && ads.Count > 0; i++)
            {
                var ad = ads[i % ads.Count];
                board.Add(new
                {
                    index = i,
                    title = ad.Title,
                    imageUrl = string.IsNullOrEmpty(ad.ImageFile) ? "/img/images/featured_game_thumb01.jpg" : $"/Uploads/Advertisement/{ad.ImageFile}",
                    productLink = ad.ProductLink,
                    videoEmbedUrl = YouTubeEmbedUrl(ad.VideoLink),
                    videoLink = ad.VideoLink,
                    productInfo = ad.ProductInfo,
                    fullSpecification = ad.FullSpecification,
                });
            }

            var loggedIn = HttpContext.Session.GetLoginUser() != null;

            return Json(new { board, loggedIn });
        }

        private static string YouTubeEmbedUrl(string url)
        {
            if (string.IsNullOrEmpty(url)) return null;
            var match = System.Text.RegularExpressions.Regex.Match(url, @"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]{6,})");
            return match.Success ? $"https://www.youtube.com/embed/{match.Groups[1].Value}" : null;
        }

        public JsonResult GetAllChatSubmit()
        {
            var chats = _chatManager.GetAll();
            var users = _userManager.GetAll();
            var chatList = (from user in users
                            join chat in chats

                            on user.UserId equals chat.UserId
                            orderby chat.ChatId descending
                            select new ChatModel
                            {
                                UserName = user.UserName,
                                Message = chat.Message,
                                CreateDate = chat.CreateDate,
                                UserId = user.UserId,
                                ChatId = chat.ChatId
                            }).Take(15).ToList();
            chatList.Reverse(); // oldest first, matching send/render order

            var sessionUser = HttpContext.Session.GetLoginUser();

            return Json(new { messages = chatList, loggedIn = sessionUser != null, userId = sessionUser?.UserId });
        }

        public IActionResult PlayList()
        {
            var plays = _playManager.GetAll();
            var users = _userManager.GetAll();

            var playList = (from a in plays
                             join b in users on a.UserId equals b.UserId
                             orderby a.CreateDate
                             select new PlayModel
                             {
                                 PlayId = a.PlayId,
                                 UserName = b.UserName,
                                 CreateDate = a.CreateDate,
                                 Status = a.Status,
                             }).ToList();

            ViewBag.PlayList = playList;

            return View();
        }

        public IActionResult LearnMore()
        {
            return View();
        }

        public IActionResult About()
        {
            return View();
        }

        public IActionResult Contact()
        {
            return View();
        }

        [LoginRequired]
        [HttpPost]
        public JsonResult playinsert()
        {
            var sessionUser = HttpContext.Session.GetLoginUser();
            var plays = _playManager.GetAll();

            var play = new Play
            {
                Status = plays.Count % 3 == 0 ? "Win" : "Loose",
                CreateDate = DateTime.Now,
                UserId = sessionUser.UserId,
                GiftStatus = 1
            };

            _playManager.Add(play);

            return Json(play.Status);
        }

        public JsonResult UpdatePlayGiftchannels(int CId, int status)
        {
            var play = _playManager.GetFirstOrDefault(x => x.PlayId == CId);
            if (play == null)
            {
                return Json(0);
            }

            play.GiftStatus = status + 1;
            _playManager.Update(play);

            return Json(1);
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
