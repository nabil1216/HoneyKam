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
using System.Threading.Tasks;
using Newtonsoft.Json;
using System.ComponentModel.DataAnnotations;

namespace DRAGINWIN.WEB.Controllers
{
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        //public IUserManager _userService;
        //public IPlayManager _playManager;
        //public VideoManager _videoManager;
        //public IAdvertisementManager _advertisementManager;
        
        ChatManager _chatManager= new ChatManager();
        UserManager _userManager=new UserManager();
        VideoManager _videoManager=new VideoManager();
        public HomeController( ILogger<HomeController> logger)
        {
            _logger = logger;
        }

        public IActionResult Logout()
        {
            HttpContext.Session.Clear();
            return RedirectToAction("Index");
        }

        public async Task<IActionResult> IndexAsync()
        {
            var chats = await _chatManager.GetAllChatAsync();

            var users = await _userManager.GetAllUser();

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


            List<Videos> videos = _videoManager.GetAllVideos().Where(x => x.PrivacyStatus == 0).OrderBy(x => x.Rank).ToList();

            ViewBag.Advertisement = new List<Advertisement>();

            ViewBag.Video = videos.OrderBy(x => x.AdminRank).ToList();

            ChatModel m = new ChatModel();

            return View(m);
        }

        public async Task<JsonResult> GetAllChatSubmitAsync()
        {
            var chats = await _chatManager.GetAllChatAsync();
            var users = await _userManager.GetAllUser();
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
                                ChatId = chat.ChatId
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


            return Json(ChatList);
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

        public async Task<JsonResult> LoginCred(string Email, string Password)
        {
            var users =await _userManager.GetAll();
            if(string.IsNullOrEmpty(Email) || string.IsNullOrEmpty(Password) || !(new EmailAddressAttribute().IsValid(Email)))
            {
                return Json("Invalid Email or Password!");
            }
            //role 1 means admin
            var user = await _userManager.GetUserByEmail(Email);
            if(user == null)
            {
                return Json("Invalid Email!");
            }
            if(user.Password != Password)
            {
                return Json("Incorrect Password!");
            }

            //session set
            HttpContext.Session.SetString("LoginCred", JsonConvert.SerializeObject(user));

            //Get session Data
            var getSession = HttpContext.Session.GetString("LoginCred");
            User getUserFromSession = JsonConvert.DeserializeObject<User>(getSession);
            return Json("success");
        }
    }
}
