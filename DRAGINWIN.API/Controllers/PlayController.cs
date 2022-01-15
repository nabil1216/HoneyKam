using DRAGINWIN.API.Models;
using DRAGINWIN.Entity;
using DRAGINWIN.Manager;
using DRAGINWIN.Service;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Web.Http;
using System.Web.Http.Cors;

namespace DRAGINWIN.API.Controllers
{
    [EnableCors("*", "*", "*")]
    public class PlayController : ApiController
    {
        public IUserManager _userService;
        public IPlayManager _playManager;

       

        public PlayController(IPlayManager playManager, IUserManager userManager)
        {
            _playManager = playManager;
            _userService = userManager;
        }

        // GET api/<controller>
        public IEnumerable<string> Get()
        {
            return new string[] { "value1", "value2" };
        }

        // GET api/values

        [HttpGet]
        [Route("api/GetAllChatAPP")]
        public List<ChatModel> GetAllChatAPP()
        {
            

             var chats = _playManager.GetAllChat();

            var users = _userService.GetAllUser();

            List<ChatModel> ChatList = (from user in users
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

            //ViewBag.ChatList = ChatList;

            return ChatList;

        }


        [HttpPost]
        [Route("api/PlayGame")]
        public string PlayGame([FromBody]User u)
        {

 
            Play p = new Play();

            var k = _playManager.GetAllPlay();
            if (k.Count % 3 == 0)
            {
                p.Status = "Win";
            }
            else
            {
                p.Status = "Loose";
            }
            p.CreateDate = DateTime.Now;
            p.UserId = Convert.ToInt32(u.Email);

            _playManager.InsertPlay(p);



            return p.Status;

        }

        


        [HttpPost]
        [Route("api/ChatSubmit")]
        public string ChatSubmit([FromBody]Chat u)
        {
            Chat ch = new Chat();

            ch.Message = u.Message;
            ch.UserId = u.UserId;
           

            ch.CreateDate = DateTime.Now;

            _playManager.Insert(ch);



            return "";

        }



        [HttpPost]
        [Route("api/Login")]
        public int Login([FromBody]User u)
        {


            User p = _userService.Login(u);
            if (p == null)
            {
                return 0;
            }
            else
            {
                return p.UserId;
            }


        }


        [HttpPost]
        [Route("api/Registration")]
        public int Registration([FromBody] User u)
        {


            if (_userService.GetUniqueEmail(u.Email))
            { 
                _userService.Insert(u);
                ModelState.Clear();

                return 1;
            }
            else
            {
                return 0;
            }

        


    }


 


        // GET api/<controller>/5
        public string Get(int id)
        {
            return "value";
        }

        // POST api/<controller>
        public void Post([FromBody] string value)
        {
        }

        // PUT api/<controller>/5
        public void Put(int id, [FromBody] string value)
        {
        }

        // DELETE api/<controller>/5
        public void Delete(int id)
        {
        }
    }
}