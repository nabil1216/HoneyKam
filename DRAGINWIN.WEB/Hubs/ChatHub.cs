using DRAGINWIN.ENTITIES;
using DRAGINWIN.MANAGERS;
using Microsoft.AspNetCore.SignalR;
using System;
using System.Threading.Tasks;

namespace DRAGINWIN.WEB.Hubs
{
    public class ChatHub : Hub
    {
        private readonly ChatManager _chatManager;
        private readonly UserManager _userManager;

        public ChatHub(ChatManager chatManager, UserManager userManager)
        {
            _chatManager = chatManager;
            _userManager = userManager;
        }

        public async Task SendMessage(string userId, string message)
        {
            var user = _userManager.GetUserById(Convert.ToInt32(userId));
            _chatManager.Add(new Chat()
            {
                UserId = user.UserId,
                Message = message,
                CreateDate = DateTime.Now
            });
            await Clients.All.SendAsync("ReceiveMessage", userId, user.UserName, message);
        }
    }
}
